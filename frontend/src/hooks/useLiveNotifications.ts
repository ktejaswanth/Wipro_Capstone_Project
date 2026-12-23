import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authorizedFetch } from '../lib/api';
import type { Notification } from '../lib/types';

/**
 * Listens to the notification stream. EventSource cannot send an Authorization
 * header, so the stream is read with fetch instead.
 */
export function useLiveNotifications() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const controller = new AbortController();
    let retry: ReturnType<typeof setTimeout> | undefined;
    let delay = 2000;

    const handle = (block: string) => {
      const data = block.split('\n').filter((line) => line.startsWith('data:'))
        .map((line) => line.slice(5)).join('\n');
      if (!data) return;
      const notification = JSON.parse(data) as Notification;
      const show = notification.severity === 'CRITICAL' ? toast.error
        : notification.severity === 'WARNING' ? toast.warning : toast.info;
      show(notification.title, { description: notification.message });
      // Something changed on the server, so refresh whatever is on screen.
      void queryClient.invalidateQueries();
    };

    const connect = async () => {
      try {
        const response = await authorizedFetch('/api/notifications/stream', { signal: controller.signal });
        if (!response.ok || !response.body) throw new Error(`Stream failed: ${response.status}`);
        delay = 2000;
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let buffer = '';
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += value.replace(/\r/g, '');
          const blocks = buffer.split('\n\n');
          buffer = blocks.pop() ?? '';
          blocks.forEach(handle);
        }
      } catch {
        // Reconnect below; the list also refreshes on a timer.
      }
      if (!controller.signal.aborted) {
        retry = setTimeout(connect, delay);
        delay = Math.min(delay * 2, 30_000);
      }
    };

    void connect();
    return () => {
      controller.abort();
      clearTimeout(retry);
    };
  }, [queryClient]);
}

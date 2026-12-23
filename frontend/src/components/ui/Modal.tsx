import { useEffect, useRef, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../lib/cn';
import { IconButton } from './Button';

/** A centred dialog, or a panel sliding from the right when `side` is set. */
export function Modal({ title, description, onClose, children, side, wide }: {
  title: string;
  description?: string;
  onClose: () => void;
  children: ReactNode;
  side?: boolean;
  wide?: boolean;
}) {
  const panel = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const first = panel.current?.querySelector<HTMLElement>('input, select, textarea');
    (first ?? panel.current)?.focus();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') close.current();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
      previous?.focus();
    };
  }, []);

  return createPortal(
    <div className={cn('fixed inset-0 z-50 flex bg-black/45 backdrop-blur-[2px] animate-fade',
      side ? 'justify-end' : 'items-start justify-center overflow-y-auto p-4 sm:p-10')}>
      <div className="absolute inset-0" onClick={onClose} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className={cn('relative w-full border border-line bg-surface shadow-card',
          side ? 'h-full max-w-lg overflow-y-auto animate-slide' : 'h-fit rounded-2xl animate-rise',
          !side && (wide ? 'max-w-2xl' : 'max-w-lg'))}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-4">
          <div>
            <h2 className="text-base font-extrabold">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          <IconButton label="Close" icon={X} onClick={onClose} />
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>,
    document.body,
  );
}

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Button } from './Button';
import { controlClass } from './Input';
import { Modal } from './Modal';

export function ConfirmDialog({ title, message, confirmLabel, danger, commentLabel, commentRequired,
  successMessage, onConfirm, onClose }: {
  title: string;
  message: string;
  confirmLabel: string;
  danger?: boolean;
  commentLabel?: string;
  commentRequired?: boolean;
  successMessage: string;
  onConfirm: (comment: string) => Promise<unknown>;
  onClose: () => void;
}) {
  const [comment, setComment] = useState('');
  const queryClient = useQueryClient();
  const action = useMutation({
    mutationFn: () => onConfirm(comment.trim()),
    onSuccess: () => {
      toast.success(successMessage);
      void queryClient.invalidateQueries();
      onClose();
    },
  });

  return (
    <Modal title={title} onClose={onClose}>
      <p className="text-sm text-muted">{message}</p>
      {commentLabel && (
        <label className="mt-4 block text-xs font-semibold">
          {commentLabel}
          <textarea
            rows={3}
            maxLength={500}
            value={comment}
            onChange={(event) => setComment(event.target.value)}
            className={`${controlClass} mt-1.5 h-auto py-2 font-normal`}
          />
        </label>
      )}
      {action.error && <p className="mt-3 text-sm text-bad" role="alert">{action.error.message}</p>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose}>Back</Button>
        <Button
          variant={danger ? 'danger' : 'primary'}
          loading={action.isPending}
          disabled={commentRequired && !comment.trim()}
          onClick={() => action.mutate()}
        >
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

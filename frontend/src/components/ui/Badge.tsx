import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';
import { titleCase } from '../../lib/format';
import type { OrderStatus } from '../../lib/types';

const tones = {
  neutral: 'bg-surface-2 text-muted',
  brand: 'bg-brand-soft text-brand',
  good: 'bg-good-soft text-good',
  warn: 'bg-warn-soft text-warn',
  bad: 'bg-bad-soft text-bad',
  info: 'bg-info-soft text-info',
};

export type Tone = keyof typeof tones;

export function Badge({ tone = 'neutral', children }: { tone?: Tone; children: ReactNode }) {
  return (
    <span className={cn('inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold', tones[tone])}>
      {children}
    </span>
  );
}

const orderTones: Record<OrderStatus, Tone> = {
  DRAFT: 'neutral',
  PENDING_APPROVAL: 'warn',
  APPROVED: 'brand',
  REJECTED: 'bad',
  ORDERED: 'info',
  PARTIALLY_RECEIVED: 'info',
  RECEIVED: 'good',
  CANCELLED: 'neutral',
};

export const OrderStatusBadge = ({ status }: { status: OrderStatus }) => (
  <Badge tone={orderTones[status]}>{titleCase(status)}</Badge>
);

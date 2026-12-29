import type { ButtonHTMLAttributes } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

const variants = {
  primary: 'bg-brand text-on-brand hover:bg-brand-strong shadow-sm hover:-translate-y-px hover:shadow-md',
  accent: 'bg-accent text-[#1b1406] hover:bg-accent-strong shadow-sm hover:-translate-y-px hover:shadow-md',
  secondary: 'bg-surface text-ink border border-line hover:bg-surface-2 hover:border-brand/40',
  ghost: 'text-muted hover:text-ink hover:bg-surface-2',
  danger: 'bg-bad-soft text-bad hover:brightness-95',
};

const sizes = {
  sm: 'h-8 px-3 text-xs gap-1.5',
  md: 'h-10 px-4 text-sm gap-2',
  lg: 'h-12 px-6 text-sm gap-2',
};

/** The button look, shared with links that should read as buttons. */
export const buttonClass = (variant: keyof typeof variants = 'primary', size: keyof typeof sizes = 'md') =>
  cn(
    'inline-flex items-center justify-center rounded-xl font-bold transition active:translate-y-0 active:scale-[0.98]',
    'disabled:cursor-not-allowed disabled:opacity-55 disabled:hover:translate-y-0',
    variants[variant],
    sizes[size],
  );

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: keyof typeof variants;
  size?: keyof typeof sizes;
  icon?: LucideIcon;
  loading?: boolean;
}

export function Button({
  variant = 'primary', size = 'md', icon: Icon, loading, disabled, className, children, ...props
}: Props) {
  return (
    <button
      type="button"
      disabled={disabled || loading}
      className={cn(buttonClass(variant, size), className)}
      {...props}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : Icon && <Icon className="size-4 shrink-0" />}
      {children}
    </button>
  );
}

export function IconButton({ label, icon: Icon, className, ...props }: Omit<Props, 'icon'> & {
  label: string;
  icon: LucideIcon;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-surface-2 hover:text-ink',
        className,
      )}
      {...props}
    >
      <Icon className="size-4" />
    </button>
  );
}

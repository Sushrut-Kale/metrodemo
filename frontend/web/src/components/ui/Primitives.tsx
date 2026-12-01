import React from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as SwitchPrimitive from '@radix-ui/react-switch';
import { cva, type VariantProps } from 'class-variance-authority';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-opacity duration-150 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--primary)]',
  {
    variants: {
      variant: {
        primary: 'bg-[var(--primary)] text-[var(--on-primary)] hover:bg-[var(--primary-hover)]',
        plum: 'bg-[var(--plum-cta)] text-[var(--on-plum-cta)] hover:opacity-90',
        outline:
          'border border-[var(--border-strong)] bg-transparent text-[var(--text)] hover:bg-[var(--surface-elevated)]',
        ghost: 'bg-transparent text-[var(--text)] hover:bg-[var(--surface-elevated)]',
        sage: 'bg-[var(--sage)] text-white hover:opacity-90',
        emergency: 'bg-[var(--emergency)] text-white hover:opacity-90',
        amber: 'bg-[#D9822B] text-white hover:bg-[#C27120]',
      },
      size: {
        sm: 'h-9 px-4 text-xs',
        md: 'h-11 px-5 text-sm',
        lg: 'h-12 px-7 text-sm',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({ className, variant, size, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cn(buttonVariants({ variant, size }), className)} {...props} />;
}

export function Card({
  className,
  tone = 'surface',
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { tone?: 'surface' | 'elevated' | 'soft' | 'plum' }) {
  const toneClasses = {
    surface: 'bg-[var(--surface)] border border-[var(--border)]',
    elevated: 'bg-[var(--surface-elevated)] border border-[var(--border)]',
    soft: 'bg-[var(--surface-soft)] border border-[var(--border)]',
    plum: 'bg-[#241B37] text-[#F8F3EF] border border-[#DBC3DF]/20',
  };
  return <div className={cn('rounded-3xl p-5 md:p-6', toneClasses[tone], className)} {...props} />;
}

export function Badge({
  className,
  tone = 'neutral',
  children,
}: {
  className?: string;
  tone?: 'neutral' | 'magenta' | 'sage' | 'amber' | 'emergency' | 'lavender';
  children: React.ReactNode;
}) {
  const tones = {
    neutral: 'bg-[var(--surface-elevated)] text-[var(--text-secondary)] border-[var(--border)]',
    magenta: 'bg-[#B94E77]/15 text-[#B94E77] dark:text-[#E9B8C4] border-[#B94E77]/30',
    sage: 'bg-[#528573]/15 text-[#3B6A5A] dark:text-[#86C4AD] border-[#528573]/30',
    amber: 'bg-[#C47F2B]/15 text-[#8E5713] dark:text-[#F0B76E] border-[#C47F2B]/30',
    emergency: 'bg-[#A93749]/15 text-[#A93749] dark:text-[#F29BA8] border-[#A93749]/35',
    lavender: 'bg-[#DBC3DF]/50 text-[#241B37] dark:bg-[#DBC3DF]/15 dark:text-[#DBC3DF] border-[#DBC3DF]',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tracking-tight',
        tones[tone],
        className
      )}
    >
      {children}
    </span>
  );
}

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition focus:border-[var(--primary)] focus:outline-none',
        className
      )}
      {...props}
    />
  )
);
Input.displayName = 'Input';

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  ({ className, ...props }, ref) => (
    <textarea
      ref={ref}
      className={cn(
        'w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] transition focus:border-[var(--primary)] focus:outline-none',
        className
      )}
      {...props}
    />
  )
);
Textarea.displayName = 'Textarea';

export const Select = React.forwardRef<HTMLSelectElement, React.SelectHTMLAttributes<HTMLSelectElement>>(
  ({ className, children, ...props }, ref) => (
    <select
      ref={ref}
      className={cn(
        'w-full rounded-2xl border border-[var(--border-strong)] bg-[var(--surface)] px-4 py-2.5 text-sm text-[var(--text)] transition focus:border-[var(--primary)] focus:outline-none',
        className
      )}
      {...props}
    >
      {children}
    </select>
  )
);
Select.displayName = 'Select';

export function Switch({
  checked,
  onCheckedChange,
  id,
  'aria-label': ariaLabel,
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  id?: string;
  'aria-label'?: string;
}) {
  return (
    <SwitchPrimitive.Root
      id={id}
      aria-label={ariaLabel}
      checked={checked}
      onCheckedChange={onCheckedChange}
      className={cn(
        'inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border border-transparent p-0.5 transition-colors',
        checked ? 'bg-[var(--primary)]' : 'bg-[var(--border-strong)]'
      )}
    >
      <SwitchPrimitive.Thumb
        className={cn(
          'block h-5 w-5 rounded-full bg-white shadow transition-transform',
          checked ? 'translate-x-5' : 'translate-x-0'
        )}
      />
    </SwitchPrimitive.Root>
  );
}

export function Modal({
  open,
  onOpenChange,
  title,
  description,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-[#241B37]/50 backdrop-blur-xs" />
        <DialogPrimitive.Content className="fixed left-1/2 top-1/2 z-50 w-[min(92vw,540px)] max-h-[88dvh] overflow-y-auto -translate-x-1/2 -translate-y-1/2 rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogPrimitive.Title className="font-display text-xl font-bold text-[var(--text)]">
                {title}
              </DialogPrimitive.Title>
              {description && (
                <DialogPrimitive.Description className="mt-1 text-sm text-[var(--text-muted)]">
                  {description}
                </DialogPrimitive.Description>
              )}
            </div>
            <DialogPrimitive.Close asChild>
              <button
                type="button"
                aria-label="Close modal"
                className="rounded-full p-2 text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </DialogPrimitive.Close>
          </div>
          <div className="mt-4">{children}</div>
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export function StatusNotice({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'sage' | 'amber' | 'emergency';
  children: React.ReactNode;
}) {
  const styles = {
    neutral: 'bg-[var(--surface-elevated)] border-[var(--border)] text-[var(--text-secondary)]',
    sage: 'bg-[#528573]/12 border-[#528573]/30 text-[#2E594A] dark:text-[#98D2BC]',
    amber: 'bg-[#C47F2B]/12 border-[#C47F2B]/30 text-[#7E4D12] dark:text-[#F1BC78]',
    emergency: 'bg-[#A93749]/12 border-[#A93749]/35 text-[#872636] dark:text-[#F4A6B2]',
  };
  return (
    <div role="status" className={cn('rounded-2xl border px-4 py-3 text-sm leading-relaxed', styles[tone])}>
      {children}
    </div>
  );
}

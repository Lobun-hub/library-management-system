import { cn } from '../../lib/utils.js';

const variants = {
  primary:
    'bg-primary text-primary-foreground shadow-sm hover:bg-primary/90',
  secondary:
    'bg-muted text-foreground hover:bg-muted/75',
  outline:
    'border border-border bg-card text-foreground hover:bg-muted',
  ghost:
    'text-foreground hover:bg-muted',
  danger:
    'bg-danger text-white shadow-sm hover:bg-danger/90',
};

const sizes = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-base',
  icon: 'h-10 w-10 p-0',
};

export function Button({
  className,
  variant = 'primary',
  size = 'md',
  type = 'button',
  ...props
}) {
  return (
    <button
      className={cn(
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:pointer-events-none disabled:opacity-50',
        variants[variant] ?? variants.primary,
        sizes[size] ?? sizes.md,
        className,
      )}
      type={type}
      {...props}
    />
  );
}

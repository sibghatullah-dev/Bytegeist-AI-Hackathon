import { forwardRef } from 'react';

const VARIANTS = {
  vibrant:
    'vibrant-btn text-white px-6 py-3 rounded-2xl font-bold text-body-sm shadow-lg',
  primary:
    'bg-primary text-on-primary px-6 py-3 rounded-2xl font-bold text-body-sm shadow-lg shadow-primary/20 hover:brightness-110 transition-all disabled:opacity-50',
  secondary:
    'bg-secondary text-on-secondary px-6 py-3 rounded-2xl font-bold text-body-sm shadow-lg shadow-secondary/20 hover:brightness-110 transition-all disabled:opacity-50',
  danger:
    'bg-error text-on-error px-6 py-3 rounded-2xl font-bold text-body-sm shadow-lg shadow-error/20 hover:brightness-110 transition-all disabled:opacity-50',
  ghost:
    'bg-white/40 dark:bg-white/10 text-on-surface dark:text-inverse-on-surface px-6 py-3 rounded-2xl font-semibold text-body-sm border border-white/60 dark:border-white/15 backdrop-blur-md hover:bg-white/60 dark:hover:bg-white/20 transition-all disabled:opacity-50',
  outline:
    'border border-outline text-on-surface dark:text-inverse-on-surface px-6 py-3 rounded-2xl font-semibold text-body-sm hover:bg-white/40 dark:hover:bg-white/10 transition-all disabled:opacity-50',
  link: 'text-primary font-semibold underline-offset-4 hover:underline disabled:opacity-50',
};

export const Button = forwardRef(function Button(
  { variant = 'primary', as: Comp = 'button', className = '', children, loading, disabled, ...rest },
  ref
) {
  const isDisabled = disabled || loading;
  return (
    <Comp
      ref={ref}
      className={`inline-flex items-center justify-center gap-2 ${VARIANTS[variant] || VARIANTS.primary} ${className}`}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && (
        <span
          className="inline-block w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </Comp>
  );
});

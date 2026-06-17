import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input(
  { label, hint, error, className = '', type = 'text', leadingIcon, trailingIcon, ...rest },
  ref
) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">
          {label}
        </label>
      )}
      <div
        className={`flex items-center gap-2 px-4 py-3 rounded-2xl bg-white dark:bg-white/5 border ${
          error ? 'border-error/60' : 'border-outline-variant dark:border-white/15'
        } backdrop-blur-md focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all shadow-sm`}
      >
        {leadingIcon}
        <input
          ref={ref}
          id={id}
          type={type}
          className="flex-1 bg-transparent outline-none border-none text-body-sm text-on-surface placeholder:text-outline dark:text-inverse-on-surface dark:placeholder:text-outline-variant/60"
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={hint || error ? `${id}-msg` : undefined}
          {...rest}
        />
        {trailingIcon}
      </div>
      {(hint || error) && (
        <p
          id={`${id}-msg`}
          className={`text-body-sm ${error ? 'text-error' : 'text-on-surface-variant dark:text-outline-variant'}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
});

export function Textarea({ label, hint, error, className = '', rows = 4, ...rest }) {
  const id = useId();
  return (
    <div className={`flex flex-col gap-1.5 ${className}`}>
      {label && (
        <label htmlFor={id} className="text-label-bold uppercase text-on-surface-variant dark:text-outline-variant">
          {label}
        </label>
      )}
      <textarea
        id={id}
        rows={rows}
        className={`px-4 py-3 rounded-2xl bg-white dark:bg-white/5 border ${
          error ? 'border-error/60' : 'border-outline-variant dark:border-white/15'
        } backdrop-blur-md focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none text-body-sm text-on-surface dark:text-inverse-on-surface placeholder:text-outline dark:placeholder:text-outline-variant/60 resize-y transition-all shadow-sm`}
        aria-invalid={error ? 'true' : undefined}
        {...rest}
      />
      {(hint || error) && (
        <p className={`text-body-sm ${error ? 'text-error' : 'text-on-surface-variant dark:text-outline-variant'}`}>
          {error || hint}
        </p>
      )}
    </div>
  );
}

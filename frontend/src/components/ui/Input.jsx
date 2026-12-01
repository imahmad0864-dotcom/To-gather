import { forwardRef, useId } from 'react';
import { cn } from '../../lib/cn.js';

export const FIELD_BASE =
  'block w-full rounded-md border border-line bg-app px-3 text-sm text-ink placeholder:text-muted ' +
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-bullish ' +
  'disabled:cursor-not-allowed disabled:opacity-50';

/**
 * Input — labelled text control with hint and error wiring.
 * Errors are announced via `aria-describedby` + `role="alert"`, and the border AND the
 * message both change, so the error is never conveyed by color alone.
 */
export const Input = forwardRef(function Input(
  { id, label, hint, error, required = false, className, containerClassName, ...rest },
  ref,
) {
  const generatedId = useId();
  const inputId = id || `input-${generatedId}`;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('w-full', containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="mb-1.5 block text-xs font-medium text-muted">
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-bearish">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <input
        ref={ref}
        id={inputId}
        required={required}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={cn(FIELD_BASE, 'h-10', error && 'border-bearish', className)}
        {...rest}
      />
      {hint ? (
        <p id={hintId} className="mt-1 text-xs text-muted">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="mt-1 text-xs font-medium text-bearish">
          {error}
        </p>
      ) : null}
    </div>
  );
});

export default Input;

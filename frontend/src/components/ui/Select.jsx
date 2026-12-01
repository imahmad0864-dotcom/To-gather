import { forwardRef, useId } from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '../../lib/cn.js';
import { FIELD_BASE } from './Input.jsx';

/**
 * Select — native select (best keyboard and mobile behaviour) with a custom chevron.
 * Always pass a `placeholder` for unselected state instead of faking it with an option.
 *
 * @param {{options: Array<{value: string, label: string, disabled?: boolean}>}} props
 */
export const Select = forwardRef(function Select(
  {
    id,
    label,
    hint,
    error,
    options = [],
    placeholder,
    required = false,
    className,
    containerClassName,
    ...rest
  },
  ref,
) {
  const generatedId = useId();
  const selectId = id || `select-${generatedId}`;
  const hintId = hint ? `${selectId}-hint` : undefined;
  const errorId = error ? `${selectId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={cn('w-full', containerClassName)}>
      {label ? (
        <label htmlFor={selectId} className="mb-1.5 block text-xs font-medium text-muted">
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-0.5 text-bearish">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div className="relative">
        <select
          ref={ref}
          id={selectId}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          className={cn(
            FIELD_BASE,
            'h-10 appearance-none pr-9',
            error && 'border-bearish',
            className,
          )}
          {...rest}
        >
          {placeholder ? (
            <option value="" disabled>
              {placeholder}
            </option>
          ) : null}
          {options.map((option) => (
            <option key={option.value} value={option.value} disabled={option.disabled}>
              {option.label}
            </option>
          ))}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
        />
      </div>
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

export default Select;

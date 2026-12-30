import { forwardRef, useId, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Labelled input with its hint and error linked for screen readers. */
const FormField = forwardRef(function FormField(
  { label, error, hint, type = 'text', ...inputProps },
  ref
) {
  const id = useId();
  const [revealed, setRevealed] = useState(false);
  const isPassword = type === 'password';
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`]
    .filter(Boolean)
    .join(' ');

  return (
    <div>
      <label
        htmlFor={id}
        className="block text-sm font-semibold text-brand-obsidian"
      >
        {label}
      </label>
      <div className="relative mt-1.5">
        <input
          ref={ref}
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={describedBy || undefined}
          className={`form-input ${isPassword ? 'pr-12' : ''}`}
          {...inputProps}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setRevealed((value) => !value)}
            aria-label={`${revealed ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            className="absolute inset-y-0 right-1.5 my-auto grid h-9 w-9 place-items-center rounded-lg text-brand-muted transition hover:text-brand-obsidian"
          >
            {revealed ? <EyeOff size={17} /> : <Eye size={17} />}
          </button>
        )}
      </div>
      {hint && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-brand-muted">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${id}-error`}
          className="mt-1 text-xs font-semibold text-brand-coralInk"
        >
          {error}
        </p>
      )}
    </div>
  );
});

export default FormField;

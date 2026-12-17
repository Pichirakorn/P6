import type { ReactNode } from "react";

interface FormFieldProps {
  id: string;
  label: string;
  required?: boolean;
  hint?: string;
  error?: string;
  children: ReactNode;
}

// Wrap a form control with its label and optional required, hint, and error text.
// The child control should use the same id so the label focuses the correct input.
export function FormField({
  id,
  label,
  required = false,
  hint,
  error,
  children,
}: FormFieldProps) {
  const descriptionId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;

  return (
    <div className="form-field">
      <label htmlFor={id}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {children}
      {hint && <small id={descriptionId}>{hint}</small>}
      {error && (
        <small className="form-field-error" id={errorId} role="alert">
          {error}
        </small>
      )}
    </div>
  );
}

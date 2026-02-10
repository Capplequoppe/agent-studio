/**
 * Input Component
 *
 * Text input with validation and accessibility features.
 *
 * Features:
 * - Label positioned above input
 * - Error message displayed below input
 * - Required indicator (asterisk)
 * - Disabled state
 * - Full keyboard navigation
 * - ARIA attributes
 *
 * Usage:
 * <Input
 *   label="Plan Title"
 *   value={title}
 *   onChange={setTitle}
 *   error={errors.title}
 *   required
 * />
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic
 * - Controlled component pattern
 *
 * Follows Clean Code:
 * - Single responsibility: render text input
 * - Clear naming and structure
 * - Accessibility built-in
 *
 * Follows SOLID:
 * - SRP: Component only handles input rendering
 * - OCP: Styling can be extended via className prop
 */

export interface InputProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  type?: 'text' | 'email' | 'password';
  className?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
}

export function Input({
  label,
  value,
  onChange,
  error,
  required = false,
  placeholder,
  disabled = false,
  type = 'text',
  className = '',
  id,
  name,
  'aria-label': ariaLabel,
}: InputProps): JSX.Element {
  const inputId = id ?? name ?? label?.toLowerCase().replace(/\s+/g, '-');
  const errorId = error ? `${inputId}-error` : undefined;

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.value);
  };

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={inputId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <input
        id={inputId}
        name={name}
        type={type}
        value={value}
        onChange={handleChange}
        placeholder={placeholder}
        disabled={disabled}
        required={required}
        aria-label={ariaLabel ?? label}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={errorId}
        className={`
          block w-full rounded-md border px-3 py-2 text-sm
          focus:outline-none focus:ring-2 focus:ring-offset-0
          disabled:opacity-50 disabled:cursor-not-allowed
          ${
            error
              ? 'border-red-300 text-red-900 placeholder-red-300 focus:border-red-500 focus:ring-red-500'
              : 'border-gray-300 text-gray-900 placeholder-gray-400 focus:border-blue-500 focus:ring-blue-500'
          }
        `.trim()}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

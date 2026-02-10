/**
 * Select Component
 *
 * Dropdown select with validation and accessibility features.
 *
 * Features:
 * - Label positioned above select
 * - Error message displayed below select
 * - Required indicator (asterisk)
 * - Disabled state
 * - Full keyboard navigation
 * - ARIA attributes
 *
 * Usage:
 * <Select
 *   label="Status"
 *   value={status}
 *   onChange={setStatus}
 *   options={STATUS_OPTIONS}
 *   error={errors.status}
 * />
 *
 * Follows Clean Architecture:
 * - Pure presentation component
 * - No business logic
 * - Controlled component pattern
 *
 * Follows Clean Code:
 * - Single responsibility: render select dropdown
 * - Clear naming and structure
 * - Accessibility built-in
 *
 * Follows SOLID:
 * - SRP: Component only handles select rendering
 * - OCP: Styling can be extended via className prop
 * - DIP: Depends on SelectOption interface
 */

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  error?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  id?: string;
  name?: string;
  'aria-label'?: string;
}

export function Select({
  label,
  value,
  onChange,
  options,
  error,
  required = false,
  placeholder,
  disabled = false,
  className = '',
  id,
  name,
  'aria-label': ariaLabel,
}: SelectProps): JSX.Element {
  const selectId = id ?? name ?? label?.toLowerCase().replace(/\s+/g, '-');
  const errorId = error ? `${selectId}-error` : undefined;

  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    onChange(event.target.value);
  };

  return (
    <div className={className}>
      {label && (
        <label
          htmlFor={selectId}
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      <select
        id={selectId}
        name={name}
        value={value}
        onChange={handleChange}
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
              ? 'border-red-300 text-red-900 focus:border-red-500 focus:ring-red-500'
              : 'border-gray-300 text-gray-900 focus:border-blue-500 focus:ring-blue-500'
          }
        `.trim()}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={errorId} className="mt-1 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

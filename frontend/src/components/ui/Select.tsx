/**
 * Select component (to be implemented in Phase 4)
 *
 * Pattern: Dropdown select with validation
 * - Label positioned above select
 * - Error message displayed below select
 * - Required indicator (asterisk)
 *
 * Usage:
 * <Select
 *   label="Status"
 *   value={status}
 *   onChange={setStatus}
 *   options={STATUS_OPTIONS}
 *   error={errors.status}
 * />
 */

export interface SelectOption {
  value: string;
  label: string;
}

export interface SelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: readonly SelectOption[];
  error?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
}

export function Select(_props: SelectProps): JSX.Element {
  throw new Error(
    'Select not implemented yet. Implement when first used in Phase 4.',
  );
}

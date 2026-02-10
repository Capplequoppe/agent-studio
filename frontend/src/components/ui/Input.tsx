/**
 * Input component (to be implemented in Phase 2)
 *
 * Pattern: Labeled text input with validation
 * - Label positioned above input
 * - Error message displayed below input
 * - Required indicator (asterisk)
 *
 * Usage:
 * <Input
 *   label="Plan Title"
 *   value={title}
 *   onChange={setTitle}
 *   error={errors.title}
 *   required
 * />
 */

export interface InputProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  type?: 'text' | 'email' | 'password';
}

export function Input(_props: InputProps): JSX.Element {
  throw new Error(
    'Input not implemented yet. Implement when first used in Phase 2.',
  );
}

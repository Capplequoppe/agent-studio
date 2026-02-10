/**
 * TextArea component (to be implemented in Phase 4)
 *
 * Pattern: Multi-line text input with validation
 * - Label positioned above textarea
 * - Error message displayed below textarea
 * - Required indicator (asterisk)
 * - Automatic height adjustment
 *
 * Usage:
 * <TextArea
 *   label="Work Item Body"
 *   value={body}
 *   onChange={setBody}
 *   error={errors.body}
 *   rows={4}
 * />
 */

export interface TextAreaProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  required?: boolean;
  placeholder?: string;
  disabled?: boolean;
  rows?: number;
}

export function TextArea(_props: TextAreaProps): JSX.Element {
  throw new Error(
    'TextArea not implemented yet. Implement when first used in Phase 4.',
  );
}

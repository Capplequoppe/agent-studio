import { ValueObject } from '../../shared/value-object.base.js';

const VALID_STATUSES = ['pending', 'running', 'stopped', 'error'] as const;
export type SessionStatusType = (typeof VALID_STATUSES)[number];

interface SessionStatusProps {
  value: SessionStatusType;
  errorMessage: string | undefined;
}

export class SessionStatus extends ValueObject<SessionStatusProps> {
  private constructor(props: SessionStatusProps) {
    super(props);
  }

  get value(): SessionStatusType {
    return this.props.value;
  }

  get errorMessage(): string | undefined {
    return this.props.errorMessage;
  }

  get isPending(): boolean {
    return this.props.value === 'pending';
  }

  get isRunning(): boolean {
    return this.props.value === 'running';
  }

  get isStopped(): boolean {
    return this.props.value === 'stopped';
  }

  get isError(): boolean {
    return this.props.value === 'error';
  }

  get isActive(): boolean {
    return this.isRunning || this.isPending;
  }

  static pending(): SessionStatus {
    return new SessionStatus({ value: 'pending', errorMessage: undefined });
  }

  static running(): SessionStatus {
    return new SessionStatus({ value: 'running', errorMessage: undefined });
  }

  static stopped(): SessionStatus {
    return new SessionStatus({ value: 'stopped', errorMessage: undefined });
  }

  static error(message: string): SessionStatus {
    return new SessionStatus({ value: 'error', errorMessage: message });
  }

  static fromString(status: string): SessionStatus {
    if (!VALID_STATUSES.includes(status as SessionStatusType)) {
      throw new Error(`Invalid session status: ${status}`);
    }
    return new SessionStatus({
      value: status as SessionStatusType,
      errorMessage: undefined,
    });
  }
}

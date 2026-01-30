import { Entity } from '../shared/entity.base.js';
import { ValidationError } from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { SessionId } from './value-objects/session-id.js';
import type { SessionMessage } from './value-objects/session-message.js';
import { SessionStatus } from './value-objects/session-status.js';

export interface SessionProps {
  id: SessionId;
  /** Path to the deployed identity folder where the session runs */
  workingDirectory: string;
  /** Session ID from the Claude Agent SDK (available after session starts) */
  sdkSessionId: string | undefined;
  /** Current status of the session */
  status: SessionStatus;
  /** Model to use for this session */
  model: string;
  /** Conversation history */
  messages: SessionMessage[];
  /** When the session was created */
  createdAt: Date;
  /** When the session was last updated */
  updatedAt: Date;
}

export class Session extends Entity<SessionId> {
  private readonly _workingDirectory: string;
  private readonly _sdkSessionId: string | undefined;
  private readonly _status: SessionStatus;
  private readonly _model: string;
  private readonly _messages: SessionMessage[];
  private readonly _createdAt: Date;
  private readonly _updatedAt: Date;

  private constructor(props: SessionProps) {
    super(props.id);
    this._workingDirectory = props.workingDirectory;
    this._sdkSessionId = props.sdkSessionId;
    this._status = props.status;
    this._model = props.model;
    this._messages = [...props.messages];
    this._createdAt = props.createdAt;
    this._updatedAt = props.updatedAt;
  }

  get workingDirectory(): string {
    return this._workingDirectory;
  }

  get sdkSessionId(): string | undefined {
    return this._sdkSessionId;
  }

  get status(): SessionStatus {
    return this._status;
  }

  get model(): string {
    return this._model;
  }

  get messages(): readonly SessionMessage[] {
    return this._messages;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get isActive(): boolean {
    return this._status.isActive;
  }

  static create(props: SessionProps): Result<Session, ValidationError> {
    const errors: string[] = [];

    if (!props.workingDirectory || props.workingDirectory.trim() === '') {
      errors.push('Working directory is required');
    }

    if (!props.model || props.model.trim() === '') {
      errors.push('Model is required');
    }

    if (errors.length > 0) {
      return err(new ValidationError('session', errors.join('; ')));
    }

    return ok(new Session(props));
  }

  addMessage(message: SessionMessage): Session {
    return new Session({
      id: this.id,
      workingDirectory: this._workingDirectory,
      sdkSessionId: this._sdkSessionId,
      status: this._status,
      model: this._model,
      messages: [...this._messages, message],
      createdAt: this._createdAt,
      updatedAt: new Date(),
    });
  }

  markAsRunning(sdkSessionId: string): Result<Session, ValidationError> {
    if (!this._status.isPending) {
      return err(
        new ValidationError(
          'status',
          'Can only mark pending sessions as running',
        ),
      );
    }

    return ok(
      new Session({
        id: this.id,
        workingDirectory: this._workingDirectory,
        sdkSessionId,
        status: SessionStatus.running(),
        model: this._model,
        messages: this._messages,
        createdAt: this._createdAt,
        updatedAt: new Date(),
      }),
    );
  }

  markAsStopped(): Result<Session, ValidationError> {
    if (!this._status.isRunning) {
      return err(
        new ValidationError('status', 'Can only stop running sessions'),
      );
    }

    return ok(
      new Session({
        id: this.id,
        workingDirectory: this._workingDirectory,
        sdkSessionId: this._sdkSessionId,
        status: SessionStatus.stopped(),
        model: this._model,
        messages: this._messages,
        createdAt: this._createdAt,
        updatedAt: new Date(),
      }),
    );
  }

  markAsError(errorMessage: string): Session {
    return new Session({
      id: this.id,
      workingDirectory: this._workingDirectory,
      sdkSessionId: this._sdkSessionId,
      status: SessionStatus.error(errorMessage),
      model: this._model,
      messages: this._messages,
      createdAt: this._createdAt,
      updatedAt: new Date(),
    });
  }
}

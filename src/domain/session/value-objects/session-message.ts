import { ValueObject } from '../../shared/value-object.base.js';

export type SessionMessageType =
  | 'assistant'
  | 'user'
  | 'system'
  | 'result'
  | 'stream_event'
  | 'tool_progress'
  | 'error';

interface SessionMessageProps {
  type: SessionMessageType;
  content: string;
  uuid: string;
  timestamp: Date;
}

export class SessionMessage extends ValueObject<SessionMessageProps> {
  private constructor(props: SessionMessageProps) {
    super(props);
  }

  get type(): SessionMessageType {
    return this.props.type;
  }

  get content(): string {
    return this.props.content;
  }

  get uuid(): string {
    return this.props.uuid;
  }

  get timestamp(): Date {
    return this.props.timestamp;
  }

  static create(
    type: SessionMessageType,
    content: string,
    uuid: string,
    timestamp?: Date,
  ): SessionMessage {
    return new SessionMessage({
      type,
      content,
      uuid,
      timestamp: timestamp ?? new Date(),
    });
  }

  static reconstitute(
    type: SessionMessageType,
    content: string,
    uuid: string,
    timestamp: Date,
  ): SessionMessage {
    return new SessionMessage({
      type,
      content,
      uuid,
      timestamp,
    });
  }
}

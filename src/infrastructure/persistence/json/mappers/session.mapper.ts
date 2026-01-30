import { Session } from '../../../../domain/session/session.entity.js';
import { SessionId } from '../../../../domain/session/value-objects/session-id.js';
import {
  SessionMessage,
  type SessionMessageType,
} from '../../../../domain/session/value-objects/session-message.js';
import { SessionStatus } from '../../../../domain/session/value-objects/session-status.js';
import { isOk } from '../../../../domain/shared/result.js';
import type { SessionDto, SessionMessageDto } from '../dtos/session.dto.js';

export function sessionMessageToDto(
  message: SessionMessage,
): SessionMessageDto {
  return {
    type: message.type,
    content: message.content,
    uuid: message.uuid,
    timestamp: message.timestamp.toISOString(),
  };
}

export function sessionMessageFromDto(dto: SessionMessageDto): SessionMessage {
  return SessionMessage.reconstitute(
    dto.type as SessionMessageType,
    dto.content,
    dto.uuid,
    new Date(dto.timestamp),
  );
}

export function sessionToDto(session: Session): SessionDto {
  return {
    id: session.id.value,
    workingDirectory: session.workingDirectory,
    sdkSessionId: session.sdkSessionId ?? null,
    status: session.status.value,
    errorMessage: session.status.errorMessage ?? null,
    model: session.model,
    messages: session.messages.map(sessionMessageToDto),
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
  };
}

export function sessionFromDto(dto: SessionDto): Session | null {
  const sessionId = SessionId.fromString(dto.id);

  let status: SessionStatus;
  switch (dto.status) {
    case 'pending':
      status = SessionStatus.pending();
      break;
    case 'running':
      status = SessionStatus.running();
      break;
    case 'stopped':
      status = SessionStatus.stopped();
      break;
    case 'error':
      status = SessionStatus.error(dto.errorMessage ?? 'Unknown error');
      break;
    default:
      status = SessionStatus.pending();
  }

  const messages = dto.messages.map(sessionMessageFromDto);

  const result = Session.create({
    id: sessionId,
    workingDirectory: dto.workingDirectory,
    sdkSessionId: dto.sdkSessionId ?? undefined,
    status,
    model: dto.model,
    messages,
    createdAt: new Date(dto.createdAt),
    updatedAt: new Date(dto.updatedAt),
  });

  return isOk(result) ? result.value : null;
}

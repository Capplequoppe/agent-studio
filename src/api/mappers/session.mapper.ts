import type { SessionMessage } from '../../application/session/session.service.js';
import type { Session } from '../../domain/session/session.entity.js';
import type {
  SessionMessageDto,
  SessionResponseDto,
} from '../dto/session.dto.js';

export function sessionToResponseDto(session: Session): SessionResponseDto {
  const dto: SessionResponseDto = {
    id: session.id.value,
    workingDirectory: session.workingDirectory,
    status: session.status.value,
    model: session.model,
    messageCount: session.messages.length,
    createdAt: session.createdAt.toISOString(),
    updatedAt: session.updatedAt.toISOString(),
    isActive: session.isActive,
  };

  if (session.sdkSessionId) {
    dto.sdkSessionId = session.sdkSessionId;
  }
  if (session.status.errorMessage) {
    dto.errorMessage = session.status.errorMessage;
  }

  return dto;
}

export function sessionMessageToDto(
  message: SessionMessage,
): SessionMessageDto {
  return {
    type: message.type,
    content: message.content,
    uuid: message.uuid,
    sessionId: message.sessionId,
  };
}

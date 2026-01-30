import type { Session } from './session.entity.js';
import type { SessionId } from './value-objects/session-id.js';

export interface SessionRepository {
  findById(id: SessionId): Promise<Session | null>;
  findByWorkingDirectory(workingDirectory: string): Promise<Session | null>;
  findAllActive(): Promise<Session[]>;
  findAll(): Promise<Session[]>;
  save(session: Session): Promise<void>;
  delete(id: SessionId): Promise<void>;
}

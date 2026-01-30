import { Injectable } from '@nestjs/common';
import type { Session } from '../../domain/session/session.entity.js';
import type { SessionRepository } from '../../domain/session/session.repository.js';
import type { SessionId } from '../../domain/session/value-objects/session-id.js';

@Injectable()
export class InMemorySessionRepository implements SessionRepository {
  private sessions = new Map<string, Session>();

  async findById(id: SessionId): Promise<Session | null> {
    return this.sessions.get(id.value) ?? null;
  }

  async findByWorkingDirectory(
    workingDirectory: string,
  ): Promise<Session | null> {
    for (const session of this.sessions.values()) {
      if (session.workingDirectory === workingDirectory) {
        return session;
      }
    }
    return null;
  }

  async findAllActive(): Promise<Session[]> {
    return Array.from(this.sessions.values()).filter(
      (session) => session.isActive,
    );
  }

  async findAll(): Promise<Session[]> {
    return Array.from(this.sessions.values());
  }

  async save(session: Session): Promise<void> {
    this.sessions.set(session.id.value, session);
  }

  async delete(id: SessionId): Promise<void> {
    this.sessions.delete(id.value);
  }

  // Helper method for testing
  clear(): void {
    this.sessions.clear();
  }
}

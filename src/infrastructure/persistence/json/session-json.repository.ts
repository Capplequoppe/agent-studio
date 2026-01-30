import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Session } from '../../../domain/session/session.entity.js';
import type { SessionRepository } from '../../../domain/session/session.repository.js';
import type { SessionId } from '../../../domain/session/value-objects/session-id.js';
import type { SessionDto } from './dtos/session.dto.js';
import { sessionFromDto, sessionToDto } from './mappers/session.mapper.js';

export class SessionJsonRepository implements SessionRepository {
  private readonly dataDir: string;
  private readonly filePath: string;

  constructor(dataDir = '.data') {
    this.dataDir = dataDir;
    this.filePath = join(dataDir, 'sessions.json');
    this.ensureDataDir();
  }

  private ensureDataDir(): void {
    if (!existsSync(this.dataDir)) {
      mkdirSync(this.dataDir, { recursive: true });
    }
  }

  private readAll(): SessionDto[] {
    if (!existsSync(this.filePath)) {
      return [];
    }
    const content = readFileSync(this.filePath, 'utf-8');
    return JSON.parse(content) as SessionDto[];
  }

  private writeAll(sessions: SessionDto[]): void {
    writeFileSync(this.filePath, JSON.stringify(sessions, null, 2));
  }

  async findById(id: SessionId): Promise<Session | null> {
    const sessions = this.readAll();
    const dto = sessions.find((s) => s.id === id.value);
    return dto ? sessionFromDto(dto) : null;
  }

  async findByWorkingDirectory(
    workingDirectory: string,
  ): Promise<Session | null> {
    const sessions = this.readAll();
    const dto = sessions.find((s) => s.workingDirectory === workingDirectory);
    return dto ? sessionFromDto(dto) : null;
  }

  async findAllActive(): Promise<Session[]> {
    const sessions = this.readAll();
    const activeDtos = sessions.filter(
      (s) => s.status === 'pending' || s.status === 'running',
    );
    return activeDtos
      .map(sessionFromDto)
      .filter((s): s is Session => s !== null);
  }

  async findAll(): Promise<Session[]> {
    const sessions = this.readAll();
    return sessions.map(sessionFromDto).filter((s): s is Session => s !== null);
  }

  async save(session: Session): Promise<void> {
    const sessions = this.readAll();
    const dto = sessionToDto(session);

    const existingIndex = sessions.findIndex((s) => s.id === session.id.value);
    if (existingIndex >= 0) {
      sessions[existingIndex] = dto;
    } else {
      sessions.push(dto);
    }

    this.writeAll(sessions);
  }

  async delete(id: SessionId): Promise<void> {
    const sessions = this.readAll();
    const filtered = sessions.filter((s) => s.id !== id.value);
    this.writeAll(filtered);
  }
}

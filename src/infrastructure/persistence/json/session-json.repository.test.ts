import { existsSync, mkdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  Session,
  type SessionProps,
} from '../../../domain/session/session.entity.js';
import { SessionId } from '../../../domain/session/value-objects/session-id.js';
import { SessionMessage } from '../../../domain/session/value-objects/session-message.js';
import { SessionStatus } from '../../../domain/session/value-objects/session-status.js';
import { isOk } from '../../../domain/shared/result.js';
import { SessionJsonRepository } from './session-json.repository.js';

const TEST_DATA_DIR = '.test-data-session';

function createTestSessionProps(
  overrides?: Partial<SessionProps>,
): SessionProps {
  const now = new Date();
  return {
    id: SessionId.generate(),
    workingDirectory: '/path/to/identity',
    sdkSessionId: undefined,
    status: SessionStatus.pending(),
    model: 'claude-sonnet-4-5-20250929',
    messages: [],
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

function createTestSession(overrides?: Partial<SessionProps>): Session {
  const props = createTestSessionProps(overrides);
  const result = Session.create(props);
  if (!isOk(result)) {
    throw new Error('Failed to create test session');
  }
  return result.value;
}

describe('SessionJsonRepository', () => {
  let repository: SessionJsonRepository;

  beforeEach(() => {
    // Clean up any existing test data
    if (existsSync(TEST_DATA_DIR)) {
      rmSync(TEST_DATA_DIR, { recursive: true });
    }
    mkdirSync(TEST_DATA_DIR, { recursive: true });
    repository = new SessionJsonRepository(TEST_DATA_DIR);
  });

  afterEach(() => {
    if (existsSync(TEST_DATA_DIR)) {
      rmSync(TEST_DATA_DIR, { recursive: true });
    }
  });

  describe('save and findById', () => {
    it('should save and retrieve a session', async () => {
      const session = createTestSession();
      await repository.save(session);

      const found = await repository.findById(session.id);

      expect(found).not.toBeNull();
      expect(found?.id.value).toBe(session.id.value);
      expect(found?.workingDirectory).toBe(session.workingDirectory);
      expect(found?.model).toBe(session.model);
    });

    it('should return null for non-existent session', async () => {
      const id = SessionId.generate();
      const found = await repository.findById(id);

      expect(found).toBeNull();
    });

    it('should persist messages', async () => {
      const session = createTestSession();
      const message = SessionMessage.create('assistant', 'Hello!', 'msg-1');
      const sessionWithMessage = session.addMessage(message);
      await repository.save(sessionWithMessage);

      const found = await repository.findById(session.id);

      expect(found).not.toBeNull();
      expect(found?.messages).toHaveLength(1);
      const firstMessage = found?.messages[0];
      expect(firstMessage?.content).toBe('Hello!');
      expect(firstMessage?.type).toBe('assistant');
    });

    it('should update existing session', async () => {
      const session = createTestSession();
      await repository.save(session);

      const runningResult = session.markAsRunning('sdk-123');
      expect(isOk(runningResult)).toBe(true);
      if (!isOk(runningResult)) return;

      await repository.save(runningResult.value);

      const found = await repository.findById(session.id);
      expect(found?.status.isRunning).toBe(true);
      expect(found?.sdkSessionId).toBe('sdk-123');
    });
  });

  describe('findByWorkingDirectory', () => {
    it('should find session by working directory', async () => {
      const session = createTestSession({
        workingDirectory: '/custom/path',
      });
      await repository.save(session);

      const found = await repository.findByWorkingDirectory('/custom/path');

      expect(found).not.toBeNull();
      expect(found?.id.value).toBe(session.id.value);
    });

    it('should return null if working directory not found', async () => {
      const found = await repository.findByWorkingDirectory('/non-existent');

      expect(found).toBeNull();
    });
  });

  describe('findAllActive', () => {
    it('should return only active sessions', async () => {
      const pendingSession = createTestSession({
        status: SessionStatus.pending(),
      });
      const runningSession = createTestSession({
        status: SessionStatus.running(),
      });
      const stoppedSession = createTestSession({
        status: SessionStatus.stopped(),
      });

      await repository.save(pendingSession);
      await repository.save(runningSession);
      await repository.save(stoppedSession);

      const active = await repository.findAllActive();

      expect(active).toHaveLength(2);
      expect(active.some((s) => s.id.equals(pendingSession.id))).toBe(true);
      expect(active.some((s) => s.id.equals(runningSession.id))).toBe(true);
      expect(active.some((s) => s.id.equals(stoppedSession.id))).toBe(false);
    });
  });

  describe('findAll', () => {
    it('should return all sessions', async () => {
      const session1 = createTestSession();
      const session2 = createTestSession();

      await repository.save(session1);
      await repository.save(session2);

      const all = await repository.findAll();

      expect(all).toHaveLength(2);
    });

    it('should return empty array when no sessions exist', async () => {
      const all = await repository.findAll();

      expect(all).toHaveLength(0);
    });
  });

  describe('delete', () => {
    it('should delete a session', async () => {
      const session = createTestSession();
      await repository.save(session);

      await repository.delete(session.id);

      const found = await repository.findById(session.id);
      expect(found).toBeNull();
    });

    it('should not throw when deleting non-existent session', async () => {
      const id = SessionId.generate();

      await expect(repository.delete(id)).resolves.toBeUndefined();
    });
  });

  describe('persistence', () => {
    it('should persist data to file and reload', async () => {
      const session = createTestSession({
        sdkSessionId: 'sdk-test-123',
      });
      const message = SessionMessage.create('user', 'Test message', 'msg-uuid');
      const sessionWithMessage = session.addMessage(message);

      await repository.save(sessionWithMessage);

      // Create a new repository instance to simulate restart
      const newRepository = new SessionJsonRepository(TEST_DATA_DIR);
      const found = await newRepository.findById(session.id);

      expect(found).not.toBeNull();
      expect(found?.sdkSessionId).toBe('sdk-test-123');
      expect(found?.messages).toHaveLength(1);
      expect(found?.messages[0]?.content).toBe('Test message');
    });

    it('should handle empty or missing file', async () => {
      // Delete the file
      const filePath = join(TEST_DATA_DIR, 'sessions.json');
      if (existsSync(filePath)) {
        rmSync(filePath);
      }

      const all = await repository.findAll();
      expect(all).toHaveLength(0);
    });

    it('should preserve error status with message', async () => {
      const session = createTestSession();
      const errorSession = session.markAsError('Connection failed');
      await repository.save(errorSession);

      const found = await repository.findById(session.id);

      expect(found?.status.isError).toBe(true);
      expect(found?.status.errorMessage).toBe('Connection failed');
    });
  });
});

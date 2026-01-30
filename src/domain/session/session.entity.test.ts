import { describe, expect, it } from 'vitest';
import { isErr, isOk } from '../shared/result.js';
import { Session, type SessionProps } from './session.entity.js';
import { SessionId } from './value-objects/session-id.js';
import { SessionStatus } from './value-objects/session-status.js';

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

describe('Session', () => {
  describe('create', () => {
    it('should create a valid session', () => {
      const props = createTestSessionProps();
      const result = Session.create(props);

      expect(isOk(result)).toBe(true);
      if (!isOk(result)) return;

      const session = result.value;
      expect(session.workingDirectory).toBe('/path/to/identity');
      expect(session.model).toBe('claude-sonnet-4-5-20250929');
      expect(session.status.isPending).toBe(true);
      expect(session.sdkSessionId).toBeUndefined();
    });

    it('should fail if working directory is empty', () => {
      const props = createTestSessionProps({ workingDirectory: '' });
      const result = Session.create(props);

      expect(isErr(result)).toBe(true);
      if (!isErr(result)) return;
      expect(result.error.message).toContain('Working directory is required');
    });

    it('should fail if model is empty', () => {
      const props = createTestSessionProps({ model: '' });
      const result = Session.create(props);

      expect(isErr(result)).toBe(true);
      if (!isErr(result)) return;
      expect(result.error.message).toContain('Model is required');
    });
  });

  describe('markAsRunning', () => {
    it('should transition from pending to running', () => {
      const props = createTestSessionProps();
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      const session = sessionResult.value;
      const runningResult = session.markAsRunning('sdk-session-123');

      expect(isOk(runningResult)).toBe(true);
      if (!isOk(runningResult)) return;

      const runningSession = runningResult.value;
      expect(runningSession.status.isRunning).toBe(true);
      expect(runningSession.sdkSessionId).toBe('sdk-session-123');
    });

    it('should fail if session is not pending', () => {
      const props = createTestSessionProps({ status: SessionStatus.running() });
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      const session = sessionResult.value;
      const runningResult = session.markAsRunning('sdk-session-123');

      expect(isErr(runningResult)).toBe(true);
      if (!isErr(runningResult)) return;
      expect(runningResult.error.message).toContain(
        'Can only mark pending sessions as running',
      );
    });
  });

  describe('markAsStopped', () => {
    it('should transition from running to stopped', () => {
      const props = createTestSessionProps({
        status: SessionStatus.running(),
        sdkSessionId: 'sdk-session-123',
      });
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      const session = sessionResult.value;
      const stoppedResult = session.markAsStopped();

      expect(isOk(stoppedResult)).toBe(true);
      if (!isOk(stoppedResult)) return;

      const stoppedSession = stoppedResult.value;
      expect(stoppedSession.status.isStopped).toBe(true);
    });

    it('should fail if session is not running', () => {
      const props = createTestSessionProps({ status: SessionStatus.pending() });
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      const session = sessionResult.value;
      const stoppedResult = session.markAsStopped();

      expect(isErr(stoppedResult)).toBe(true);
      if (!isErr(stoppedResult)) return;
      expect(stoppedResult.error.message).toContain(
        'Can only stop running sessions',
      );
    });
  });

  describe('markAsError', () => {
    it('should transition to error status with message', () => {
      const props = createTestSessionProps();
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      const session = sessionResult.value;
      const errorSession = session.markAsError('Connection failed');

      expect(errorSession.status.isError).toBe(true);
      expect(errorSession.status.errorMessage).toBe('Connection failed');
    });
  });

  describe('isActive', () => {
    it('should return true for pending session', () => {
      const props = createTestSessionProps({ status: SessionStatus.pending() });
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      expect(sessionResult.value.isActive).toBe(true);
    });

    it('should return true for running session', () => {
      const props = createTestSessionProps({ status: SessionStatus.running() });
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      expect(sessionResult.value.isActive).toBe(true);
    });

    it('should return false for stopped session', () => {
      const props = createTestSessionProps({ status: SessionStatus.stopped() });
      const sessionResult = Session.create(props);
      expect(isOk(sessionResult)).toBe(true);
      if (!isOk(sessionResult)) return;

      expect(sessionResult.value.isActive).toBe(false);
    });
  });
});

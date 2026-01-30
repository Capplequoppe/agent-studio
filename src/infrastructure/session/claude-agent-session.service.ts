import {
  type SDKMessage,
  type SDKSession,
  unstable_v2_createSession,
  unstable_v2_resumeSession,
} from '@anthropic-ai/claude-agent-sdk';
import { Inject, Injectable } from '@nestjs/common';
import type {
  SendMessageResult,
  SessionMessage,
  SessionMessageType,
  SessionService,
  StartSessionOptions,
} from '../../application/session/session.service.js';
import { Session } from '../../domain/session/session.entity.js';
import type { SessionRepository } from '../../domain/session/session.repository.js';
import { SessionId } from '../../domain/session/value-objects/session-id.js';
import { SessionMessage as DomainSessionMessage } from '../../domain/session/value-objects/session-message.js';
import { SessionStatus } from '../../domain/session/value-objects/session-status.js';
import { isOk } from '../../domain/shared/result.js';
import { SESSION_REPOSITORY } from './session.constants.js';

interface ActiveSession {
  session: Session;
  sdkSession: SDKSession;
  sdkSessionId: string | undefined;
}

@Injectable()
export class ClaudeAgentSessionService implements SessionService {
  private activeSessions = new Map<string, ActiveSession>();

  constructor(
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepository,
  ) {}

  async startSession(options: StartSessionOptions): Promise<Session> {
    const sessionId = SessionId.generate();
    const now = new Date();

    const sessionResult = Session.create({
      id: sessionId,
      workingDirectory: options.workingDirectory,
      sdkSessionId: undefined,
      status: SessionStatus.pending(),
      model: options.model,
      messages: [],
      createdAt: now,
      updatedAt: now,
    });

    if (!isOk(sessionResult)) {
      throw new Error(
        `Failed to create session: ${sessionResult.error.message}`,
      );
    }

    const session = sessionResult.value;
    await this.sessionRepository.save(session);

    // Change to the target working directory before creating the SDK session
    // The SDK spawns a child process that inherits the parent's cwd
    const originalCwd = process.cwd();
    let sdkSession: SDKSession;
    try {
      process.chdir(options.workingDirectory);
      sdkSession = unstable_v2_createSession({
        model: options.model,
        allowedTools: options.allowedTools ?? [],
        disallowedTools: options.disallowedTools ?? [],
        permissionMode: options.permissionMode ?? 'default',
        env: {
          ...process.env,
          PWD: options.workingDirectory,
          INIT_CWD: options.workingDirectory,
        },
      });
    } finally {
      // Restore the original working directory
      process.chdir(originalCwd);
    }
    // Store the active session
    this.activeSessions.set(sessionId.value, {
      session,
      sdkSession,
      sdkSessionId: undefined,
    });

    // Start consuming the stream to get the session ID from the init message
    this.initializeSession(sessionId).catch((error) => {
      console.error(`Failed to initialize session ${sessionId.value}:`, error);
    });

    return session;
  }

  async resumeSession(sessionId: SessionId): Promise<Session> {
    // Check if session is already active
    const existingActive = this.activeSessions.get(sessionId.value);
    if (existingActive) {
      return existingActive.session;
    }

    // Find the session in repository
    const session = await this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new Error(`Session not found: ${sessionId.value}`);
    }

    const sdkSessionId = session.sdkSessionId;
    if (!sdkSessionId) {
      throw new Error(
        `Session ${sessionId.value} has no SDK session ID to resume`,
      );
    }

    // Resume the SDK session in the correct working directory
    const originalCwd = process.cwd();
    let sdkSession: SDKSession;
    try {
      process.chdir(session.workingDirectory);
      sdkSession = unstable_v2_resumeSession(sdkSessionId, {
        model: session.model,
        allowedTools: [],
        disallowedTools: [],
        permissionMode: 'default',
        env: {
          ...process.env,
          PWD: session.workingDirectory,
          INIT_CWD: session.workingDirectory,
        },
      });
    } finally {
      process.chdir(originalCwd);
    }

    // Mark as running again
    const runningResult = session.markAsRunning(sdkSessionId);
    const activeSession = isOk(runningResult) ? runningResult.value : session;

    // Store the active session
    this.activeSessions.set(sessionId.value, {
      session: activeSession,
      sdkSession,
      sdkSessionId,
    });

    await this.sessionRepository.save(activeSession);
    return activeSession;
  }

  async resumeSessionBySdkId(
    sdkSessionId: string,
    options: StartSessionOptions,
  ): Promise<Session> {
    const sessionId = SessionId.generate();
    const now = new Date();

    // Create a new domain session for this resumed SDK session
    const sessionResult = Session.create({
      id: sessionId,
      workingDirectory: options.workingDirectory,
      sdkSessionId,
      status: SessionStatus.running(),
      model: options.model,
      messages: [],
      createdAt: now,
      updatedAt: now,
    });

    if (!isOk(sessionResult)) {
      throw new Error(
        `Failed to create session: ${sessionResult.error.message}`,
      );
    }

    const session = sessionResult.value;

    // Resume the SDK session in the correct working directory
    const originalCwd = process.cwd();
    let sdkSession: SDKSession;
    try {
      process.chdir(options.workingDirectory);
      sdkSession = unstable_v2_resumeSession(sdkSessionId, {
        model: options.model,
        allowedTools: options.allowedTools ?? [],
        disallowedTools: options.disallowedTools ?? [],
        permissionMode: options.permissionMode ?? 'default',
        env: {
          ...process.env,
          PWD: options.workingDirectory,
          INIT_CWD: options.workingDirectory,
        },
      });
    } finally {
      process.chdir(originalCwd);
    }

    // Store the active session
    this.activeSessions.set(sessionId.value, {
      session,
      sdkSession,
      sdkSessionId,
    });

    await this.sessionRepository.save(session);
    return session;
  }

  private async initializeSession(sessionId: SessionId): Promise<void> {
    const activeSession = this.activeSessions.get(sessionId.value);
    if (!activeSession) {
      console.log(
        `[Session ${sessionId.value}] No active session found for initialization`,
      );
      return;
    }

    console.log(
      `[Session ${sessionId.value}] Starting initialization, consuming stream...`,
    );
    let initialized = false;

    try {
      // Consume and persist all messages from the stream
      for await (const msg of activeSession.sdkSession.stream()) {
        console.log(
          `[Session ${sessionId.value}] Received message type: ${msg.type}`,
          'session_id' in msg ? `(has session_id: ${msg.session_id})` : '',
        );

        // Handle session initialization - check for init message with session_id
        if (!initialized && msg.type === 'system' && 'session_id' in msg) {
          const sdkSessionId = String(msg.session_id);
          activeSession.sdkSessionId = sdkSessionId;
          console.log(
            `[Session ${sessionId.value}] Got SDK session ID: ${sdkSessionId}`,
          );

          const runningResult =
            activeSession.session.markAsRunning(sdkSessionId);
          if (isOk(runningResult)) {
            activeSession.session = runningResult.value;
            await this.sessionRepository.save(runningResult.value);
            initialized = true;
            console.log(
              `[Session ${sessionId.value}] Marked as running and saved`,
            );
          } else {
            console.error(
              `[Session ${sessionId.value}] Failed to mark as running:`,
              runningResult.error,
            );
          }
        }

        // Persist all messages (for conversation history)
        const convertedMessage = this.convertMessage(msg, sessionId.value);
        await this.persistMessage(sessionId, convertedMessage);
      }
      console.log(`[Session ${sessionId.value}] Stream ended`);
    } catch (error) {
      console.error(
        `[Session ${sessionId.value}] Error during initialization:`,
        error,
      );
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const currentSession = this.activeSessions.get(sessionId.value);
      if (currentSession) {
        const errorSession = currentSession.session.markAsError(errorMessage);
        currentSession.session = errorSession;
        await this.sessionRepository.save(errorSession);
      }
    }
  }

  async stopSession(sessionId: SessionId): Promise<void> {
    const activeSession = this.activeSessions.get(sessionId.value);
    if (!activeSession) {
      const session = await this.sessionRepository.findById(sessionId);
      if (!session) {
        throw new Error(`Session not found: ${sessionId.value}`);
      }
      // Session exists but is not active - mark as stopped if running
      if (session.status.isRunning) {
        const stoppedResult = session.markAsStopped();
        if (isOk(stoppedResult)) {
          await this.sessionRepository.save(stoppedResult.value);
        }
      }
      return;
    }

    // Close the SDK session
    activeSession.sdkSession.close();

    // Get the latest session from repository (may have been updated)
    const currentSession = await this.sessionRepository.findById(sessionId);
    const sessionToStop = currentSession ?? activeSession.session;

    // Update session status based on current state
    if (sessionToStop.status.isRunning) {
      const stoppedResult = sessionToStop.markAsStopped();
      if (isOk(stoppedResult)) {
        await this.sessionRepository.save(stoppedResult.value);
      }
    } else if (sessionToStop.status.isPending) {
      // If still pending, mark as error since we're forcefully stopping
      const errorSession = sessionToStop.markAsError(
        'Session stopped before initialization completed',
      );
      await this.sessionRepository.save(errorSession);
    }

    this.activeSessions.delete(sessionId.value);
  }

  async sendMessage(
    sessionId: SessionId,
    message: string,
  ): Promise<SendMessageResult> {
    const activeSession = this.activeSessions.get(sessionId.value);
    if (!activeSession) {
      return {
        success: false,
        error: `Session not found or not active: ${sessionId.value}`,
      };
    }

    try {
      // Persist the user message before sending
      const userMessage: SessionMessage = {
        type: 'user',
        content: message,
        uuid: crypto.randomUUID(),
        sessionId: sessionId.value,
        raw: null,
      };
      await this.persistMessage(sessionId, userMessage);

      await activeSession.sdkSession.send(message);
      return { success: true };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      return {
        success: false,
        error: errorMessage,
      };
    }
  }

  async *streamMessages(
    sessionId: SessionId,
  ): AsyncGenerator<SessionMessage, void> {
    const activeSession = this.activeSessions.get(sessionId.value);
    if (!activeSession) {
      // If session is not active, return stored messages from repository
      // Filter out system and assistant messages
      const session = await this.sessionRepository.findById(sessionId);
      if (session) {
        for (const msg of session.messages) {
          if (msg.type !== 'system' && msg.type !== 'assistant') {
            yield {
              type: msg.type,
              content: msg.content,
              uuid: msg.uuid,
              sessionId: sessionId.value,
              raw: null,
            };
          }
        }
      }
      return;
    }

    try {
      for await (const message of activeSession.sdkSession.stream()) {
        const convertedMessage = this.convertMessage(message, sessionId.value);

        // Persist the message to the session
        await this.persistMessage(sessionId, convertedMessage);

        yield convertedMessage;
      }
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown error';
      const errorMsg: SessionMessage = {
        type: 'error',
        content: errorMessage,
        uuid: crypto.randomUUID(),
        sessionId: sessionId.value,
        raw: error,
      };

      // Persist error message too
      await this.persistMessage(sessionId, errorMsg);

      yield errorMsg;
    }
  }

  private async persistMessage(
    sessionId: SessionId,
    message: SessionMessage,
  ): Promise<void> {
    try {
      const session = await this.sessionRepository.findById(sessionId);
      if (session) {
        const domainMessage = DomainSessionMessage.create(
          message.type,
          message.content,
          message.uuid,
        );
        const updatedSession = session.addMessage(domainMessage);
        await this.sessionRepository.save(updatedSession);

        // Update active session reference
        const activeSession = this.activeSessions.get(sessionId.value);
        if (activeSession) {
          activeSession.session = updatedSession;
        }
      }
    } catch (err) {
      console.error('Failed to persist message:', err);
    }
  }

  private convertMessage(
    message: SDKMessage,
    sessionIdValue: string,
  ): SessionMessage {
    const type = this.getMessageType(message);
    const content = this.extractContent(message);
    const uuid =
      'uuid' in message ? (message.uuid as string) : crypto.randomUUID();
    const sdkSessionId =
      'session_id' in message ? (message.session_id as string) : sessionIdValue;

    return {
      type,
      content,
      uuid,
      sessionId: sdkSessionId,
      raw: message,
    };
  }

  private getMessageType(message: SDKMessage): SessionMessageType {
    switch (message.type) {
      case 'assistant':
        return 'assistant';
      case 'user':
        return 'user';
      case 'system':
        return 'system';
      case 'result':
        return 'result';
      case 'stream_event':
        return 'stream_event';
      case 'tool_progress':
        return 'tool_progress';
      default:
        return 'system';
    }
  }

  private extractContent(message: SDKMessage): string {
    if (message.type === 'assistant' && 'message' in message) {
      const assistantMessage = message.message;
      if (assistantMessage && 'content' in assistantMessage) {
        const content = assistantMessage.content;
        if (Array.isArray(content)) {
          return content
            .filter(
              (block): block is { type: 'text'; text: string } =>
                typeof block === 'object' &&
                block !== null &&
                block.type === 'text',
            )
            .map((block) => block.text)
            .join('\n');
        }
        if (typeof content === 'string') {
          return content;
        }
      }
    }

    if (message.type === 'result' && 'result' in message) {
      const result = message.result;
      if (typeof result === 'string') {
        return result;
      }
    }

    if (message.type === 'system' && 'subtype' in message) {
      return `System: ${message.subtype}`;
    }

    return JSON.stringify(message);
  }

  async getSession(sessionId: SessionId): Promise<Session | null> {
    // First check active sessions
    const activeSession = this.activeSessions.get(sessionId.value);
    if (activeSession) {
      return activeSession.session;
    }

    // Fall back to repository
    return this.sessionRepository.findById(sessionId);
  }

  async getActiveSessions(): Promise<Session[]> {
    return Array.from(this.activeSessions.values()).map((as) => as.session);
  }
}

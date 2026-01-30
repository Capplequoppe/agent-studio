import type { Session } from '../../domain/session/session.entity.js';
import type { SessionId } from '../../domain/session/value-objects/session-id.js';

/**
 * Options for starting a new session
 */
export interface StartSessionOptions {
  /** Path to the deployed identity folder */
  workingDirectory: string;
  /** Model to use (e.g., 'claude-sonnet-4-5-20250929') */
  model: string;
  /** List of tools that are auto-allowed without prompting */
  allowedTools?: string[];
  /** List of tools that are disallowed */
  disallowedTools?: string[];
  /** Permission mode for the session */
  permissionMode?: 'default' | 'acceptEdits' | 'plan' | 'dontAsk';
}

/**
 * Message types from the session
 */
export type SessionMessageType =
  | 'assistant'
  | 'user'
  | 'system'
  | 'result'
  | 'stream_event'
  | 'tool_progress'
  | 'error';

/**
 * Simplified session message for application layer
 */
export interface SessionMessage {
  type: SessionMessageType;
  content: string;
  uuid: string;
  sessionId: string;
  raw: unknown;
}

/**
 * Result of sending a message to a session
 */
export interface SendMessageResult {
  success: boolean;
  error?: string;
}

/**
 * Session service interface for managing Claude Agent sessions
 */
export interface SessionService {
  /**
   * Start a new session in the specified working directory
   */
  startSession(options: StartSessionOptions): Promise<Session>;

  /**
   * Resume an existing session by its domain session ID.
   * The session must have a stored SDK session ID to be resumed.
   */
  resumeSession(sessionId: SessionId): Promise<Session>;

  /**
   * Resume a session directly by SDK session ID (from Claude Agent SDK)
   */
  resumeSessionBySdkId(
    sdkSessionId: string,
    options: StartSessionOptions,
  ): Promise<Session>;

  /**
   * Stop an active session
   */
  stopSession(sessionId: SessionId): Promise<void>;

  /**
   * Send a message to an active session
   */
  sendMessage(
    sessionId: SessionId,
    message: string,
  ): Promise<SendMessageResult>;

  /**
   * Get a stream of messages from the session
   */
  streamMessages(sessionId: SessionId): AsyncGenerator<SessionMessage, void>;

  /**
   * Get a session by ID
   */
  getSession(sessionId: SessionId): Promise<Session | null>;

  /**
   * Get all active sessions
   */
  getActiveSessions(): Promise<Session[]>;
}

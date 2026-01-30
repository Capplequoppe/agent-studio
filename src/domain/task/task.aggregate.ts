import type { Callback } from '../callback/callback.entity.js';
import type { CallbackMergeStrategy } from '../callback/value-objects/callback-merge-strategy.js';
import type { IdentityId } from '../identity/value-objects/identity-id.js';
import type { SessionId } from '../session/value-objects/session-id.js';
import { AggregateRoot } from '../shared/aggregate-root.base.js';
import { BusinessRuleError } from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { Name } from '../shared/value-objects/name.js';
import type { PromptContent } from '../shared/value-objects/prompt-content.js';
import type { TaskId } from './value-objects/task-id.js';
import type { TaskPriority } from './value-objects/task-priority.js';
import type { TaskResultFormat } from './value-objects/task-result-format.js';
import { TaskStatus } from './value-objects/task-status.js';

const MAX_CHAIN_DEPTH = 10;

export interface TaskProps {
  id: TaskId;
  title: Name;
  prompt: PromptContent;
  status: TaskStatus;
  priority: TaskPriority;
  resultFormat: TaskResultFormat;
  identityRef: IdentityId;
  sessionRef: SessionId | undefined;
  result: string | undefined;
  error: string | undefined;
  createdAt: Date;
  startedAt: Date | undefined;
  completedAt: Date | undefined;
  callbacks: Callback[] | undefined;
  callbackMergeStrategy: CallbackMergeStrategy | undefined;
  sourceTaskId: TaskId | undefined;
  chainDepth: number;
}

export class Task extends AggregateRoot<TaskId> {
  private readonly _title: Name;
  private readonly _prompt: PromptContent;
  private readonly _status: TaskStatus;
  private readonly _priority: TaskPriority;
  private readonly _resultFormat: TaskResultFormat;
  private readonly _identityRef: IdentityId;
  private readonly _sessionRef: SessionId | undefined;
  private readonly _result: string | undefined;
  private readonly _error: string | undefined;
  private readonly _createdAt: Date;
  private readonly _startedAt: Date | undefined;
  private readonly _completedAt: Date | undefined;
  private readonly _callbacks: Callback[];
  private readonly _callbackMergeStrategy: CallbackMergeStrategy | undefined;
  private readonly _sourceTaskId: TaskId | undefined;
  private readonly _chainDepth: number;

  private constructor(props: TaskProps) {
    super(props.id);
    this._title = props.title;
    this._prompt = props.prompt;
    this._status = props.status;
    this._priority = props.priority;
    this._resultFormat = props.resultFormat;
    this._identityRef = props.identityRef;
    this._sessionRef = props.sessionRef;
    this._result = props.result;
    this._error = props.error;
    this._createdAt = props.createdAt;
    this._startedAt = props.startedAt;
    this._completedAt = props.completedAt;
    this._callbacks = props.callbacks ?? [];
    this._callbackMergeStrategy = props.callbackMergeStrategy;
    this._sourceTaskId = props.sourceTaskId;
    this._chainDepth = props.chainDepth;
  }

  get title(): Name {
    return this._title;
  }

  get prompt(): PromptContent {
    return this._prompt;
  }

  get status(): TaskStatus {
    return this._status;
  }

  get priority(): TaskPriority {
    return this._priority;
  }

  get resultFormat(): TaskResultFormat {
    return this._resultFormat;
  }

  get identityRef(): IdentityId {
    return this._identityRef;
  }

  get sessionRef(): SessionId | undefined {
    return this._sessionRef;
  }

  get result(): string | undefined {
    return this._result;
  }

  get error(): string | undefined {
    return this._error;
  }

  get createdAt(): Date {
    return this._createdAt;
  }

  get startedAt(): Date | undefined {
    return this._startedAt;
  }

  get completedAt(): Date | undefined {
    return this._completedAt;
  }

  get callbacks(): readonly Callback[] {
    return this._callbacks;
  }

  get callbackMergeStrategy(): CallbackMergeStrategy | undefined {
    return this._callbackMergeStrategy;
  }

  get sourceTaskId(): TaskId | undefined {
    return this._sourceTaskId;
  }

  get chainDepth(): number {
    return this._chainDepth;
  }

  static create(props: TaskProps): Result<Task, BusinessRuleError> {
    if (props.chainDepth > MAX_CHAIN_DEPTH) {
      return err(
        new BusinessRuleError(
          'MaxChainDepthExceeded',
          `Chain depth ${props.chainDepth} exceeds maximum of ${MAX_CHAIN_DEPTH}`,
        ),
      );
    }
    return ok(new Task(props));
  }

  getEffectiveCallbacks(identityDefaults: readonly Callback[]): Callback[] {
    if (this._callbackMergeStrategy?.isReplace) {
      return [...this._callbacks];
    }
    // Default: append (identity defaults first, then task-specific)
    return [...identityDefaults, ...this._callbacks];
  }

  /**
   * Start the task with a session reference.
   * Transitions from pending -> in_progress
   */
  start(sessionRef: SessionId): Result<Task, BusinessRuleError> {
    if (!this._status.canStart) {
      return err(
        new BusinessRuleError(
          'TaskCanOnlyStartFromPending',
          `Cannot start task in status '${this._status.value}'. Task must be in 'pending' status.`,
        ),
      );
    }

    return ok(
      new Task({
        id: this.id,
        title: this._title,
        prompt: this._prompt,
        status: TaskStatus.inProgress(),
        priority: this._priority,
        resultFormat: this._resultFormat,
        identityRef: this._identityRef,
        sessionRef,
        result: undefined,
        error: undefined,
        createdAt: this._createdAt,
        startedAt: new Date(),
        completedAt: undefined,
        callbacks: this._callbacks,
        callbackMergeStrategy: this._callbackMergeStrategy,
        sourceTaskId: this._sourceTaskId,
        chainDepth: this._chainDepth,
      }),
    );
  }

  /**
   * Complete the task with a result.
   * Transitions from in_progress -> completed
   */
  complete(result: string): Result<Task, BusinessRuleError> {
    if (!this._status.canComplete) {
      return err(
        new BusinessRuleError(
          'TaskCanOnlyCompleteFromInProgress',
          `Cannot complete task in status '${this._status.value}'. Task must be in 'in_progress' status.`,
        ),
      );
    }

    return ok(
      new Task({
        id: this.id,
        title: this._title,
        prompt: this._prompt,
        status: TaskStatus.completed(),
        priority: this._priority,
        resultFormat: this._resultFormat,
        identityRef: this._identityRef,
        sessionRef: this._sessionRef,
        result,
        error: undefined,
        createdAt: this._createdAt,
        startedAt: this._startedAt,
        completedAt: new Date(),
        callbacks: this._callbacks,
        callbackMergeStrategy: this._callbackMergeStrategy,
        sourceTaskId: this._sourceTaskId,
        chainDepth: this._chainDepth,
      }),
    );
  }

  /**
   * Fail the task with an error message.
   * Transitions from in_progress -> failed
   */
  fail(errorMessage: string): Result<Task, BusinessRuleError> {
    if (!this._status.canFail) {
      return err(
        new BusinessRuleError(
          'TaskCanOnlyFailFromInProgress',
          `Cannot fail task in status '${this._status.value}'. Task must be in 'in_progress' status.`,
        ),
      );
    }

    return ok(
      new Task({
        id: this.id,
        title: this._title,
        prompt: this._prompt,
        status: TaskStatus.failed(),
        priority: this._priority,
        resultFormat: this._resultFormat,
        identityRef: this._identityRef,
        sessionRef: this._sessionRef,
        result: undefined,
        error: errorMessage,
        createdAt: this._createdAt,
        startedAt: this._startedAt,
        completedAt: new Date(),
        callbacks: this._callbacks,
        callbackMergeStrategy: this._callbackMergeStrategy,
        sourceTaskId: this._sourceTaskId,
        chainDepth: this._chainDepth,
      }),
    );
  }

  /**
   * Cancel the task.
   * Transitions from pending or in_progress -> cancelled
   */
  cancel(): Result<Task, BusinessRuleError> {
    if (!this._status.canCancel) {
      return err(
        new BusinessRuleError(
          'TaskCannotBeCancelled',
          `Cannot cancel task in status '${this._status.value}'. Task must be in 'pending' or 'in_progress' status.`,
        ),
      );
    }

    return ok(
      new Task({
        id: this.id,
        title: this._title,
        prompt: this._prompt,
        status: TaskStatus.cancelled(),
        priority: this._priority,
        resultFormat: this._resultFormat,
        identityRef: this._identityRef,
        sessionRef: this._sessionRef,
        result: undefined,
        error: undefined,
        createdAt: this._createdAt,
        startedAt: this._startedAt,
        completedAt: new Date(),
        callbacks: this._callbacks,
        callbackMergeStrategy: this._callbackMergeStrategy,
        sourceTaskId: this._sourceTaskId,
        chainDepth: this._chainDepth,
      }),
    );
  }

  /**
   * Update task properties (only allowed when pending).
   */
  update(props: {
    title?: Name;
    prompt?: PromptContent;
    priority?: TaskPriority;
    resultFormat?: TaskResultFormat;
    callbacks?: Callback[];
    callbackMergeStrategy?: CallbackMergeStrategy;
  }): Result<Task, BusinessRuleError> {
    if (!this._status.isPending) {
      return err(
        new BusinessRuleError(
          'TaskCanOnlyBeUpdatedWhenPending',
          `Cannot update task in status '${this._status.value}'. Task must be in 'pending' status.`,
        ),
      );
    }

    return ok(
      new Task({
        id: this.id,
        title: props.title ?? this._title,
        prompt: props.prompt ?? this._prompt,
        status: this._status,
        priority: props.priority ?? this._priority,
        resultFormat: props.resultFormat ?? this._resultFormat,
        identityRef: this._identityRef,
        sessionRef: this._sessionRef,
        result: this._result,
        error: this._error,
        createdAt: this._createdAt,
        startedAt: this._startedAt,
        completedAt: this._completedAt,
        callbacks: props.callbacks ?? this._callbacks,
        callbackMergeStrategy:
          props.callbackMergeStrategy ?? this._callbackMergeStrategy,
        sourceTaskId: this._sourceTaskId,
        chainDepth: this._chainDepth,
      }),
    );
  }
}

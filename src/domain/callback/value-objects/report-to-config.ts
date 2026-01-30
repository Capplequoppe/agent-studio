import type { IdentityId } from '../../identity/value-objects/identity-id.js';
import {
  InvalidLengthError,
  type ValidationError,
} from '../../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../shared/result.js';
import { ValueObject } from '../../shared/value-object.base.js';

const MIN_TITLE_LENGTH = 1;
const MAX_TITLE_LENGTH = 100;
const MIN_PROMPT_LENGTH = 1;
const MAX_PROMPT_LENGTH = 100000;
const MIN_PRIORITY = 1;
const MAX_PRIORITY = 10;
const DEFAULT_PRIORITY = 5;

interface ReportToConfigProps {
  targetIdentityId: IdentityId;
  taskTitle: string;
  taskPromptTemplate: string;
  priority: number;
}

export class ReportToConfig extends ValueObject<ReportToConfigProps> {
  private constructor(props: ReportToConfigProps) {
    super(props);
  }

  get targetIdentityId(): IdentityId {
    return this.props.targetIdentityId;
  }

  get taskTitle(): string {
    return this.props.taskTitle;
  }

  get taskPromptTemplate(): string {
    return this.props.taskPromptTemplate;
  }

  get priority(): number {
    return this.props.priority;
  }

  static create(input: {
    targetIdentityId: IdentityId;
    taskTitle: string;
    taskPromptTemplate: string;
    priority?: number;
  }): Result<ReportToConfig, ValidationError> {
    // Validate taskTitle
    const trimmedTitle = input.taskTitle.trim();
    if (
      trimmedTitle.length < MIN_TITLE_LENGTH ||
      trimmedTitle.length > MAX_TITLE_LENGTH
    ) {
      return err(
        new InvalidLengthError(
          'taskTitle',
          trimmedTitle.length,
          MIN_TITLE_LENGTH,
          MAX_TITLE_LENGTH,
        ),
      );
    }

    // Validate taskPromptTemplate
    const trimmedPrompt = input.taskPromptTemplate.trim();
    if (
      trimmedPrompt.length < MIN_PROMPT_LENGTH ||
      trimmedPrompt.length > MAX_PROMPT_LENGTH
    ) {
      return err(
        new InvalidLengthError(
          'taskPromptTemplate',
          trimmedPrompt.length,
          MIN_PROMPT_LENGTH,
          MAX_PROMPT_LENGTH,
        ),
      );
    }

    // Validate priority
    const priority = input.priority ?? DEFAULT_PRIORITY;
    if (priority < MIN_PRIORITY || priority > MAX_PRIORITY) {
      return err(
        new InvalidLengthError(
          'priority',
          priority,
          MIN_PRIORITY,
          MAX_PRIORITY,
        ),
      );
    }

    return ok(
      new ReportToConfig({
        targetIdentityId: input.targetIdentityId,
        taskTitle: trimmedTitle,
        taskPromptTemplate: trimmedPrompt,
        priority,
      }),
    );
  }

  /**
   * Renders the task prompt by replacing template variables with actual values.
   * Supported variables:
   * - {{result}} - Completed task's result
   * - {{error}} - Error message (if failed)
   * - {{status}} - "completed" or "failed"
   * - {{sourceTaskId}} - ID of the triggering task
   * - {{sourceTaskTitle}} - Title of the triggering task
   * - {{sourceIdentityName}} - Name of the source identity
   */
  renderPrompt(context: {
    result?: string;
    error?: string;
    status: 'completed' | 'failed';
    sourceTaskId: string;
    sourceTaskTitle: string;
    sourceIdentityName: string;
  }): string {
    return this.props.taskPromptTemplate
      .replace(/\{\{result\}\}/g, context.result ?? '')
      .replace(/\{\{error\}\}/g, context.error ?? '')
      .replace(/\{\{status\}\}/g, context.status)
      .replace(/\{\{sourceTaskId\}\}/g, context.sourceTaskId)
      .replace(/\{\{sourceTaskTitle\}\}/g, context.sourceTaskTitle)
      .replace(/\{\{sourceIdentityName\}\}/g, context.sourceIdentityName);
  }

  override toString(): string {
    return `ReportToConfig(target: ${this.props.targetIdentityId.value}, title: ${this.props.taskTitle})`;
  }
}

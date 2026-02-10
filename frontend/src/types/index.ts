export interface ModelDto {
  name: string;
  version: string | undefined;
}

export interface HookDto {
  id: string;
  location: string;
  type: 'prompt' | 'command';
  command: string | undefined;
  prompt: string | undefined;
}

// Callback types
export type CallbackType = 'webhook' | 'report_to';

export interface WebhookConfigDto {
  url: string;
  method: string;
  headers: Record<string, string>;
  retryCount: number;
  timeoutMs: number;
  includeResult: boolean;
}

export interface ReportToConfigDto {
  targetIdentityId: string;
  taskTitle: string;
  taskPromptTemplate: string;
  priority: number;
}

export interface CallbackDto {
  id: string;
  type: CallbackType;
  webhookConfig?: WebhookConfigDto;
  reportToConfig?: ReportToConfigDto;
  triggerOnSuccess: boolean;
  triggerOnFailure: boolean;
}

export interface CreateWebhookConfigRequest {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  retryCount?: number;
  timeoutMs?: number;
  includeResult?: boolean;
}

export interface CreateReportToConfigRequest {
  targetIdentityId: string;
  taskTitle: string;
  taskPromptTemplate: string;
  priority?: number;
}

export interface CreateCallbackRequest {
  type: CallbackType;
  webhookConfig?: CreateWebhookConfigRequest;
  reportToConfig?: CreateReportToConfigRequest;
  triggerOnSuccess?: boolean;
  triggerOnFailure?: boolean;
}

export type CallbackMergeStrategy = 'append' | 'replace';

export interface IdentityDto {
  id: string;
  name: string;
  description: string;
  content: string;
  subAgentRefs: string[];
  skillRefs: string[];
  defaultCallbacks: CallbackDto[];
}

/**
 * @deprecated Use IdentityDto instead
 */
export type Identity = IdentityDto;

export interface SkillDto {
  id: string;
  name: string;
  description: string;
  content: string;
  context: string | undefined;
  disableModelInvocation: boolean;
  allowedTools: string[];
  model: ModelDto | undefined;
  agentRef: string | undefined;
  hooks: HookDto[];
  userInvocable: boolean;
}

export interface SubAgentDto {
  id: string;
  name: string;
  description: string;
  content: string;
  allowedTools: string[];
  disallowedTools: string[];
  model: ModelDto | undefined;
  permissionMode: string | undefined;
  skillRefs: string[];
  hooks: HookDto[];
}

export interface CreateIdentityRequest {
  name: string;
  description: string;
  content: string;
  subAgentRefs?: string[];
  skillRefs?: string[];
  defaultCallbacks?: CreateCallbackRequest[];
}

export interface CreateSkillRequest {
  name: string;
  description: string;
  content: string;
  context?: string;
  disableModelInvocation?: boolean;
  allowedTools?: string[];
  model?: ModelDto;
  agentRef?: string;
  userInvocable?: boolean;
}

export interface CreateSubAgentRequest {
  name: string;
  description: string;
  content: string;
  allowedTools?: string[];
  disallowedTools?: string[];
  model?: ModelDto;
  permissionMode?: string;
  skillRefs?: string[];
}

// Task types
export type TaskStatus =
  | 'pending'
  | 'in_progress'
  | 'completed'
  | 'failed'
  | 'cancelled';

export type TaskResultFormat = 'json' | 'text';

export interface TaskDto {
  id: string;
  title: string;
  prompt: string;
  status: TaskStatus;
  priority: number;
  resultFormat: TaskResultFormat;
  identityRef: string;
  sessionRef?: string;
  result?: string;
  error?: string;
  createdAt: string;
  startedAt?: string;
  completedAt?: string;
  callbacks: CallbackDto[];
  callbackMergeStrategy?: CallbackMergeStrategy;
  sourceTaskId?: string;
  chainDepth: number;
}

export interface CreateTaskRequest {
  title: string;
  prompt: string;
  priority?: number;
  resultFormat?: TaskResultFormat;
  identityRef: string;
  callbacks?: CreateCallbackRequest[];
  callbackMergeStrategy?: CallbackMergeStrategy;
}

export interface UpdateTaskRequest {
  title?: string;
  prompt?: string;
  priority?: number;
  resultFormat?: TaskResultFormat;
  callbacks?: CreateCallbackRequest[];
  callbackMergeStrategy?: CallbackMergeStrategy;
}

export interface TaskExecutionResult {
  task: TaskDto;
  sessionId: string;
  workingDirectory: string;
}

// Session types
export type SessionStatus = 'pending' | 'running' | 'stopped' | 'error';

export interface SessionDto {
  id: string;
  workingDirectory: string;
  sdkSessionId?: string;
  status: SessionStatus;
  errorMessage?: string;
  model: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
  isActive: boolean;
}

export interface SessionMessageDto {
  type:
    | 'assistant'
    | 'user'
    | 'system'
    | 'result'
    | 'stream_event'
    | 'tool_progress'
    | 'error';
  content: string;
  uuid: string;
  sessionId: string;
}

export interface SendMessageResult {
  success: boolean;
  error?: string;
}

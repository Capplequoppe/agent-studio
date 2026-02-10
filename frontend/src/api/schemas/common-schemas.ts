import { z } from 'zod';

/**
 * Common schemas for existing entities
 */

export const modelSchema = z.object({
  name: z.string(),
  version: z.string().optional(),
});

export const hookSchema = z.object({
  id: z.string().uuid(),
  location: z.string(),
  type: z.enum(['prompt', 'command']),
  command: z.string().optional(),
  prompt: z.string().optional(),
});

export const webhookConfigSchema = z.object({
  url: z.string().url(),
  method: z.string(),
  headers: z.record(z.string(), z.string()),
  retryCount: z.number().int().nonnegative(),
  timeoutMs: z.number().int().positive(),
  includeResult: z.boolean(),
});

export const reportToConfigSchema = z.object({
  targetIdentityId: z.string().uuid(),
  taskTitle: z.string(),
  taskPromptTemplate: z.string(),
  priority: z.number().int(),
});

export const callbackSchema = z.object({
  id: z.string().uuid(),
  type: z.enum(['webhook', 'report_to']),
  webhookConfig: webhookConfigSchema.optional(),
  reportToConfig: reportToConfigSchema.optional(),
  triggerOnSuccess: z.boolean(),
  triggerOnFailure: z.boolean(),
});

export const identitySchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string(),
  content: z.string(),
  subAgentRefs: z.array(z.string().uuid()),
  skillRefs: z.array(z.string().uuid()),
  defaultCallbacks: z.array(callbackSchema),
});

export const skillSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string(),
  content: z.string(),
  context: z.string().optional(),
  disableModelInvocation: z.boolean(),
  allowedTools: z.array(z.string()),
  model: modelSchema.optional(),
  agentRef: z.string().uuid().optional(),
  hooks: z.array(hookSchema),
  userInvocable: z.boolean(),
});

export const subAgentSchema = z.object({
  id: z.string().uuid(),
  name: z.string().min(1),
  description: z.string(),
  content: z.string(),
  allowedTools: z.array(z.string()),
  disallowedTools: z.array(z.string()),
  model: modelSchema.optional(),
  permissionMode: z.string().optional(),
  skillRefs: z.array(z.string().uuid()),
  hooks: z.array(hookSchema),
});

export const taskSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1),
  prompt: z.string(),
  status: z.enum([
    'pending',
    'in_progress',
    'completed',
    'failed',
    'cancelled',
  ]),
  priority: z.number().int(),
  resultFormat: z.enum(['json', 'text']),
  identityRef: z.string().uuid(),
  sessionRef: z.string().uuid().optional(),
  result: z.string().optional(),
  error: z.string().optional(),
  createdAt: z.string().datetime(),
  startedAt: z.string().datetime().optional(),
  completedAt: z.string().datetime().optional(),
  callbacks: z.array(callbackSchema),
  callbackMergeStrategy: z.enum(['append', 'replace']).optional(),
  sourceTaskId: z.string().uuid().optional(),
  chainDepth: z.number().int().nonnegative(),
});

export const sessionSchema = z.object({
  id: z.string().uuid(),
  workingDirectory: z.string(),
  sdkSessionId: z.string().optional(),
  status: z.enum(['pending', 'running', 'stopped', 'error']),
  errorMessage: z.string().optional(),
  model: z.string(),
  messageCount: z.number().int().nonnegative(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  isActive: z.boolean(),
});

export const sessionMessageSchema = z.object({
  type: z.enum([
    'assistant',
    'user',
    'system',
    'result',
    'stream_event',
    'tool_progress',
    'error',
  ]),
  content: z.string(),
  uuid: z.string().uuid(),
  sessionId: z.string().uuid(),
});

export const taskExecutionResultSchema = z.object({
  task: taskSchema,
  sessionId: z.string().uuid(),
  workingDirectory: z.string(),
});

export const sendMessageResultSchema = z.object({
  success: z.boolean(),
  error: z.string().optional(),
});

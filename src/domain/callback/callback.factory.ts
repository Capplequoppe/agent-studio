import type { IdentityId } from '../identity/value-objects/identity-id.js';
import type { DomainError } from '../shared/errors/domain-errors.js';
import { ok, type Result } from '../shared/result.js';
import { Callback, type CallbackProps } from './callback.entity.js';
import { CallbackId } from './value-objects/callback-id.js';
import {
  CallbackType,
  type CallbackTypeValue,
} from './value-objects/callback-type.js';
import { ReportToConfig } from './value-objects/report-to-config.js';
import { WebhookConfig } from './value-objects/webhook-config.js';

export interface CreateWebhookCallbackInput {
  id?: string;
  url: string;
  method?: string;
  headers?: Record<string, string>;
  retryCount?: number;
  timeoutMs?: number;
  includeResult?: boolean;
  triggerOnSuccess?: boolean;
  triggerOnFailure?: boolean;
}

export interface CreateReportToCallbackInput {
  id?: string;
  targetIdentityId: IdentityId;
  taskTitle: string;
  taskPromptTemplate: string;
  priority?: number;
  triggerOnSuccess?: boolean;
  triggerOnFailure?: boolean;
}

export interface CreateCallbackInput {
  id?: string;
  type: CallbackTypeValue;
  webhookConfig?: {
    url: string;
    method?: string;
    headers?: Record<string, string>;
    retryCount?: number;
    timeoutMs?: number;
    includeResult?: boolean;
  };
  reportToConfig?: {
    targetIdentityId: IdentityId;
    taskTitle: string;
    taskPromptTemplate: string;
    priority?: number;
  };
  triggerOnSuccess?: boolean;
  triggerOnFailure?: boolean;
}

export function createWebhookCallback(
  input: CreateWebhookCallbackInput,
): Result<Callback, DomainError> {
  const idResult = input.id
    ? CallbackId.create(input.id)
    : ok(CallbackId.generate());
  if (!idResult.ok) return idResult;

  const configInput: {
    url: string;
    method?: string;
    headers?: Record<string, string>;
    retryCount?: number;
    timeoutMs?: number;
    includeResult?: boolean;
  } = { url: input.url };
  if (input.method !== undefined) configInput.method = input.method;
  if (input.headers !== undefined) configInput.headers = input.headers;
  if (input.retryCount !== undefined) configInput.retryCount = input.retryCount;
  if (input.timeoutMs !== undefined) configInput.timeoutMs = input.timeoutMs;
  if (input.includeResult !== undefined)
    configInput.includeResult = input.includeResult;

  const webhookConfigResult = WebhookConfig.create(configInput);
  if (!webhookConfigResult.ok) return webhookConfigResult;

  const props: CallbackProps = {
    id: idResult.value,
    type: CallbackType.webhook(),
    webhookConfig: webhookConfigResult.value,
    reportToConfig: undefined,
    triggerOnSuccess: input.triggerOnSuccess ?? true,
    triggerOnFailure: input.triggerOnFailure ?? true,
  };

  return Callback.create(props);
}

export function createReportToCallback(
  input: CreateReportToCallbackInput,
): Result<Callback, DomainError> {
  const idResult = input.id
    ? CallbackId.create(input.id)
    : ok(CallbackId.generate());
  if (!idResult.ok) return idResult;

  const configInput: {
    targetIdentityId: IdentityId;
    taskTitle: string;
    taskPromptTemplate: string;
    priority?: number;
  } = {
    targetIdentityId: input.targetIdentityId,
    taskTitle: input.taskTitle,
    taskPromptTemplate: input.taskPromptTemplate,
  };
  if (input.priority !== undefined) configInput.priority = input.priority;

  const reportToConfigResult = ReportToConfig.create(configInput);
  if (!reportToConfigResult.ok) return reportToConfigResult;

  const props: CallbackProps = {
    id: idResult.value,
    type: CallbackType.reportTo(),
    webhookConfig: undefined,
    reportToConfig: reportToConfigResult.value,
    triggerOnSuccess: input.triggerOnSuccess ?? true,
    triggerOnFailure: input.triggerOnFailure ?? true,
  };

  return Callback.create(props);
}

export function createCallback(
  input: CreateCallbackInput,
): Result<Callback, DomainError> {
  const idResult = input.id
    ? CallbackId.create(input.id)
    : ok(CallbackId.generate());
  if (!idResult.ok) return idResult;

  const typeResult = CallbackType.create(input.type);
  if (!typeResult.ok) return typeResult;

  let webhookConfig: WebhookConfig | undefined;
  let reportToConfig: ReportToConfig | undefined;

  if (typeResult.value.isWebhook && input.webhookConfig) {
    const webhookConfigResult = WebhookConfig.create(input.webhookConfig);
    if (!webhookConfigResult.ok) return webhookConfigResult;
    webhookConfig = webhookConfigResult.value;
  }

  if (typeResult.value.isReportTo && input.reportToConfig) {
    const reportToConfigResult = ReportToConfig.create(input.reportToConfig);
    if (!reportToConfigResult.ok) return reportToConfigResult;
    reportToConfig = reportToConfigResult.value;
  }

  const props: CallbackProps = {
    id: idResult.value,
    type: typeResult.value,
    webhookConfig,
    reportToConfig,
    triggerOnSuccess: input.triggerOnSuccess ?? true,
    triggerOnFailure: input.triggerOnFailure ?? true,
  };

  return Callback.create(props);
}

export function reconstituteCallback(
  props: CallbackProps,
): Result<Callback, DomainError> {
  return Callback.create(props);
}

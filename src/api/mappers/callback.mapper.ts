import type { Callback } from '../../domain/callback/callback.entity.js';
import { createCallback } from '../../domain/callback/callback.factory.js';
import { IdentityId } from '../../domain/identity/value-objects/identity-id.js';
import type { DomainError } from '../../domain/shared/errors/domain-errors.js';
import { isOk, type Result } from '../../domain/shared/result.js';
import type {
  CallbackResponseDto,
  CreateCallbackRequestDto,
} from '../dto/callback.dto.js';

export function callbackToResponseDto(callback: Callback): CallbackResponseDto {
  const response: CallbackResponseDto = {
    id: callback.id.value,
    type: callback.type.value,
    triggerOnSuccess: callback.triggerOnSuccess,
    triggerOnFailure: callback.triggerOnFailure,
  };

  if (callback.webhookConfig) {
    response.webhookConfig = {
      url: callback.webhookConfig.url,
      method: callback.webhookConfig.method,
      headers: { ...callback.webhookConfig.headers },
      retryCount: callback.webhookConfig.retryCount,
      timeoutMs: callback.webhookConfig.timeoutMs,
      includeResult: callback.webhookConfig.includeResult,
    };
  }

  if (callback.reportToConfig) {
    response.reportToConfig = {
      targetIdentityId: callback.reportToConfig.targetIdentityId.value,
      taskTitle: callback.reportToConfig.taskTitle,
      taskPromptTemplate: callback.reportToConfig.taskPromptTemplate,
      priority: callback.reportToConfig.priority,
    };
  }

  return response;
}

export function callbacksToResponseDto(
  callbacks: readonly Callback[],
): CallbackResponseDto[] {
  return callbacks.map(callbackToResponseDto);
}

export function requestDtoToCallback(
  dto: CreateCallbackRequestDto,
  id?: string,
): Result<Callback, DomainError> {
  let reportToConfig:
    | {
        targetIdentityId: IdentityId;
        taskTitle: string;
        taskPromptTemplate: string;
        priority?: number;
      }
    | undefined;

  if (dto.reportToConfig) {
    const identityIdResult = IdentityId.create(
      dto.reportToConfig.targetIdentityId,
    );
    if (!isOk(identityIdResult)) {
      return identityIdResult;
    }
    const configObj: {
      targetIdentityId: IdentityId;
      taskTitle: string;
      taskPromptTemplate: string;
      priority?: number;
    } = {
      targetIdentityId: identityIdResult.value,
      taskTitle: dto.reportToConfig.taskTitle,
      taskPromptTemplate: dto.reportToConfig.taskPromptTemplate,
    };
    if (dto.reportToConfig.priority !== undefined) {
      configObj.priority = dto.reportToConfig.priority;
    }
    reportToConfig = configObj;
  }

  let webhookConfig:
    | {
        url: string;
        method?: string;
        headers?: Record<string, string>;
        retryCount?: number;
        timeoutMs?: number;
        includeResult?: boolean;
      }
    | undefined;

  if (dto.webhookConfig) {
    const configObj: {
      url: string;
      method?: string;
      headers?: Record<string, string>;
      retryCount?: number;
      timeoutMs?: number;
      includeResult?: boolean;
    } = {
      url: dto.webhookConfig.url,
    };
    if (dto.webhookConfig.method !== undefined) {
      configObj.method = dto.webhookConfig.method;
    }
    if (dto.webhookConfig.headers !== undefined) {
      configObj.headers = dto.webhookConfig.headers;
    }
    if (dto.webhookConfig.retryCount !== undefined) {
      configObj.retryCount = dto.webhookConfig.retryCount;
    }
    if (dto.webhookConfig.timeoutMs !== undefined) {
      configObj.timeoutMs = dto.webhookConfig.timeoutMs;
    }
    if (dto.webhookConfig.includeResult !== undefined) {
      configObj.includeResult = dto.webhookConfig.includeResult;
    }
    webhookConfig = configObj;
  }

  const input: {
    id?: string;
    type: 'webhook' | 'report_to';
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
  } = {
    type: dto.type as 'webhook' | 'report_to',
  };

  if (id !== undefined) input.id = id;
  if (webhookConfig !== undefined) input.webhookConfig = webhookConfig;
  if (reportToConfig !== undefined) input.reportToConfig = reportToConfig;
  if (dto.triggerOnSuccess !== undefined)
    input.triggerOnSuccess = dto.triggerOnSuccess;
  if (dto.triggerOnFailure !== undefined)
    input.triggerOnFailure = dto.triggerOnFailure;

  return createCallback(input);
}

export function requestDtosToCallbacks(
  dtos: CreateCallbackRequestDto[],
): Result<Callback[], DomainError> {
  const callbacks: Callback[] = [];
  for (const dto of dtos) {
    const result = requestDtoToCallback(dto);
    if (!isOk(result)) {
      return result;
    }
    callbacks.push(result.value);
  }
  return { ok: true, value: callbacks };
}

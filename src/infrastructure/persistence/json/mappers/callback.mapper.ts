import {
  Callback,
  type CallbackProps,
} from '../../../../domain/callback/callback.entity.js';
import { CallbackId } from '../../../../domain/callback/value-objects/callback-id.js';
import { CallbackType } from '../../../../domain/callback/value-objects/callback-type.js';
import { ReportToConfig } from '../../../../domain/callback/value-objects/report-to-config.js';
import { WebhookConfig } from '../../../../domain/callback/value-objects/webhook-config.js';
import { IdentityId } from '../../../../domain/identity/value-objects/identity-id.js';
import type { DomainError } from '../../../../domain/shared/errors/domain-errors.js';
import { isOk, ok, type Result } from '../../../../domain/shared/result.js';
import type { MappingError } from '../../errors/persistence-errors.js';
import type { CallbackDto } from '../dtos/callback.dto.js';

export function callbackToDto(callback: Callback): CallbackDto {
  return {
    id: callback.id.value,
    type: callback.type.value,
    webhookConfig: callback.webhookConfig
      ? {
          url: callback.webhookConfig.url,
          method: callback.webhookConfig.method,
          headers: { ...callback.webhookConfig.headers },
          retryCount: callback.webhookConfig.retryCount,
          timeoutMs: callback.webhookConfig.timeoutMs,
          includeResult: callback.webhookConfig.includeResult,
        }
      : null,
    reportToConfig: callback.reportToConfig
      ? {
          targetIdentityId: callback.reportToConfig.targetIdentityId.value,
          taskTitle: callback.reportToConfig.taskTitle,
          taskPromptTemplate: callback.reportToConfig.taskPromptTemplate,
          priority: callback.reportToConfig.priority,
        }
      : null,
    triggerOnSuccess: callback.triggerOnSuccess,
    triggerOnFailure: callback.triggerOnFailure,
  };
}

export function dtoToCallback(
  dto: CallbackDto,
): Result<Callback, DomainError | MappingError> {
  const idResult = CallbackId.create(dto.id);
  if (!isOk(idResult)) return idResult;

  const typeResult = CallbackType.create(dto.type);
  if (!isOk(typeResult)) return typeResult;

  let webhookConfig: WebhookConfig | undefined;
  if (dto.webhookConfig) {
    const webhookResult = WebhookConfig.create({
      url: dto.webhookConfig.url,
      method: dto.webhookConfig.method,
      headers: dto.webhookConfig.headers,
      retryCount: dto.webhookConfig.retryCount,
      timeoutMs: dto.webhookConfig.timeoutMs,
      includeResult: dto.webhookConfig.includeResult,
    });
    if (!isOk(webhookResult)) return webhookResult;
    webhookConfig = webhookResult.value;
  }

  let reportToConfig: ReportToConfig | undefined;
  if (dto.reportToConfig) {
    const identityIdResult = IdentityId.create(
      dto.reportToConfig.targetIdentityId,
    );
    if (!isOk(identityIdResult)) return identityIdResult;

    const reportToResult = ReportToConfig.create({
      targetIdentityId: identityIdResult.value,
      taskTitle: dto.reportToConfig.taskTitle,
      taskPromptTemplate: dto.reportToConfig.taskPromptTemplate,
      priority: dto.reportToConfig.priority,
    });
    if (!isOk(reportToResult)) return reportToResult;
    reportToConfig = reportToResult.value;
  }

  const props: CallbackProps = {
    id: idResult.value,
    type: typeResult.value,
    webhookConfig,
    reportToConfig,
    triggerOnSuccess: dto.triggerOnSuccess,
    triggerOnFailure: dto.triggerOnFailure,
  };

  return Callback.create(props);
}

export function callbacksToDto(callbacks: readonly Callback[]): CallbackDto[] {
  return callbacks.map(callbackToDto);
}

export function dtoToCallbacks(
  dtos: CallbackDto[],
): Result<Callback[], DomainError | MappingError> {
  const callbacks: Callback[] = [];
  for (const dto of dtos) {
    const result = dtoToCallback(dto);
    if (!isOk(result)) {
      return result;
    }
    callbacks.push(result.value);
  }
  return ok(callbacks);
}

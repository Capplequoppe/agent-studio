import { Entity } from '../shared/entity.base.js';
import {
  BusinessRuleError,
  type DomainError,
} from '../shared/errors/domain-errors.js';
import { err, ok, type Result } from '../shared/result.js';
import type { CallbackId } from './value-objects/callback-id.js';
import type { CallbackType } from './value-objects/callback-type.js';
import type { ReportToConfig } from './value-objects/report-to-config.js';
import type { WebhookConfig } from './value-objects/webhook-config.js';

export interface CallbackProps {
  id: CallbackId;
  type: CallbackType;
  webhookConfig: WebhookConfig | undefined;
  reportToConfig: ReportToConfig | undefined;
  triggerOnSuccess: boolean;
  triggerOnFailure: boolean;
}

export class Callback extends Entity<CallbackId> {
  private readonly _type: CallbackType;
  private readonly _webhookConfig: WebhookConfig | undefined;
  private readonly _reportToConfig: ReportToConfig | undefined;
  private readonly _triggerOnSuccess: boolean;
  private readonly _triggerOnFailure: boolean;

  private constructor(props: CallbackProps) {
    super(props.id);
    this._type = props.type;
    this._webhookConfig = props.webhookConfig;
    this._reportToConfig = props.reportToConfig;
    this._triggerOnSuccess = props.triggerOnSuccess;
    this._triggerOnFailure = props.triggerOnFailure;
  }

  get type(): CallbackType {
    return this._type;
  }

  get webhookConfig(): WebhookConfig | undefined {
    return this._webhookConfig;
  }

  get reportToConfig(): ReportToConfig | undefined {
    return this._reportToConfig;
  }

  get triggerOnSuccess(): boolean {
    return this._triggerOnSuccess;
  }

  get triggerOnFailure(): boolean {
    return this._triggerOnFailure;
  }

  shouldTriggerFor(status: 'completed' | 'failed'): boolean {
    if (status === 'completed') {
      return this._triggerOnSuccess;
    }
    return this._triggerOnFailure;
  }

  static create(props: CallbackProps): Result<Callback, DomainError> {
    // Validate that config matches type
    if (props.type.isWebhook && !props.webhookConfig) {
      return err(
        new BusinessRuleError(
          'MissingWebhookConfig',
          'Webhook callback requires webhookConfig',
        ),
      );
    }

    if (props.type.isReportTo && !props.reportToConfig) {
      return err(
        new BusinessRuleError(
          'MissingReportToConfig',
          'ReportTo callback requires reportToConfig',
        ),
      );
    }

    if (props.type.isWebhook && props.reportToConfig) {
      return err(
        new BusinessRuleError(
          'InvalidConfig',
          'Webhook callback should not have reportToConfig',
        ),
      );
    }

    if (props.type.isReportTo && props.webhookConfig) {
      return err(
        new BusinessRuleError(
          'InvalidConfig',
          'ReportTo callback should not have webhookConfig',
        ),
      );
    }

    // Must trigger on at least one condition
    if (!props.triggerOnSuccess && !props.triggerOnFailure) {
      return err(
        new BusinessRuleError(
          'NoTriggerCondition',
          'Callback must trigger on at least one condition (success or failure)',
        ),
      );
    }

    return ok(new Callback(props));
  }
}

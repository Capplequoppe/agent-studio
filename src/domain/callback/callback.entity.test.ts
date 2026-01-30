import { describe, expect, it } from 'vitest';
import { IdentityId } from '../identity/value-objects/identity-id.js';
import { isOk } from '../shared/result.js';
import { Callback, type CallbackProps } from './callback.entity.js';
import { CallbackId } from './value-objects/callback-id.js';
import { CallbackType } from './value-objects/callback-type.js';
import { ReportToConfig } from './value-objects/report-to-config.js';
import { WebhookConfig } from './value-objects/webhook-config.js';

function createWebhookProps(overrides?: Partial<CallbackProps>): CallbackProps {
  const webhookConfigResult = WebhookConfig.create({
    url: 'https://example.com/webhook',
  });
  if (!isOk(webhookConfigResult)) {
    throw new Error('Failed to create webhook config');
  }

  return {
    id: CallbackId.generate(),
    type: CallbackType.webhook(),
    webhookConfig: webhookConfigResult.value,
    reportToConfig: undefined,
    triggerOnSuccess: true,
    triggerOnFailure: true,
    ...overrides,
  };
}

function createReportToProps(
  overrides?: Partial<CallbackProps>,
): CallbackProps {
  const reportToConfigResult = ReportToConfig.create({
    targetIdentityId: IdentityId.generate(),
    taskTitle: 'Review Task',
    taskPromptTemplate: 'Task {{status}}: {{result}}',
  });
  if (!isOk(reportToConfigResult)) {
    throw new Error('Failed to create report-to config');
  }

  return {
    id: CallbackId.generate(),
    type: CallbackType.reportTo(),
    webhookConfig: undefined,
    reportToConfig: reportToConfigResult.value,
    triggerOnSuccess: true,
    triggerOnFailure: true,
    ...overrides,
  };
}

describe('Callback', () => {
  describe('create webhook callback', () => {
    it('should create a valid webhook callback', () => {
      const props = createWebhookProps();
      const result = Callback.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.type.isWebhook).toBe(true);
        expect(result.value.webhookConfig).toBeDefined();
        expect(result.value.reportToConfig).toBeUndefined();
        expect(result.value.triggerOnSuccess).toBe(true);
        expect(result.value.triggerOnFailure).toBe(true);
      }
    });

    it('should fail when webhook type has no webhook config', () => {
      const props: CallbackProps = {
        id: CallbackId.generate(),
        type: CallbackType.webhook(),
        webhookConfig: undefined,
        reportToConfig: undefined,
        triggerOnSuccess: true,
        triggerOnFailure: true,
      };
      const result = Callback.create(props);

      expect(isOk(result)).toBe(false);
    });
  });

  describe('create report_to callback', () => {
    it('should create a valid report_to callback', () => {
      const props = createReportToProps();
      const result = Callback.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.type.isReportTo).toBe(true);
        expect(result.value.webhookConfig).toBeUndefined();
        expect(result.value.reportToConfig).toBeDefined();
      }
    });

    it('should fail when report_to type has no report_to config', () => {
      const props: CallbackProps = {
        id: CallbackId.generate(),
        type: CallbackType.reportTo(),
        webhookConfig: undefined,
        reportToConfig: undefined,
        triggerOnSuccess: true,
        triggerOnFailure: true,
      };
      const result = Callback.create(props);

      expect(isOk(result)).toBe(false);
    });
  });

  describe('shouldTriggerFor', () => {
    it('should trigger on success when triggerOnSuccess is true', () => {
      const props = createWebhookProps({
        triggerOnSuccess: true,
        triggerOnFailure: false,
      });
      const result = Callback.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.shouldTriggerFor('completed')).toBe(true);
        expect(result.value.shouldTriggerFor('failed')).toBe(false);
      }
    });

    it('should trigger on failure when triggerOnFailure is true', () => {
      const props = createWebhookProps({
        triggerOnSuccess: false,
        triggerOnFailure: true,
      });
      const result = Callback.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.shouldTriggerFor('completed')).toBe(false);
        expect(result.value.shouldTriggerFor('failed')).toBe(true);
      }
    });

    it('should trigger on both when both flags are true', () => {
      const props = createWebhookProps({
        triggerOnSuccess: true,
        triggerOnFailure: true,
      });
      const result = Callback.create(props);

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.shouldTriggerFor('completed')).toBe(true);
        expect(result.value.shouldTriggerFor('failed')).toBe(true);
      }
    });

    it('should fail when both trigger flags are false', () => {
      const props = createWebhookProps({
        triggerOnSuccess: false,
        triggerOnFailure: false,
      });
      const result = Callback.create(props);

      expect(isOk(result)).toBe(false);
      if (!isOk(result)) {
        expect(result.error.message).toContain('at least one condition');
      }
    });
  });

  describe('equals', () => {
    it('should return true for callbacks with same ID', () => {
      const id = CallbackId.generate();
      const props1 = createWebhookProps({ id });
      const props2 = createWebhookProps({ id });

      const result1 = Callback.create(props1);
      const result2 = Callback.create(props2);

      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true);
      }
    });

    it('should return false for callbacks with different IDs', () => {
      const props1 = createWebhookProps();
      const props2 = createWebhookProps();

      const result1 = Callback.create(props1);
      const result2 = Callback.create(props2);

      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false);
      }
    });
  });
});

import { describe, expect, it } from 'vitest';
import { IdentityId } from '../identity/value-objects/identity-id.js';
import { isOk } from '../shared/result.js';
import {
  createCallback,
  createReportToCallback,
  createWebhookCallback,
} from './callback.factory.js';

describe('Callback Factory', () => {
  describe('createWebhookCallback', () => {
    it('should create webhook callback with minimal input', () => {
      const result = createWebhookCallback({
        url: 'https://example.com/webhook',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.type.isWebhook).toBe(true);
        expect(result.value.webhookConfig?.url).toBe(
          'https://example.com/webhook',
        );
        expect(result.value.triggerOnSuccess).toBe(true);
        expect(result.value.triggerOnFailure).toBe(true);
      }
    });

    it('should create webhook callback with all options', () => {
      const result = createWebhookCallback({
        url: 'https://example.com/webhook',
        method: 'PUT',
        headers: { Authorization: 'Bearer token' },
        retryCount: 5,
        timeoutMs: 60000,
        includeResult: false,
        triggerOnSuccess: true,
        triggerOnFailure: false,
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.webhookConfig?.method).toBe('PUT');
        expect(result.value.webhookConfig?.headers).toEqual({
          Authorization: 'Bearer token',
        });
        expect(result.value.webhookConfig?.retryCount).toBe(5);
        expect(result.value.webhookConfig?.timeoutMs).toBe(60000);
        expect(result.value.webhookConfig?.includeResult).toBe(false);
        expect(result.value.triggerOnSuccess).toBe(true);
        expect(result.value.triggerOnFailure).toBe(false);
      }
    });

    it('should create with custom ID', () => {
      const customId = '550e8400-e29b-41d4-a716-446655440000';
      const result = createWebhookCallback({
        id: customId,
        url: 'https://example.com/webhook',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.id.value).toBe(customId);
      }
    });

    it('should fail for invalid URL', () => {
      const result = createWebhookCallback({
        url: 'not-a-url',
      });

      expect(isOk(result)).toBe(false);
    });
  });

  describe('createReportToCallback', () => {
    it('should create report_to callback with minimal input', () => {
      const targetIdentityId = IdentityId.generate();
      const result = createReportToCallback({
        targetIdentityId,
        taskTitle: 'Review Task',
        taskPromptTemplate: 'Please review: {{result}}',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.type.isReportTo).toBe(true);
        expect(
          result.value.reportToConfig?.targetIdentityId.equals(
            targetIdentityId,
          ),
        ).toBe(true);
        expect(result.value.reportToConfig?.taskTitle).toBe('Review Task');
        expect(result.value.triggerOnSuccess).toBe(true);
        expect(result.value.triggerOnFailure).toBe(true);
      }
    });

    it('should create report_to callback with priority', () => {
      const result = createReportToCallback({
        targetIdentityId: IdentityId.generate(),
        taskTitle: 'High Priority Review',
        taskPromptTemplate: 'Template',
        priority: 10,
        triggerOnSuccess: true,
        triggerOnFailure: false,
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.reportToConfig?.priority).toBe(10);
        expect(result.value.triggerOnSuccess).toBe(true);
        expect(result.value.triggerOnFailure).toBe(false);
      }
    });

    it('should fail for empty task title', () => {
      const result = createReportToCallback({
        targetIdentityId: IdentityId.generate(),
        taskTitle: '',
        taskPromptTemplate: 'Template',
      });

      expect(isOk(result)).toBe(false);
    });
  });

  describe('createCallback', () => {
    it('should create webhook callback from generic input', () => {
      const result = createCallback({
        type: 'webhook',
        webhookConfig: {
          url: 'https://example.com/webhook',
        },
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.type.isWebhook).toBe(true);
      }
    });

    it('should create report_to callback from generic input', () => {
      const result = createCallback({
        type: 'report_to',
        reportToConfig: {
          targetIdentityId: IdentityId.generate(),
          taskTitle: 'Review',
          taskPromptTemplate: 'Template',
        },
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.type.isReportTo).toBe(true);
      }
    });

    it('should fail for invalid callback type', () => {
      const result = createCallback({
        type: 'invalid' as 'webhook' | 'report_to',
      });

      expect(isOk(result)).toBe(false);
    });

    it('should create with custom trigger settings', () => {
      const result = createCallback({
        type: 'webhook',
        webhookConfig: {
          url: 'https://example.com/webhook',
        },
        triggerOnSuccess: false,
        triggerOnFailure: true,
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.triggerOnSuccess).toBe(false);
        expect(result.value.triggerOnFailure).toBe(true);
      }
    });
  });
});

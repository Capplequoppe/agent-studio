import { describe, expect, it } from 'vitest';
import { isOk } from '../../shared/result.js';
import { WebhookConfig } from './webhook-config.js';

describe('WebhookConfig', () => {
  describe('create', () => {
    it('should create with minimal config', () => {
      const result = WebhookConfig.create({
        url: 'https://example.com/webhook',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.url).toBe('https://example.com/webhook');
        expect(result.value.method).toBe('POST');
        expect(result.value.headers).toEqual({});
        expect(result.value.retryCount).toBe(3);
        expect(result.value.timeoutMs).toBe(30000);
        expect(result.value.includeResult).toBe(true);
      }
    });

    it('should create with all options', () => {
      const result = WebhookConfig.create({
        url: 'https://example.com/webhook',
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        },
        retryCount: 5,
        timeoutMs: 60000,
        includeResult: false,
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.method).toBe('PUT');
        expect(result.value.headers).toEqual({
          'Content-Type': 'application/json',
          Authorization: 'Bearer token',
        });
        expect(result.value.retryCount).toBe(5);
        expect(result.value.timeoutMs).toBe(60000);
        expect(result.value.includeResult).toBe(false);
      }
    });

    it('should fail for invalid URL', () => {
      const result = WebhookConfig.create({ url: 'not-a-url' });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for empty URL', () => {
      const result = WebhookConfig.create({ url: '' });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for negative retry count', () => {
      const result = WebhookConfig.create({
        url: 'https://example.com/webhook',
        retryCount: -1,
      });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for retry count over 10', () => {
      const result = WebhookConfig.create({
        url: 'https://example.com/webhook',
        retryCount: 11,
      });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for negative timeout', () => {
      const result = WebhookConfig.create({
        url: 'https://example.com/webhook',
        timeoutMs: -1,
      });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for invalid HTTP method', () => {
      const result = WebhookConfig.create({
        url: 'https://example.com/webhook',
        method: 'INVALID',
      });

      expect(isOk(result)).toBe(false);
    });

    it('should accept valid HTTP methods', () => {
      const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

      for (const method of methods) {
        const result = WebhookConfig.create({
          url: 'https://example.com/webhook',
          method,
        });

        expect(isOk(result)).toBe(true);
        if (isOk(result)) {
          expect(result.value.method).toBe(method);
        }
      }
    });
  });

  describe('equals', () => {
    it('should return true for same config', () => {
      const result1 = WebhookConfig.create({
        url: 'https://example.com/webhook',
      });
      const result2 = WebhookConfig.create({
        url: 'https://example.com/webhook',
      });

      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true);
      }
    });

    it('should return false for different URLs', () => {
      const result1 = WebhookConfig.create({
        url: 'https://example.com/webhook1',
      });
      const result2 = WebhookConfig.create({
        url: 'https://example.com/webhook2',
      });

      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false);
      }
    });
  });
});

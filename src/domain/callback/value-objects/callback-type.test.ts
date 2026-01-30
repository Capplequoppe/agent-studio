import { describe, expect, it } from 'vitest';
import { isOk } from '../../shared/result.js';
import { CallbackType } from './callback-type.js';

describe('CallbackType', () => {
  describe('webhook', () => {
    it('should create a webhook type', () => {
      const type = CallbackType.webhook();

      expect(type.value).toBe('webhook');
      expect(type.isWebhook).toBe(true);
      expect(type.isReportTo).toBe(false);
    });
  });

  describe('reportTo', () => {
    it('should create a report_to type', () => {
      const type = CallbackType.reportTo();

      expect(type.value).toBe('report_to');
      expect(type.isWebhook).toBe(false);
      expect(type.isReportTo).toBe(true);
    });
  });

  describe('create', () => {
    it('should create webhook type from string', () => {
      const result = CallbackType.create('webhook');

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isWebhook).toBe(true);
      }
    });

    it('should create report_to type from string', () => {
      const result = CallbackType.create('report_to');

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.isReportTo).toBe(true);
      }
    });

    it('should fail for invalid type', () => {
      const result = CallbackType.create('invalid');

      expect(isOk(result)).toBe(false);
    });
  });

  describe('equals', () => {
    it('should return true for same type', () => {
      const type1 = CallbackType.webhook();
      const type2 = CallbackType.webhook();

      expect(type1.equals(type2)).toBe(true);
    });

    it('should return false for different types', () => {
      const type1 = CallbackType.webhook();
      const type2 = CallbackType.reportTo();

      expect(type1.equals(type2)).toBe(false);
    });
  });
});

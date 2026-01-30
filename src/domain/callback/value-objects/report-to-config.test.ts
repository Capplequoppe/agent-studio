import { describe, expect, it } from 'vitest';
import { IdentityId } from '../../identity/value-objects/identity-id.js';
import { isOk } from '../../shared/result.js';
import { ReportToConfig } from './report-to-config.js';

describe('ReportToConfig', () => {
  const targetIdentityId = IdentityId.generate();

  describe('create', () => {
    it('should create with minimal config', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Review task',
        taskPromptTemplate: 'Task {{status}}: {{result}}',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.targetIdentityId.equals(targetIdentityId)).toBe(
          true,
        );
        expect(result.value.taskTitle).toBe('Review task');
        expect(result.value.taskPromptTemplate).toBe(
          'Task {{status}}: {{result}}',
        );
        expect(result.value.priority).toBe(5);
      }
    });

    it('should create with custom priority', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Review task',
        taskPromptTemplate: 'Template',
        priority: 10,
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        expect(result.value.priority).toBe(10);
      }
    });

    it('should fail for empty task title', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: '',
        taskPromptTemplate: 'Template',
      });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for empty template', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Title',
        taskPromptTemplate: '',
      });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for invalid priority (< 1)', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Title',
        taskPromptTemplate: 'Template',
        priority: 0,
      });

      expect(isOk(result)).toBe(false);
    });

    it('should fail for invalid priority (> 10)', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Title',
        taskPromptTemplate: 'Template',
        priority: 11,
      });

      expect(isOk(result)).toBe(false);
    });
  });

  describe('renderPrompt', () => {
    it('should render template with all variables', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Review',
        taskPromptTemplate:
          'Task "{{sourceTaskTitle}}" ({{sourceTaskId}}) {{status}}. Identity: {{sourceIdentityName}}. Result: {{result}}. Error: {{error}}.',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const rendered = result.value.renderPrompt({
          status: 'completed',
          sourceTaskId: 'task-123',
          sourceTaskTitle: 'Original Task',
          sourceIdentityName: 'Worker',
          result: 'Success!',
          error: 'None',
        });

        expect(rendered).toBe(
          'Task "Original Task" (task-123) completed. Identity: Worker. Result: Success!. Error: None.',
        );
      }
    });

    it('should handle missing optional variables', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Review',
        taskPromptTemplate:
          'Status: {{status}}, Result: {{result}}, Error: {{error}}',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const rendered = result.value.renderPrompt({
          status: 'completed',
          sourceTaskId: 'task-123',
          sourceTaskTitle: 'Task',
          sourceIdentityName: 'Worker',
        });

        expect(rendered).toBe('Status: completed, Result: , Error: ');
      }
    });

    it('should preserve non-template text', () => {
      const result = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Review',
        taskPromptTemplate: 'Plain text without variables',
      });

      expect(isOk(result)).toBe(true);
      if (isOk(result)) {
        const rendered = result.value.renderPrompt({
          status: 'completed',
          sourceTaskId: 'task-123',
          sourceTaskTitle: 'Task',
          sourceIdentityName: 'Worker',
        });

        expect(rendered).toBe('Plain text without variables');
      }
    });
  });

  describe('equals', () => {
    it('should return true for same config', () => {
      const result1 = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Title',
        taskPromptTemplate: 'Template',
        priority: 5,
      });
      const result2 = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Title',
        taskPromptTemplate: 'Template',
        priority: 5,
      });

      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(true);
      }
    });

    it('should return false for different target identity', () => {
      const result1 = ReportToConfig.create({
        targetIdentityId,
        taskTitle: 'Title',
        taskPromptTemplate: 'Template',
      });
      const result2 = ReportToConfig.create({
        targetIdentityId: IdentityId.generate(),
        taskTitle: 'Title',
        taskPromptTemplate: 'Template',
      });

      expect(isOk(result1) && isOk(result2)).toBe(true);
      if (isOk(result1) && isOk(result2)) {
        expect(result1.value.equals(result2.value)).toBe(false);
      }
    });
  });
});

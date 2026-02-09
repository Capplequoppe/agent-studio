import { beforeEach, describe, expect, it } from 'vitest';
import type { MarkdownTemplate } from '../../../application/planning/markdown-template.js';
import { ExecutionPlanTemplateAdapter } from './execution-plan-template.adapter.js';
import { GenericTemplateAdapter } from './generic-template.adapter.js';
import { TemplateRegistry } from './template-registry.js';

describe('TemplateRegistry', () => {
  let registry: TemplateRegistry;

  beforeEach(() => {
    registry = new TemplateRegistry();
  });

  describe('constructor', () => {
    it('registers built-in templates (generic and execution-plan)', () => {
      const registeredTemplates = registry.getRegisteredTemplates();

      expect(registeredTemplates).toContain('generic');
      expect(registeredTemplates).toContain('execution-plan');
      expect(registeredTemplates).toHaveLength(2);
    });

    it('sets execution-plan as default template', () => {
      const defaultType = registry.getDefaultTemplateType();

      expect(defaultType).toBe('execution-plan');
    });

    it('returns execution-plan template instance when using default', () => {
      const template = registry.getTemplate();

      expect(template).toBeInstanceOf(ExecutionPlanTemplateAdapter);
      expect(template.templateType).toBe('execution-plan');
    });
  });

  describe('getTemplate', () => {
    it('returns correct template by type', () => {
      const genericTemplate = registry.getTemplate('generic');
      const executionPlanTemplate = registry.getTemplate('execution-plan');

      expect(genericTemplate).toBeInstanceOf(GenericTemplateAdapter);
      expect(genericTemplate.templateType).toBe('generic');

      expect(executionPlanTemplate).toBeInstanceOf(
        ExecutionPlanTemplateAdapter,
      );
      expect(executionPlanTemplate.templateType).toBe('execution-plan');
    });

    it('returns default template when type not specified', () => {
      const template = registry.getTemplate();

      expect(template.templateType).toBe('execution-plan');
    });

    it('returns default template when undefined is passed', () => {
      const template = registry.getTemplate(undefined);

      expect(template.templateType).toBe('execution-plan');
    });

    it('throws error for unknown template', () => {
      expect(() => registry.getTemplate('unknown')).toThrow(
        "Template 'unknown' not found. Available templates: generic, execution-plan",
      );
    });
  });

  describe('register', () => {
    it('adds new template to registry', () => {
      // Create a mock template
      const mockTemplate: MarkdownTemplate = {
        templateType: 'custom',
        parseWorkItem: () => null,
        generateWorkItem: () => '',
      };

      registry.register(mockTemplate);

      const registeredTemplates = registry.getRegisteredTemplates();
      expect(registeredTemplates).toContain('custom');
      expect(registeredTemplates).toHaveLength(3);

      const retrievedTemplate = registry.getTemplate('custom');
      expect(retrievedTemplate).toBe(mockTemplate);
      expect(retrievedTemplate.templateType).toBe('custom');
    });

    it('overwrites existing template with same type', () => {
      const mockTemplate: MarkdownTemplate = {
        templateType: 'generic',
        parseWorkItem: () => null,
        generateWorkItem: () => 'custom-output',
      };

      registry.register(mockTemplate);

      const registeredTemplates = registry.getRegisteredTemplates();
      expect(registeredTemplates).toHaveLength(2); // Still 2 templates

      const retrievedTemplate = registry.getTemplate('generic');
      expect(retrievedTemplate).toBe(mockTemplate);
      expect(retrievedTemplate.generateWorkItem({} as any, '1.1')).toBe(
        'custom-output',
      );
    });
  });

  describe('setDefaultTemplate', () => {
    it('changes default template type', () => {
      registry.setDefaultTemplate('generic');

      expect(registry.getDefaultTemplateType()).toBe('generic');

      const template = registry.getTemplate();
      expect(template.templateType).toBe('generic');
    });

    it('throws error for unregistered template', () => {
      expect(() => registry.setDefaultTemplate('nonexistent')).toThrow(
        "Cannot set default to unregistered template 'nonexistent'. Available templates: generic, execution-plan",
      );
    });

    it('does not change default if error is thrown', () => {
      const originalDefault = registry.getDefaultTemplateType();

      expect(() => registry.setDefaultTemplate('nonexistent')).toThrow();

      expect(registry.getDefaultTemplateType()).toBe(originalDefault);
    });
  });

  describe('getDefaultTemplateType', () => {
    it('returns current default template type', () => {
      expect(registry.getDefaultTemplateType()).toBe('execution-plan');

      registry.setDefaultTemplate('generic');
      expect(registry.getDefaultTemplateType()).toBe('generic');
    });
  });

  describe('getRegisteredTemplates', () => {
    it('returns all registered template types', () => {
      const templates = registry.getRegisteredTemplates();

      expect(templates).toEqual(
        expect.arrayContaining(['generic', 'execution-plan']),
      );
      expect(templates).toHaveLength(2);
    });

    it('includes newly registered templates', () => {
      const mockTemplate: MarkdownTemplate = {
        templateType: 'custom-1',
        parseWorkItem: () => null,
        generateWorkItem: () => '',
      };

      registry.register(mockTemplate);

      const templates = registry.getRegisteredTemplates();
      expect(templates).toContain('custom-1');
      expect(templates).toHaveLength(3);
    });
  });

  describe('integration', () => {
    it('allows switching between templates at runtime', () => {
      // Start with default (execution-plan)
      let template = registry.getTemplate();
      expect(template.templateType).toBe('execution-plan');

      // Switch to generic
      registry.setDefaultTemplate('generic');
      template = registry.getTemplate();
      expect(template.templateType).toBe('generic');

      // Can still get execution-plan explicitly
      template = registry.getTemplate('execution-plan');
      expect(template.templateType).toBe('execution-plan');

      // Default is still generic
      template = registry.getTemplate();
      expect(template.templateType).toBe('generic');
    });
  });
});

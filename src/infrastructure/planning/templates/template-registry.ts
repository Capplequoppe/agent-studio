import { Injectable } from '@nestjs/common';
import type { MarkdownTemplate } from '../../../application/planning/markdown-template.js';
import { ExecutionPlanTemplateAdapter } from './execution-plan-template.adapter.js';
import { GenericTemplateAdapter } from './generic-template.adapter.js';

/**
 * Registry for managing markdown template adapters
 * Implements Registry pattern for runtime template selection
 */
@Injectable()
export class TemplateRegistry {
  private readonly templates = new Map<string, MarkdownTemplate>();
  private defaultTemplateType: string;

  constructor() {
    // Register built-in templates
    this.register(new GenericTemplateAdapter());
    this.register(new ExecutionPlanTemplateAdapter());

    // Default to execution-plan for backward compatibility
    this.defaultTemplateType = 'execution-plan';
  }

  /**
   * Register a template adapter
   * @param template The template adapter to register
   */
  register(template: MarkdownTemplate): void {
    this.templates.set(template.templateType, template);
  }

  /**
   * Get a template adapter by type
   * @param templateType The template type (optional, uses default if not specified)
   * @returns The template adapter
   * @throws Error if template not found
   */
  getTemplate(templateType?: string): MarkdownTemplate {
    const type = templateType ?? this.defaultTemplateType;
    const template = this.templates.get(type);

    if (!template) {
      throw new Error(
        `Template '${type}' not found. Available templates: ${Array.from(this.templates.keys()).join(', ')}`,
      );
    }

    return template;
  }

  /**
   * Set the default template type
   * @param templateType The template type to use as default
   * @throws Error if template not registered
   */
  setDefaultTemplate(templateType: string): void {
    if (!this.templates.has(templateType)) {
      throw new Error(
        `Cannot set default to unregistered template '${templateType}'. Available templates: ${Array.from(this.templates.keys()).join(', ')}`,
      );
    }
    this.defaultTemplateType = templateType;
  }

  /**
   * Get the default template type
   */
  getDefaultTemplateType(): string {
    return this.defaultTemplateType;
  }

  /**
   * Get all registered template types
   */
  getRegisteredTemplates(): string[] {
    return Array.from(this.templates.keys());
  }
}

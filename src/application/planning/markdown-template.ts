import type { WorkItem } from '../../domain/planning/work-item.entity.js';

/**
 * Parsed work item data extracted from markdown.
 * This interface represents the raw data parsed from markdown format,
 * before domain validation and construction.
 */
export interface ParsedWorkItem {
  readonly taskNumber: string;
  readonly title: string;
  readonly description: string;
  readonly acceptanceCriteria: readonly string[];
  readonly status: string;
  readonly body?: string;
  readonly metadata?: {
    readonly templateType: string;
    readonly data: Readonly<Record<string, unknown>>;
  };
}

/**
 * Port interface for markdown template adapters.
 * Implementations provide template-specific parsing and generation logic
 * for converting between WorkItem domain entities and markdown format.
 *
 * Implements Open/Closed Principle - new templates can be added without modifying existing code.
 */
export interface MarkdownTemplate {
  /**
   * Template identifier (e.g., 'execution-plan', 'user-story', 'bug-report')
   */
  readonly templateType: string;

  /**
   * Parse markdown content into a structured ParsedWorkItem.
   * @param content - Raw markdown content from a task file
   * @returns Parsed work item data, or null if parsing fails
   */
  parseWorkItem(content: string): ParsedWorkItem | null;

  /**
   * Generate markdown content from a WorkItem entity.
   * @param workItem - Domain work item entity
   * @param taskNumber - Task number string (e.g., "1.1", "2.3")
   * @returns Generated markdown string
   */
  generateWorkItem(workItem: WorkItem, taskNumber: string): string;
}

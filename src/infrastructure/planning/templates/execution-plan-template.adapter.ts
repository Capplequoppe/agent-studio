import type {
  MarkdownTemplate,
  ParsedWorkItem,
} from '../../../application/planning/markdown-template.js';
import type { WorkItem } from '../../../domain/planning/work-item.entity.js';

/**
 * Execution Plan markdown template adapter
 * Supports rich format with files, test cases, notes sections
 */
export class ExecutionPlanTemplateAdapter implements MarkdownTemplate {
  readonly templateType = 'execution-plan';

  parseWorkItem(content: string): ParsedWorkItem | null {
    const rawTitle = this.extractTitle(content);

    // Check if this is execution-plan format (must have "Task N.M:" in heading)
    const taskMatch = /^Task\s+([\d.]+):\s*(.+)$/i.exec(rawTitle);
    if (!taskMatch) {
      // Not execution-plan format, return null so other templates can try
      return null;
    }

    const taskNumber = taskMatch[1] ?? '';
    const fallbackTitle = (taskMatch[2] ?? '').trim();

    // Try to get title from dedicated section, fall back to heading
    const titleSection = this.extractSection(content, 'Title');
    const title = titleSection || fallbackTitle;

    const description = this.extractSection(content, 'Description');

    // Parse acceptance criteria
    const acSection = this.extractSection(content, 'Acceptance Criteria');
    const acceptanceCriteria = this.parseAcceptanceCriteria(acSection);

    // Determine status from acceptance criteria checkboxes
    const status = this.deriveStatusFromCriteria(acSection);

    // Extract new optional sections
    const files = this.extractFilesSection(content);
    const testCases = this.extractSection(content, 'Test Cases');
    const architectureNotes = this.extractSection(
      content,
      'Architecture Notes',
    );
    const additionalNotes = this.extractSection(content, 'Additional Notes');

    // Build metadata object for execution-plan template
    const metadataData: Record<string, unknown> = {};
    if (files !== undefined) metadataData.files = files;
    if (testCases) metadataData.testCases = testCases;
    if (architectureNotes) metadataData.architectureNotes = architectureNotes;
    if (additionalNotes) metadataData.additionalNotes = additionalNotes;

    // Build result object conditionally to satisfy exactOptionalPropertyTypes
    const baseResult: ParsedWorkItem = {
      taskNumber,
      title,
      description,
      acceptanceCriteria,
      status,
    };

    // Add body if present
    const withBody = description
      ? { ...baseResult, body: description }
      : baseResult;

    // Add metadata if present
    if (Object.keys(metadataData).length > 0) {
      return {
        ...withBody,
        metadata: {
          templateType: this.templateType,
          data: metadataData,
        },
      };
    }

    return withBody;
  }

  generateWorkItem(workItem: WorkItem, taskNumber: string): string {
    const lines: string[] = [
      `# Task ${taskNumber}: ${workItem.title.value}`,
      '',
      '## Title',
      '',
      workItem.title.value,
      '',
      '## Description',
      '',
    ];

    // Write body content if present (body is the primary content field)
    if (workItem.body.content) {
      lines.push(workItem.body.content, '');
    }

    lines.push('## Acceptance Criteria', '');

    if (workItem.acceptanceCriteria.length > 0) {
      const isCompleted = workItem.status.isCompleted;
      for (const criterion of workItem.acceptanceCriteria) {
        const checkbox = isCompleted ? '[x]' : '[ ]';
        lines.push(`- ${checkbox} ${criterion}`);
      }
    }

    lines.push('');

    // Extract execution-plan metadata
    const metadata = workItem.getExecutionPlanMetadata();

    // Add Files section if present
    if (metadata?.files && metadata.files.length > 0) {
      lines.push('## Files', '');
      for (const file of metadata.files) {
        lines.push(`- \`${file}\``);
      }
      lines.push('');
    }

    // Add Test Cases section if present
    if (metadata?.testCases) {
      lines.push('## Test Cases', '', metadata.testCases, '');
    }

    // Add Additional Notes section if present
    if (metadata?.additionalNotes) {
      lines.push('## Additional Notes', '', metadata.additionalNotes, '');
    }

    // Add Architecture Notes section if present
    if (metadata?.architectureNotes) {
      lines.push('## Architecture Notes', '', metadata.architectureNotes, '');
    }

    return lines.join('\n');
  }

  // ── Helper methods ───────────────────────────────────────────────────

  private extractTitle(content: string): string {
    const match = /^#\s+(.+)$/m.exec(content);
    const captured = match?.[1];
    return captured ? captured.trim() : '';
  }

  private extractSection(content: string, heading: string): string {
    const headingPattern = new RegExp(
      `^##\\s+${this.escapeRegExp(heading)}\\s*$`,
      'm',
    );
    const match = headingPattern.exec(content);
    if (!match) return '';

    const startIndex = match.index + match[0].length;
    const nextHeadingMatch = /^## /m.exec(content.slice(startIndex));
    const endIndex = nextHeadingMatch
      ? startIndex + nextHeadingMatch.index
      : content.length;

    return content.slice(startIndex, endIndex).trim();
  }

  private escapeRegExp(str: string): string {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  private parseAcceptanceCriteria(section: string): string[] {
    if (!section) return [];

    const criteria: string[] = [];
    const lines = section.split('\n');

    for (const line of lines) {
      const match = /^\s*-\s+\[[ xX]\]\s+(.+)$/.exec(line);
      const captured = match?.[1];
      if (captured) {
        criteria.push(captured.trim());
      }
    }

    return criteria;
  }

  private extractFilesSection(content: string): string[] | undefined {
    const section = this.extractSection(content, 'Files');
    if (!section) return undefined;

    const files: string[] = [];
    const lines = section.split('\n');

    for (const line of lines) {
      const match = /^\s*-\s+`?([^`]+)`?\s*$/.exec(line);
      const captured = match?.[1];
      if (captured) {
        files.push(captured.trim());
      }
    }

    return files.length > 0 ? files : undefined;
  }

  private deriveStatusFromCriteria(acSection: string): string {
    if (!acSection) return 'Not Started';

    const checked = (acSection.match(/- \[[xX]\]/g) ?? []).length;
    const unchecked = (acSection.match(/- \[ \]/g) ?? []).length;
    const total = checked + unchecked;

    if (total === 0) return 'Not Started';
    if (checked === total) return 'Done';
    if (checked > 0) return 'In Progress';
    return 'Not Started';
  }
}

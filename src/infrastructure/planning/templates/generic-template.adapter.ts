import type {
  MarkdownTemplate,
  ParsedWorkItem,
} from '../../../application/planning/markdown-template.js';
import type { WorkItem } from '../../../domain/planning/work-item.entity.js';

/**
 * Generic markdown template adapter
 * Supports basic title + description + acceptance criteria format
 */
export class GenericTemplateAdapter implements MarkdownTemplate {
  readonly templateType = 'generic';

  parseWorkItem(content: string): ParsedWorkItem | null {
    const lines = content.split('\n');
    let taskNumber = '';
    let title = '';
    let description = '';
    const acceptanceCriteria: string[] = [];
    let status = 'todo';

    let inDescription = false;
    let inAcceptanceCriteria = false;

    for (const line of lines) {
      // Parse task number from first heading (e.g., "# 01 - Title" or "# 1.1 - Title")
      if (line.startsWith('# ') && !taskNumber) {
        const match = line.match(/^#\s+([\d.]+)\s+-\s+(.+)$/);
        if (match) {
          taskNumber = match[1] ?? '';
          title = (match[2] ?? '').trim();
        }
        continue;
      }

      // Parse status (optional)
      if (line.startsWith('**Status:**')) {
        const statusMatch = line.match(/\*\*Status:\*\*\s+(.+)/);
        if (statusMatch) {
          status = (statusMatch[1] ?? '').toLowerCase();
        }
        continue;
      }

      // Parse description section
      if (line.startsWith('## Description')) {
        inDescription = true;
        inAcceptanceCriteria = false;
        continue;
      }

      // Parse acceptance criteria section
      if (line.startsWith('## Acceptance Criteria')) {
        inDescription = false;
        inAcceptanceCriteria = true;
        continue;
      }

      // Collect description content
      if (inDescription && line.trim()) {
        description += `${line}\n`;
      }

      // Collect acceptance criteria
      if (inAcceptanceCriteria && line.trim().startsWith('- ')) {
        acceptanceCriteria.push(line.trim().substring(2));
      }
    }

    return {
      taskNumber,
      title,
      description: description.trim(),
      body: description.trim(),
      acceptanceCriteria,
      status,
      metadata: {
        templateType: this.templateType,
        data: {},
      },
    };
  }

  generateWorkItem(workItem: WorkItem, taskNumber: string): string {
    const lines: string[] = [];

    // Title
    lines.push(`# ${taskNumber} - ${workItem.title.value}`);
    lines.push('');

    // Status
    lines.push(`**Status:** ${workItem.status.value}`);
    lines.push('');

    // Description
    lines.push('## Description');
    lines.push('');
    lines.push(workItem.body.content);
    lines.push('');

    // Acceptance Criteria
    if (workItem.acceptanceCriteria.length > 0) {
      lines.push('## Acceptance Criteria');
      lines.push('');
      for (const criteria of workItem.acceptanceCriteria) {
        lines.push(`- ${criteria}`);
      }
      lines.push('');
    }

    return lines.join('\n');
  }
}

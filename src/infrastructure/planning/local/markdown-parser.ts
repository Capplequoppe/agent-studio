import type { Epic } from '../../../domain/planning/epic.entity.js';
import type { Plan } from '../../../domain/planning/plan.aggregate.js';
import type { EpicStatusType } from '../../../domain/planning/value-objects/epic-status.js';
import type { WorkItemStatusType } from '../../../domain/planning/value-objects/work-item-status.js';
import type { WorkItem } from '../../../domain/planning/work-item.entity.js';

// ── Parsed data types ────────────────────────────────────────────────

export interface ParsedRootReadme {
  title: string;
  description: string;
  status: string;
  phases: ParsedPhaseTableRow[];
}

export interface ParsedPhaseTableRow {
  phase: number;
  name: string;
  taskCount: number;
  description: string;
  status: string;
}

export interface ParsedPhaseReadme {
  phaseNumber: number;
  title: string;
  description: string;
  status: string;
  tasks: ParsedTaskTableRow[];
}

export interface ParsedTaskTableRow {
  taskNumber: string;
  file: string;
  description: string;
  status: string;
}

// ParsedTaskFile removed - use MarkdownTemplate's ParsedWorkItem instead

// ── Status mapping ───────────────────────────────────────────────────

const EPIC_STATUS_TO_MARKDOWN: Record<EpicStatusType, string> = {
  draft: 'Not Started',
  active: 'In Progress',
  completed: 'Done',
  cancelled: 'Cancelled',
};

const MARKDOWN_TO_EPIC_STATUS: Record<string, EpicStatusType> = {
  'not started': 'draft',
  'in progress': 'active',
  done: 'completed',
  cancelled: 'cancelled',
};

const WORK_ITEM_STATUS_TO_MARKDOWN: Record<WorkItemStatusType, string> = {
  draft: 'Not Started',
  ready: 'Ready',
  in_progress: 'In Progress',
  completed: 'Done',
  failed: 'Failed',
  blocked: 'Blocked',
  cancelled: 'Cancelled',
};

const MARKDOWN_TO_WORK_ITEM_STATUS: Record<string, WorkItemStatusType> = {
  'not started': 'draft',
  ready: 'ready',
  'in progress': 'in_progress',
  done: 'completed',
  failed: 'failed',
  blocked: 'blocked',
  cancelled: 'cancelled',
};

// ── Slugification ────────────────────────────────────────────────────

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export function padNumber(n: number, width = 2): string {
  return n.toString().padStart(width, '0');
}

// ── Status conversion helpers ────────────────────────────────────────

export function epicStatusToMarkdown(status: EpicStatusType): string {
  return EPIC_STATUS_TO_MARKDOWN[status];
}

export function markdownToEpicStatus(markdown: string): EpicStatusType {
  const normalized = markdown.trim().toLowerCase();
  return MARKDOWN_TO_EPIC_STATUS[normalized] ?? 'draft';
}

export function workItemStatusToMarkdown(status: WorkItemStatusType): string {
  return WORK_ITEM_STATUS_TO_MARKDOWN[status];
}

export function markdownToWorkItemStatus(markdown: string): WorkItemStatusType {
  const normalized = markdown.trim().toLowerCase();
  return MARKDOWN_TO_WORK_ITEM_STATUS[normalized] ?? 'draft';
}

// ── Section extraction helpers ───────────────────────────────────────

function extractSection(content: string, heading: string): string {
  const headingPattern = new RegExp(
    `^##\\s+${escapeRegExp(heading)}\\s*$`,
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

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function extractTitle(content: string): string {
  const match = /^#\s+(.+)$/m.exec(content);
  const captured = match?.[1];
  return captured ? captured.trim() : '';
}

function parseTableRows(tableContent: string): string[][] {
  const lines = tableContent.split('\n').filter((line) => line.trim());
  const rows: string[][] = [];

  for (const line of lines) {
    const trimmed = line.trim();
    // Skip non-table lines
    if (!trimmed.startsWith('|')) continue;
    // Skip separator rows (|---|---|...)
    if (/^\|[\s-|]+\|$/.test(trimmed)) continue;
    // Skip header detection: the first row with content is the header
    const cells = trimmed
      .split('|')
      .filter((_, i, arr) => i > 0 && i < arr.length - 1)
      .map((cell) => cell.trim());
    rows.push(cells);
  }

  // Remove the header row (first content row)
  if (rows.length > 0) {
    const firstRow = rows[0];
    if (firstRow) {
      // Check if this is a header row by looking for typical header words
      const headerIndicators = [
        'phase',
        'task',
        'file',
        'name',
        'description',
        'status',
      ];
      const isHeader = firstRow.some((cell) =>
        headerIndicators.includes(cell.toLowerCase()),
      );
      if (isHeader) {
        rows.shift();
      }
    }
  }

  return rows;
}

// ── Parsing functions ────────────────────────────────────────────────

export function parseRootReadme(content: string): ParsedRootReadme {
  const rawTitle = extractTitle(content);
  // Strip " - Execution Plan" suffix
  const title = rawTitle.replace(/\s*-\s*Execution Plan\s*$/i, '').trim();

  const statusSection = extractSection(content, 'Status');
  const status = statusSection || 'Not Started';

  // If Status is inline in the heading like "## Status: Done"
  const inlineStatusMatch = /^##\s+Status:\s*(.+)$/m.exec(content);
  const inlineStatus = inlineStatusMatch?.[1];
  const resolvedStatus = inlineStatus ? inlineStatus.trim() : status;

  const description = extractSection(content, 'Overview');

  const phasesSection = extractSection(content, 'Phases');
  const tableRows = parseTableRows(phasesSection);

  const phases: ParsedPhaseTableRow[] = [];
  for (const row of tableRows) {
    const phaseNum = Number.parseInt(row[0] ?? '0', 10);
    const name = row[1] ?? '';
    const taskCount = Number.parseInt(row[2] ?? '0', 10);
    const desc = row[3] ?? '';
    const rowStatus = row[4] ?? 'Not Started';

    if (!Number.isNaN(phaseNum) && phaseNum > 0) {
      phases.push({
        phase: phaseNum,
        name,
        taskCount,
        description: desc,
        status: rowStatus,
      });
    }
  }

  return {
    title,
    description,
    status: resolvedStatus,
    phases,
  };
}

export function parsePhaseReadme(content: string): ParsedPhaseReadme {
  const rawTitle = extractTitle(content);
  // Extract phase number and title from "Phase N: Title"
  const phaseMatch = /^Phase\s+(\d+):\s*(.+)$/i.exec(rawTitle);
  const phaseNumber = phaseMatch
    ? Number.parseInt(phaseMatch[1] ?? '0', 10)
    : 0;
  const title = phaseMatch ? (phaseMatch[2] ?? '').trim() : rawTitle;

  const inlineStatusMatch = /^##\s+Status:\s*(.+)$/m.exec(content);
  const phaseInlineStatus = inlineStatusMatch?.[1];
  const statusSection = extractSection(content, 'Status');
  const status = phaseInlineStatus
    ? phaseInlineStatus.trim()
    : statusSection || 'Not Started';

  const description = extractSection(content, 'Overview');

  const tasksSection = extractSection(content, 'Tasks');
  const tableRows = parseTableRows(tasksSection);

  const tasks: ParsedTaskTableRow[] = [];
  for (const row of tableRows) {
    const taskNumber = row[0] ?? '';
    const rawFile = row[1] ?? '';
    const file = rawFile.replace(/`/g, '');
    const desc = row[2] ?? '';
    const rowStatus = row[3] ?? 'Not Started';

    if (taskNumber) {
      tasks.push({
        taskNumber: taskNumber.trim(),
        file: file.trim(),
        description: desc.trim(),
        status: rowStatus.trim(),
      });
    }
  }

  return {
    phaseNumber,
    title,
    description,
    status,
    tasks,
  };
}

// parseTaskFile removed - use MarkdownTemplate adapters instead

// ── Generation functions ─────────────────────────────────────────────

/**
 * Generates the dependency graph section for markdown export.
 * Shows work items with their dependencies, blocked status, and direct blockers.
 *
 * Format:
 * ## Dependency Graph
 *
 * ### Work Items
 * - **WI-001** Setup (completed) - ✅ Unblocked
 * - **WI-002** Implementation (in-progress) - 🚫 Blocked
 *   - Depends on: WI-001 (Setup)
 *
 * ### Legend
 * - ✅ Unblocked: All blockers completed
 * - 🚫 Blocked: One or more blockers incomplete
 *
 * @param plan - The plan aggregate containing work items and dependencies
 * @returns Markdown string with dependency graph visualization
 */
export function generateDependencyGraph(plan: Plan): string {
  const depGraph = plan.getDependencyGraph();

  // If no dependencies exist, return a simple statement
  if (depGraph.edges.length === 0) {
    return [
      '## Dependency Graph',
      '',
      'No dependencies defined for this plan.',
      '',
    ].join('\n');
  }

  const lines: string[] = ['## Dependency Graph', '', '### Work Items', ''];

  // Build a map of work items for quick lookup
  const workItemsMap = new Map<string, WorkItem>();
  for (const workItem of plan.workItems) {
    workItemsMap.set(workItem.id.value, workItem);
  }

  // For each node in the graph, show blocked status and dependencies
  for (const node of depGraph.nodes) {
    const workItem = workItemsMap.get(node.workItemId);
    if (!workItem) continue;

    // Determine blocked status indicator
    const statusIndicator = node.isBlocked ? '🚫 Blocked' : '✅ Unblocked';

    // Main work item line
    lines.push(
      `- **${workItem.id.value}** ${workItem.title} (${workItem.status.value}) - ${statusIndicator}`,
    );

    // Find direct blockers (edges where fromId === this work item)
    const blockerEdges = depGraph.edges.filter(
      (edge) => edge.fromId === node.workItemId,
    );

    if (blockerEdges.length > 0) {
      // List direct dependencies
      for (const edge of blockerEdges) {
        const blockerWorkItem = workItemsMap.get(edge.toId);
        if (blockerWorkItem) {
          lines.push(
            `  - Depends on: ${blockerWorkItem.id.value} (${blockerWorkItem.title})`,
          );
        }
      }
    }
  }

  lines.push('', '### Legend', '');
  lines.push('- ✅ Unblocked: All blockers completed');
  lines.push('- 🚫 Blocked: One or more blockers incomplete');
  lines.push('');

  return lines.join('\n');
}

export function generateRootReadme(plan: Plan): string {
  const epics = plan.epics;
  const sortedEpics = [...epics].sort((a, b) => a.order - b.order);

  const lines: string[] = [
    `# ${plan.title.value} - Execution Plan`,
    '',
    `## Status: ${deriveOverallPlanStatus(plan)}`,
    '',
    '## Overview',
    '',
  ];

  if (plan.description) {
    lines.push(plan.description, '');
  }

  lines.push(
    '## Phases',
    '',
    '| Phase | Name | Tasks | Description | Status |',
    '|-------|------|-------|-------------|--------|',
  );

  for (let i = 0; i < sortedEpics.length; i++) {
    const epic = sortedEpics[i];
    if (!epic) continue;
    const phaseNum = i + 1;
    const workItems = plan.getWorkItemsByEpic(epic.id);
    const epicStatus = epicStatusToMarkdown(epic.status.value);
    lines.push(
      `| ${phaseNum} | ${epic.title.value} | ${workItems.length} | ${epic.description} | ${epicStatus} |`,
    );
  }

  lines.push('');

  // Add dependency graph section if dependencies exist
  const dependencyGraph = generateDependencyGraph(plan);
  lines.push(dependencyGraph);

  return lines.join('\n');
}

export function generatePhaseReadme(
  epic: Epic,
  phaseNumber: number,
  workItems: readonly WorkItem[],
): string {
  const sortedWorkItems = [...workItems];
  const epicStatus = epicStatusToMarkdown(epic.status.value);

  const lines: string[] = [
    `# Phase ${phaseNumber}: ${epic.title.value}`,
    '',
    `## Status: ${epicStatus}`,
    '',
    '## Overview',
    '',
  ];

  if (epic.description) {
    lines.push(epic.description, '');
  }

  lines.push(
    '## Tasks',
    '',
    '| Task | File | Description | Status |',
    '|------|------|-------------|--------|',
  );

  for (let i = 0; i < sortedWorkItems.length; i++) {
    const workItem = sortedWorkItems[i];
    if (!workItem) continue;
    const taskNum = `${phaseNumber}.${i + 1}`;
    const slug = slugify(workItem.title.value);
    const fileName = `${padNumber(i + 1)}-${slug}.md`;
    const wiStatus = workItemStatusToMarkdown(workItem.status.value);
    lines.push(
      `| ${taskNum} | \`${fileName}\` | ${workItem.title.value} | ${wiStatus} |`,
    );
  }

  lines.push('');
  return lines.join('\n');
}

// generateTaskFile removed - use MarkdownTemplate adapters instead

// ── Path generation helpers ──────────────────────────────────────────

export function generatePhaseDirectoryName(
  phaseNumber: number,
  epicTitle: string,
): string {
  return `phase-${padNumber(phaseNumber)}-${slugify(epicTitle)}`;
}

export function generateTaskFileName(
  taskIndex: number,
  workItemTitle: string,
): string {
  return `${padNumber(taskIndex)}-${slugify(workItemTitle)}.md`;
}

// ── Internal helpers ─────────────────────────────────────────────────

function deriveOverallPlanStatus(plan: Plan): string {
  const epics = plan.epics;
  if (epics.length === 0) return 'Not Started';

  const allCompleted = epics.every((e) => e.status.isCompleted);
  if (allCompleted) return 'Done';

  const anyActive = epics.some(
    (e) => e.status.isActive || e.status.isCompleted,
  );
  if (anyActive) return 'In Progress';

  return 'Not Started';
}

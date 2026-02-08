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

export interface ParsedTaskFile {
  taskNumber: string;
  title: string;
  description: string;
  acceptanceCriteria: string[];
  status: string;
  files?: string[];
  testCases?: string;
  architectureNotes?: string;
  additionalNotes?: string;
}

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

export function parseTaskFile(content: string): ParsedTaskFile {
  const rawTitle = extractTitle(content);
  // Extract task number and title from "Task N.M: Title"
  const taskMatch = /^Task\s+([\d.]+):\s*(.+)$/i.exec(rawTitle);
  const taskNumber = taskMatch ? (taskMatch[1] ?? '') : '';
  const fallbackTitle = taskMatch ? (taskMatch[2] ?? '').trim() : rawTitle;

  // Try to get title from dedicated section, fall back to heading
  const titleSection = extractSection(content, 'Title');
  const title = titleSection || fallbackTitle;

  const description = extractSection(content, 'Description');

  // Parse acceptance criteria
  const acSection = extractSection(content, 'Acceptance Criteria');
  const acceptanceCriteria = parseAcceptanceCriteria(acSection);

  // Determine status from acceptance criteria checkboxes
  const status = deriveStatusFromCriteria(acSection);

  // Extract new optional sections
  const files = extractFilesSection(content);
  const testCases = extractSection(content, 'Test Cases');
  const architectureNotes = extractSection(content, 'Architecture Notes');
  const additionalNotes = extractSection(content, 'Additional Notes');

  const result: ParsedTaskFile = {
    taskNumber,
    title,
    description,
    acceptanceCriteria,
    status,
  };

  if (files !== undefined) result.files = files;
  if (testCases) result.testCases = testCases;
  if (architectureNotes) result.architectureNotes = architectureNotes;
  if (additionalNotes) result.additionalNotes = additionalNotes;

  return result;
}

function parseAcceptanceCriteria(section: string): string[] {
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

function extractFilesSection(content: string): string[] | undefined {
  const section = extractSection(content, 'Files');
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

function deriveStatusFromCriteria(acSection: string): string {
  if (!acSection) return 'Not Started';

  const checked = (acSection.match(/- \[[xX]\]/g) ?? []).length;
  const unchecked = (acSection.match(/- \[ \]/g) ?? []).length;
  const total = checked + unchecked;

  if (total === 0) return 'Not Started';
  if (checked === total) return 'Done';
  if (checked > 0) return 'In Progress';
  return 'Not Started';
}

// ── Generation functions ─────────────────────────────────────────────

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

export function generateTaskFile(
  workItem: WorkItem,
  taskNumber: string,
): string {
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

  if (workItem.description) {
    lines.push(workItem.description, '');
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

  // Add Files section if present
  if (workItem.files && workItem.files.length > 0) {
    lines.push('## Files', '');
    for (const file of workItem.files) {
      lines.push(`- \`${file}\``);
    }
    lines.push('');
  }

  // Add Test Cases section if present
  if (workItem.testCases) {
    lines.push('## Test Cases', '', workItem.testCases, '');
  }

  // Add Additional Notes section if present
  if (workItem.additionalNotes) {
    lines.push('## Additional Notes', '', workItem.additionalNotes, '');
  }

  // Add Architecture Notes section if present
  if (workItem.architectureNotes) {
    lines.push('## Architecture Notes', '', workItem.architectureNotes, '');
  }

  return lines.join('\n');
}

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

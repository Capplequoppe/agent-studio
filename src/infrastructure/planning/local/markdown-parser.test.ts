import { describe, expect, it } from 'vitest';
import { Epic } from '../../../domain/planning/epic.entity.js';
import { Plan } from '../../../domain/planning/plan.aggregate.js';
import { Dependency } from '../../../domain/planning/value-objects/dependency.js';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemBody } from '../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../../domain/planning/work-item.entity.js';
import {
  epicStatusToMarkdown,
  generateDependencyGraph,
  generatePhaseDirectoryName,
  generatePhaseReadme,
  generateRootReadme,
  generateTaskFileName,
  markdownToEpicStatus,
  markdownToWorkItemStatus,
  padNumber,
  parsePhaseReadme,
  parseRootReadme,
  slugify,
  workItemStatusToMarkdown,
} from './markdown-parser.js';

// ── Test helpers ─────────────────────────────────────────────────────

function createPlanTitle(value: string): PlanTitle {
  const result = PlanTitle.create(value);
  if (!result.ok) throw new Error(`Invalid title: ${value}`);
  return result.value;
}

function createEpic(overrides: {
  title: string;
  description?: string;
  status?: EpicStatus;
  order?: number;
}): Epic {
  return Epic.create({
    id: EpicId.generate(),
    title: createPlanTitle(overrides.title),
    description: overrides.description ?? `Description for ${overrides.title}`,
    status: overrides.status ?? EpicStatus.draft(),
    order: overrides.order ?? 0,
    parentEpicRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
  });
}

function createWorkItem(overrides: {
  title: string;
  epicRef: EpicId;
  description?: string;
  status?: WorkItemStatus;
  acceptanceCriteria?: string[];
}): WorkItem {
  const bodyResult = WorkItemBody.create(
    overrides.description ?? `Description for ${overrides.title}`,
  );
  if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');

  return WorkItem.create({
    id: WorkItemId.generate(),
    title: createPlanTitle(overrides.title),
    description: overrides.description ?? `Description for ${overrides.title}`,
    status: overrides.status ?? WorkItemStatus.draft(),
    priority: WorkItemPriority.medium(),
    epicRef: overrides.epicRef,
    taskRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    acceptanceCriteria: overrides.acceptanceCriteria ?? [],
    body: bodyResult.value,
    metadata: undefined,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
  });
}

function createPlan(overrides?: {
  title?: string;
  description?: string;
  epics?: Epic[];
  workItems?: WorkItem[];
}): Plan {
  return Plan.create({
    id: PlanId.generate(),
    title: createPlanTitle(overrides?.title ?? 'Test Plan'),
    description: overrides?.description ?? 'A test plan description',
    epics: overrides?.epics ?? [],
    workItems: overrides?.workItems ?? [],
    dependencies: [],
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
    version: 0,
  });
}

// ── Tests ────────────────────────────────────────────────────────────

describe('MarkdownParser', () => {
  // ── slugify ──────────────────────────────────────────────────────

  describe('slugify', () => {
    it('should convert spaces to hyphens', () => {
      expect(slugify('Domain Value Objects')).toBe('domain-value-objects');
    });

    it('should convert to lowercase', () => {
      expect(slugify('My Title')).toBe('my-title');
    });

    it('should remove special characters', () => {
      expect(slugify('Hello & World!')).toBe('hello-world');
    });

    it('should collapse multiple hyphens', () => {
      expect(slugify('Hello---World')).toBe('hello-world');
    });

    it('should trim leading and trailing hyphens', () => {
      expect(slugify('-hello-')).toBe('hello');
    });

    it('should handle empty string', () => {
      expect(slugify('')).toBe('');
    });

    it('should handle numbers', () => {
      expect(slugify('Phase 1 Setup')).toBe('phase-1-setup');
    });
  });

  // ── padNumber ────────────────────────────────────────────────────

  describe('padNumber', () => {
    it('should pad single digit with zero', () => {
      expect(padNumber(1)).toBe('01');
    });

    it('should not pad double digit', () => {
      expect(padNumber(12)).toBe('12');
    });

    it('should respect custom width', () => {
      expect(padNumber(1, 3)).toBe('001');
    });
  });

  // ── Status mapping ──────────────────────────────────────────────

  describe('epicStatusToMarkdown', () => {
    it('should map draft to Not Started', () => {
      expect(epicStatusToMarkdown('draft')).toBe('Not Started');
    });

    it('should map active to In Progress', () => {
      expect(epicStatusToMarkdown('active')).toBe('In Progress');
    });

    it('should map completed to Done', () => {
      expect(epicStatusToMarkdown('completed')).toBe('Done');
    });

    it('should map cancelled to Cancelled', () => {
      expect(epicStatusToMarkdown('cancelled')).toBe('Cancelled');
    });
  });

  describe('markdownToEpicStatus', () => {
    it('should map Not Started to draft', () => {
      expect(markdownToEpicStatus('Not Started')).toBe('draft');
    });

    it('should map In Progress to active', () => {
      expect(markdownToEpicStatus('In Progress')).toBe('active');
    });

    it('should map Done to completed', () => {
      expect(markdownToEpicStatus('Done')).toBe('completed');
    });

    it('should map Cancelled to cancelled', () => {
      expect(markdownToEpicStatus('Cancelled')).toBe('cancelled');
    });

    it('should be case-insensitive', () => {
      expect(markdownToEpicStatus('done')).toBe('completed');
      expect(markdownToEpicStatus('DONE')).toBe('completed');
    });

    it('should handle whitespace', () => {
      expect(markdownToEpicStatus('  Done  ')).toBe('completed');
    });

    it('should default to draft for unknown status', () => {
      expect(markdownToEpicStatus('Unknown')).toBe('draft');
    });
  });

  describe('workItemStatusToMarkdown', () => {
    it('should map all work item statuses', () => {
      expect(workItemStatusToMarkdown('draft')).toBe('Not Started');
      expect(workItemStatusToMarkdown('ready')).toBe('Ready');
      expect(workItemStatusToMarkdown('in_progress')).toBe('In Progress');
      expect(workItemStatusToMarkdown('completed')).toBe('Done');
      expect(workItemStatusToMarkdown('failed')).toBe('Failed');
      expect(workItemStatusToMarkdown('blocked')).toBe('Blocked');
      expect(workItemStatusToMarkdown('cancelled')).toBe('Cancelled');
    });
  });

  describe('markdownToWorkItemStatus', () => {
    it('should map all markdown statuses back', () => {
      expect(markdownToWorkItemStatus('Not Started')).toBe('draft');
      expect(markdownToWorkItemStatus('Ready')).toBe('ready');
      expect(markdownToWorkItemStatus('In Progress')).toBe('in_progress');
      expect(markdownToWorkItemStatus('Done')).toBe('completed');
      expect(markdownToWorkItemStatus('Failed')).toBe('failed');
      expect(markdownToWorkItemStatus('Blocked')).toBe('blocked');
      expect(markdownToWorkItemStatus('Cancelled')).toBe('cancelled');
    });

    it('should default to draft for unknown status', () => {
      expect(markdownToWorkItemStatus('Unknown')).toBe('draft');
    });
  });

  // ── parseRootReadme ──────────────────────────────────────────────

  describe('parseRootReadme', () => {
    it('should extract title, status, and description', () => {
      const content = [
        '# My Plan - Execution Plan',
        '',
        '## Status: In Progress',
        '',
        '## Overview',
        '',
        'This is the plan description.',
        '',
        '## Phases',
        '',
        '| Phase | Name | Tasks | Description | Status |',
        '|-------|------|-------|-------------|--------|',
        '| 1 | Domain Objects | 5 | Create domain objects | Done |',
        '| 2 | API Layer | 3 | Build API endpoints | Not Started |',
        '',
      ].join('\n');

      const result = parseRootReadme(content);

      expect(result.title).toBe('My Plan');
      expect(result.status).toBe('In Progress');
      expect(result.description).toBe('This is the plan description.');
      expect(result.phases).toHaveLength(2);
    });

    it('should parse phase table rows correctly', () => {
      const content = [
        '# Test - Execution Plan',
        '',
        '## Status: Done',
        '',
        '## Overview',
        '',
        'Description here.',
        '',
        '## Phases',
        '',
        '| Phase | Name | Tasks | Description | Status |',
        '|-------|------|-------|-------------|--------|',
        '| 1 | First Phase | 3 | First description | Done |',
        '| 2 | Second Phase | 5 | Second description | In Progress |',
        '',
      ].join('\n');

      const result = parseRootReadme(content);

      expect(result.phases).toHaveLength(2);

      const first = result.phases[0];
      expect(first).toBeDefined();
      if (!first) return;
      expect(first.phase).toBe(1);
      expect(first.name).toBe('First Phase');
      expect(first.taskCount).toBe(3);
      expect(first.description).toBe('First description');
      expect(first.status).toBe('Done');

      const second = result.phases[1];
      expect(second).toBeDefined();
      if (!second) return;
      expect(second.phase).toBe(2);
      expect(second.name).toBe('Second Phase');
      expect(second.taskCount).toBe(5);
      expect(second.status).toBe('In Progress');
    });

    it('should handle missing overview section gracefully', () => {
      const content = [
        '# My Plan - Execution Plan',
        '',
        '## Status: Not Started',
        '',
        '## Phases',
        '',
        '| Phase | Name | Tasks | Description | Status |',
        '|-------|------|-------|-------------|--------|',
        '',
      ].join('\n');

      const result = parseRootReadme(content);

      expect(result.title).toBe('My Plan');
      expect(result.description).toBe('');
      expect(result.phases).toHaveLength(0);
    });

    it('should handle missing phases section gracefully', () => {
      const content = [
        '# My Plan - Execution Plan',
        '',
        '## Status: Not Started',
        '',
        '## Overview',
        '',
        'A plan.',
        '',
      ].join('\n');

      const result = parseRootReadme(content);

      expect(result.title).toBe('My Plan');
      expect(result.description).toBe('A plan.');
      expect(result.phases).toHaveLength(0);
    });

    it('should handle title without Execution Plan suffix', () => {
      const content = ['# Simple Title', '', '## Status: Not Started', ''].join(
        '\n',
      );

      const result = parseRootReadme(content);
      expect(result.title).toBe('Simple Title');
    });

    it('should default status to Not Started when missing', () => {
      const content = [
        '# My Plan - Execution Plan',
        '',
        '## Overview',
        '',
        'Desc.',
        '',
      ].join('\n');

      const result = parseRootReadme(content);
      expect(result.status).toBe('Not Started');
    });
  });

  // ── parsePhaseReadme ─────────────────────────────────────────────

  describe('parsePhaseReadme', () => {
    it('should extract phase number, title, status, and description', () => {
      const content = [
        '# Phase 1: Domain Value Objects',
        '',
        '## Status: Done',
        '',
        '## Overview',
        '',
        'Create all value objects for the domain.',
        '',
        '## Tasks',
        '',
        '| Task | File | Description | Status |',
        '|------|------|-------------|--------|',
        '| 1.1 | `01-entity-ids.md` | Create entity IDs | Done |',
        '| 1.2 | `02-task-ref.md` | Create TaskRef | Done |',
        '',
      ].join('\n');

      const result = parsePhaseReadme(content);

      expect(result.phaseNumber).toBe(1);
      expect(result.title).toBe('Domain Value Objects');
      expect(result.status).toBe('Done');
      expect(result.description).toBe(
        'Create all value objects for the domain.',
      );
      expect(result.tasks).toHaveLength(2);
    });

    it('should parse task table rows correctly', () => {
      const content = [
        '# Phase 2: API Layer',
        '',
        '## Status: In Progress',
        '',
        '## Overview',
        '',
        'Build the API.',
        '',
        '## Tasks',
        '',
        '| Task | File | Description | Status |',
        '|------|------|-------------|--------|',
        '| 2.1 | `01-controllers.md` | Create controllers | Done |',
        '| 2.2 | `02-dtos.md` | Create DTOs | Not Started |',
        '',
      ].join('\n');

      const result = parsePhaseReadme(content);

      expect(result.tasks).toHaveLength(2);

      const first = result.tasks[0];
      expect(first).toBeDefined();
      if (!first) return;
      expect(first.taskNumber).toBe('2.1');
      expect(first.file).toBe('01-controllers.md');
      expect(first.description).toBe('Create controllers');
      expect(first.status).toBe('Done');

      const second = result.tasks[1];
      expect(second).toBeDefined();
      if (!second) return;
      expect(second.taskNumber).toBe('2.2');
      expect(second.file).toBe('02-dtos.md');
      expect(second.status).toBe('Not Started');
    });

    it('should handle missing overview section gracefully', () => {
      const content = [
        '# Phase 3: Infrastructure',
        '',
        '## Status: Not Started',
        '',
        '## Tasks',
        '',
        '| Task | File | Description | Status |',
        '|------|------|-------------|--------|',
        '',
      ].join('\n');

      const result = parsePhaseReadme(content);

      expect(result.phaseNumber).toBe(3);
      expect(result.description).toBe('');
      expect(result.tasks).toHaveLength(0);
    });

    it('should handle missing tasks section gracefully', () => {
      const content = [
        '# Phase 1: Setup',
        '',
        '## Status: Done',
        '',
        '## Overview',
        '',
        'Setup phase.',
        '',
      ].join('\n');

      const result = parsePhaseReadme(content);

      expect(result.tasks).toHaveLength(0);
    });

    it('should default status to Not Started when missing', () => {
      const content = [
        '# Phase 1: Setup',
        '',
        '## Overview',
        '',
        'Setup.',
        '',
      ].join('\n');

      const result = parsePhaseReadme(content);
      expect(result.status).toBe('Not Started');
    });
  });

  // ── generateRootReadme ──────────────────────────────────────────

  describe('generateRootReadme', () => {
    it('should generate valid markdown for a plan with epics', () => {
      const epic1 = createEpic({
        title: 'Domain Value Objects',
        description: 'Create all value objects',
        status: EpicStatus.completed(),
        order: 0,
      });
      const epic2 = createEpic({
        title: 'API Layer',
        description: 'Build the API',
        status: EpicStatus.draft(),
        order: 1,
      });
      const wi1 = createWorkItem({
        title: 'Create IDs',
        epicRef: epic1.id,
      });
      const wi2 = createWorkItem({
        title: 'Create DTOs',
        epicRef: epic2.id,
      });

      const plan = createPlan({
        title: 'Planning Context',
        description: 'Planning bounded context execution plan.',
        epics: [epic1, epic2],
        workItems: [wi1, wi2],
      });

      const markdown = generateRootReadme(plan);

      expect(markdown).toContain('# Planning Context - Execution Plan');
      expect(markdown).toContain('## Status: In Progress');
      expect(markdown).toContain('## Overview');
      expect(markdown).toContain('Planning bounded context execution plan.');
      expect(markdown).toContain('## Phases');
      expect(markdown).toContain(
        '| Phase | Name | Tasks | Description | Status |',
      );
      expect(markdown).toContain(
        '| 1 | Domain Value Objects | 1 | Create all value objects | Done |',
      );
      expect(markdown).toContain(
        '| 2 | API Layer | 1 | Build the API | Not Started |',
      );
    });

    it('should show Not Started for plan with no epics', () => {
      const plan = createPlan({ title: 'Empty Plan' });
      const markdown = generateRootReadme(plan);

      expect(markdown).toContain('## Status: Not Started');
    });

    it('should show Done when all epics are completed', () => {
      const epic = createEpic({
        title: 'Only Phase',
        status: EpicStatus.completed(),
        order: 0,
      });
      const plan = createPlan({
        title: 'Done Plan',
        epics: [epic],
      });

      const markdown = generateRootReadme(plan);
      expect(markdown).toContain('## Status: Done');
    });

    it('should sort epics by order', () => {
      const epic2 = createEpic({
        title: 'Second',
        order: 1,
      });
      const epic1 = createEpic({
        title: 'First',
        order: 0,
      });

      // Add in reverse order
      const plan = createPlan({
        title: 'Ordered Plan',
        epics: [epic2, epic1],
      });

      const markdown = generateRootReadme(plan);
      const firstIndex = markdown.indexOf('First');
      const secondIndex = markdown.indexOf('Second');
      expect(firstIndex).toBeLessThan(secondIndex);
    });
  });

  // ── generateDependencyGraph ─────────────────────────────────────

  describe('generateDependencyGraph', () => {
    it('should generate dependency graph with blocked and unblocked items', () => {
      const epic = createEpic({ title: 'Test Epic', order: 0 });
      const workItemA = createWorkItem({
        title: 'Setup',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
      });
      const workItemB = createWorkItem({
        title: 'Implementation',
        epicRef: epic.id,
        status: WorkItemStatus.inProgress(),
      });

      const dependency = Dependency.reconstitute(
        workItemB.id.value,
        workItemA.id.value,
      );

      const plan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Test Plan'),
        description: 'Test description',
        epics: [epic],
        workItems: [workItemA, workItemB],
        dependencies: [dependency],
      });

      const markdown = generateDependencyGraph(plan);

      expect(markdown).toContain('## Dependency Graph');
      expect(markdown).toContain('### Work Items');
      expect(markdown).toContain('### Legend');
      expect(markdown).toContain('✅ Unblocked: All blockers completed');
      expect(markdown).toContain('🚫 Blocked: One or more blockers incomplete');

      // Work item A should be unblocked (no dependencies)
      expect(markdown).toContain('Setup');
      expect(markdown).toContain('✅ Unblocked');

      // Work item B should list dependency on A
      expect(markdown).toContain('Implementation');
      expect(markdown).toContain('Depends on:');
      expect(markdown).toContain('Setup');
    });

    it('should show blocked status when blocker is incomplete', () => {
      const epic = createEpic({ title: 'Test Epic', order: 0 });
      const workItemA = createWorkItem({
        title: 'Setup',
        epicRef: epic.id,
        status: WorkItemStatus.draft(),
      });
      const workItemB = createWorkItem({
        title: 'Implementation',
        epicRef: epic.id,
        status: WorkItemStatus.draft(),
      });

      const dependency = Dependency.reconstitute(
        workItemB.id.value,
        workItemA.id.value,
      );

      const plan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Test Plan'),
        description: 'Test description',
        epics: [epic],
        workItems: [workItemA, workItemB],
        dependencies: [dependency],
      });

      const markdown = generateDependencyGraph(plan);

      // Work item B should be blocked (blocker A is not completed)
      expect(markdown).toContain('Implementation');
      expect(markdown).toContain('🚫 Blocked');
    });

    it('should handle plan with no dependencies', () => {
      const epic = createEpic({ title: 'Test Epic', order: 0 });
      const workItem = createWorkItem({
        title: 'Standalone Task',
        epicRef: epic.id,
      });

      const plan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Test Plan'),
        description: 'Test description',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
      });

      const markdown = generateDependencyGraph(plan);

      expect(markdown).toContain('## Dependency Graph');
      expect(markdown).toContain('No dependencies defined for this plan.');
    });

    it('should handle complex dependency chains', () => {
      const epic = createEpic({ title: 'Test Epic', order: 0 });
      const workItemA = createWorkItem({
        title: 'Task A',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
      });
      const workItemB = createWorkItem({
        title: 'Task B',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
      });
      const workItemC = createWorkItem({
        title: 'Task C',
        epicRef: epic.id,
        status: WorkItemStatus.inProgress(),
      });

      // C depends on both A and B
      const dep1 = Dependency.reconstitute(
        workItemC.id.value,
        workItemA.id.value,
      );
      const dep2 = Dependency.reconstitute(
        workItemC.id.value,
        workItemB.id.value,
      );

      const plan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Test Plan'),
        description: 'Test description',
        epics: [epic],
        workItems: [workItemA, workItemB, workItemC],
        dependencies: [dep1, dep2],
      });

      const markdown = generateDependencyGraph(plan);

      // Task C should list both dependencies
      expect(markdown).toContain('Task C');
      expect(markdown).toContain('✅ Unblocked'); // Both blockers are completed

      // Should list both Task A and Task B as dependencies
      const taskCSection = markdown.split('Task C')[1];
      expect(taskCSection).toContain('Task A');
      expect(taskCSection).toContain('Task B');
    });

    it('should show unblocked status for all items when dependencies are completed', () => {
      const epic = createEpic({ title: 'Test Epic', order: 0 });
      const workItemA = createWorkItem({
        title: 'Setup',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
      });
      const workItemB = createWorkItem({
        title: 'Implementation',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
      });

      const dependency = Dependency.reconstitute(
        workItemB.id.value,
        workItemA.id.value,
      );

      const plan = Plan.create({
        id: PlanId.generate(),
        title: createPlanTitle('Test Plan'),
        description: 'Test description',
        epics: [epic],
        workItems: [workItemA, workItemB],
        dependencies: [dependency],
      });

      const markdown = generateDependencyGraph(plan);

      // Both items should be unblocked (A has no deps, B's dep is completed)
      const setupMatch = markdown.match(/Setup.*✅ Unblocked/);
      const implMatch = markdown.match(/Implementation.*✅ Unblocked/);

      expect(setupMatch).toBeTruthy();
      expect(implMatch).toBeTruthy();
    });
  });

  // ── generatePhaseReadme ─────────────────────────────────────────

  describe('generatePhaseReadme', () => {
    it('should generate valid phase README markdown', () => {
      const epic = createEpic({
        title: 'Domain Value Objects',
        description: 'Create all value objects.',
        status: EpicStatus.active(),
      });
      const wi1 = createWorkItem({
        title: 'Create IDs',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
      });
      const wi2 = createWorkItem({
        title: 'Create Status',
        epicRef: epic.id,
        status: WorkItemStatus.draft(),
      });

      const markdown = generatePhaseReadme(epic, 1, [wi1, wi2]);

      expect(markdown).toContain('# Phase 1: Domain Value Objects');
      expect(markdown).toContain('## Status: In Progress');
      expect(markdown).toContain('## Overview');
      expect(markdown).toContain('Create all value objects.');
      expect(markdown).toContain('## Tasks');
      expect(markdown).toContain('| Task | File | Description | Status |');
      expect(markdown).toContain('| 1.1 |');
      expect(markdown).toContain('| 1.2 |');
      expect(markdown).toContain('| Done |');
      expect(markdown).toContain('| Not Started |');
    });

    it('should generate task file names with slugified titles', () => {
      const epic = createEpic({ title: 'Setup' });
      const wi = createWorkItem({
        title: 'Domain Value Objects',
        epicRef: epic.id,
      });

      const markdown = generatePhaseReadme(epic, 1, [wi]);

      expect(markdown).toContain('`01-domain-value-objects.md`');
    });

    it('should handle empty work items list', () => {
      const epic = createEpic({
        title: 'Empty Phase',
        status: EpicStatus.draft(),
      });

      const markdown = generatePhaseReadme(epic, 3, []);

      expect(markdown).toContain('# Phase 3: Empty Phase');
      expect(markdown).toContain('## Status: Not Started');
      expect(markdown).toContain('| Task | File | Description | Status |');
      // No data rows beyond header
      const tableLines = markdown.split('\n').filter((l) => l.startsWith('|'));
      expect(tableLines).toHaveLength(2); // header + separator
    });
  });

  // ── generateTaskFile ────────────────────────────────────────────

  // ── Path generation helpers ─────────────────────────────────────

  describe('generatePhaseDirectoryName', () => {
    it('should generate hyphenated directory name', () => {
      expect(generatePhaseDirectoryName(1, 'Domain Value Objects')).toBe(
        'phase-01-domain-value-objects',
      );
    });

    it('should pad single digit phase number', () => {
      expect(generatePhaseDirectoryName(3, 'Setup')).toBe('phase-03-setup');
    });

    it('should handle double digit phase numbers', () => {
      expect(generatePhaseDirectoryName(11, 'Integration')).toBe(
        'phase-11-integration',
      );
    });
  });

  describe('generateTaskFileName', () => {
    it('should generate hyphenated file name with padding', () => {
      expect(generateTaskFileName(1, 'Create Entity IDs')).toBe(
        '01-create-entity-ids.md',
      );
    });

    it('should handle multi-digit index', () => {
      expect(generateTaskFileName(12, 'Setup')).toBe('12-setup.md');
    });
  });

  // ── Round-trip tests ────────────────────────────────────────────

  describe('round-trip', () => {
    it('should preserve root readme data through generate -> parse cycle', () => {
      const epic1 = createEpic({
        title: 'Domain Layer',
        description: 'Build domain layer',
        status: EpicStatus.completed(),
        order: 0,
      });
      const epic2 = createEpic({
        title: 'Infrastructure',
        description: 'Build infrastructure',
        status: EpicStatus.active(),
        order: 1,
      });
      const wi1 = createWorkItem({
        title: 'Create Entities',
        epicRef: epic1.id,
      });
      const wi2 = createWorkItem({
        title: 'Create Repo',
        epicRef: epic1.id,
      });
      const wi3 = createWorkItem({
        title: 'Add Storage',
        epicRef: epic2.id,
      });

      const plan = createPlan({
        title: 'My Project',
        description: 'A comprehensive project plan.',
        epics: [epic1, epic2],
        workItems: [wi1, wi2, wi3],
      });

      const generated = generateRootReadme(plan);
      const parsed = parseRootReadme(generated);

      expect(parsed.title).toBe('My Project');
      expect(parsed.description).toBe('A comprehensive project plan.');
      expect(parsed.status).toBe('In Progress');
      expect(parsed.phases).toHaveLength(2);

      const firstPhase = parsed.phases[0];
      expect(firstPhase).toBeDefined();
      if (!firstPhase) return;
      expect(firstPhase.name).toBe('Domain Layer');
      expect(firstPhase.taskCount).toBe(2);
      expect(firstPhase.status).toBe('Done');

      const secondPhase = parsed.phases[1];
      expect(secondPhase).toBeDefined();
      if (!secondPhase) return;
      expect(secondPhase.name).toBe('Infrastructure');
      expect(secondPhase.taskCount).toBe(1);
      expect(secondPhase.status).toBe('In Progress');
    });

    it('should preserve phase readme data through generate -> parse cycle', () => {
      const epic = createEpic({
        title: 'Domain Value Objects',
        description: 'Create all value objects for the Planning domain.',
        status: EpicStatus.active(),
      });
      const wi1 = createWorkItem({
        title: 'Entity IDs',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
      });
      const wi2 = createWorkItem({
        title: 'Task Ref',
        epicRef: epic.id,
        status: WorkItemStatus.draft(),
      });

      const generated = generatePhaseReadme(epic, 1, [wi1, wi2]);
      const parsed = parsePhaseReadme(generated);

      expect(parsed.phaseNumber).toBe(1);
      expect(parsed.title).toBe('Domain Value Objects');
      expect(parsed.description).toBe(
        'Create all value objects for the Planning domain.',
      );
      expect(parsed.status).toBe('In Progress');
      expect(parsed.tasks).toHaveLength(2);

      const firstTask = parsed.tasks[0];
      expect(firstTask).toBeDefined();
      if (!firstTask) return;
      expect(firstTask.taskNumber).toBe('1.1');
      expect(firstTask.description).toBe('Entity IDs');
      expect(firstTask.status).toBe('Done');

      const secondTask = parsed.tasks[1];
      expect(secondTask).toBeDefined();
      if (!secondTask) return;
      expect(secondTask.taskNumber).toBe('1.2');
      expect(secondTask.description).toBe('Task Ref');
      expect(secondTask.status).toBe('Not Started');
    });

    it('should handle plan with empty description in round-trip', () => {
      const plan = createPlan({
        title: 'Minimal Plan',
        description: '',
      });

      const generated = generateRootReadme(plan);
      const parsed = parseRootReadme(generated);

      expect(parsed.title).toBe('Minimal Plan');
      expect(parsed.description).toBe('');
    });
  });
});

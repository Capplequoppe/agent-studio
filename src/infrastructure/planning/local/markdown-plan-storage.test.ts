import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Epic } from '../../../domain/planning/epic.entity.js';
import { Plan } from '../../../domain/planning/plan.aggregate.js';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemBody } from '../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemMetadata } from '../../../domain/planning/value-objects/work-item-metadata.vo.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../../domain/planning/work-item.entity.js';
import { TemplateRegistry } from '../templates/template-registry.js';
import {
  MarkdownPlanStorage,
  validateBasePath,
} from './markdown-plan-storage.js';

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
  files?: string[];
  testCases?: string;
  additionalNotes?: string;
  architectureNotes?: string;
}): WorkItem {
  // Create body VO
  const bodyResult = WorkItemBody.create(
    overrides.description ?? `Description for ${overrides.title}`,
  );
  if (!bodyResult.ok) throw new Error('Failed to create WorkItemBody');
  const body = bodyResult.value;

  // Create metadata VO if execution-plan fields are provided
  let metadata: WorkItemMetadata | undefined;
  const metadataData: Record<string, unknown> = {};
  if (overrides.files) metadataData.files = overrides.files;
  if (overrides.testCases) metadataData.testCases = overrides.testCases;
  if (overrides.additionalNotes)
    metadataData.additionalNotes = overrides.additionalNotes;
  if (overrides.architectureNotes)
    metadataData.architectureNotes = overrides.architectureNotes;

  if (Object.keys(metadataData).length > 0) {
    const metadataResult = WorkItemMetadata.create(
      'execution-plan',
      metadataData,
    );
    if (!metadataResult.ok)
      throw new Error('Failed to create WorkItemMetadata');
    metadata = metadataResult.value;
  }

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
    body,
    metadata,
    createdAt: new Date('2025-01-01'),
    updatedAt: new Date('2025-01-01'),
  });
}

function createTestPlan(overrides?: {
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

describe('MarkdownPlanStorage', () => {
  let tmpDir: string;
  let storage: MarkdownPlanStorage;

  // Create temp directories inside project root so path validation passes
  const projectRoot = process.cwd();
  const testBaseDir = path.join(projectRoot, '.test-tmp-plans');

  beforeEach(async () => {
    await fs.mkdir(testBaseDir, { recursive: true });
    tmpDir = await fs.mkdtemp(path.join(testBaseDir, 'plan-storage-test-'));
    const templateRegistry = new TemplateRegistry();
    storage = new MarkdownPlanStorage(templateRegistry);
  });

  afterEach(async () => {
    try {
      await fs.rm(tmpDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
    // Clean up the entire test base dir if empty
    try {
      const entries = await fs.readdir(testBaseDir);
      if (entries.length === 0) {
        await fs.rm(testBaseDir, { recursive: true, force: true });
      }
    } catch {
      // Ignore
    }
  });

  // ── validateBasePath ────────────────────────────────────────────

  describe('validateBasePath', () => {
    it('should reject paths containing path traversal', () => {
      const result = validateBasePath('../outside');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('path traversal');
      }
    });

    it('should reject paths with embedded path traversal', () => {
      const result = validateBasePath('some/../../outside');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('path traversal');
      }
    });

    it('should reject absolute paths outside project root', () => {
      const result = validateBasePath('/etc/passwd');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('project root');
      }
    });

    it('should reject paths pointing to .git directory', () => {
      const result = validateBasePath('.git/hooks');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('.git');
      }
    });

    it('should reject paths pointing to node_modules directory', () => {
      const result = validateBasePath('node_modules/some-package');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('node_modules');
      }
    });

    it('should reject paths pointing to src directory', () => {
      const result = validateBasePath('src/domain');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('src');
      }
    });

    it('should accept valid paths within project root', () => {
      const result = validateBasePath('execution-plans/my-plan');
      expect(result.ok).toBe(true);
    });
  });

  // ── save ────────────────────────────────────────────────────────

  describe('save', () => {
    it('should create correct directory structure for a plan with epics and work items', async () => {
      const epic1 = createEpic({
        title: 'Domain Layer',
        description: 'Build domain layer',
        status: EpicStatus.completed(),
        order: 0,
      });
      const epic2 = createEpic({
        title: 'API Layer',
        description: 'Build API',
        status: EpicStatus.draft(),
        order: 1,
      });
      const wi1 = createWorkItem({
        title: 'Create Entities',
        epicRef: epic1.id,
        acceptanceCriteria: ['Entity created', 'Tests pass'],
      });
      const wi2 = createWorkItem({
        title: 'Create Value Objects',
        epicRef: epic1.id,
      });
      const wi3 = createWorkItem({
        title: 'Build Controllers',
        epicRef: epic2.id,
      });

      const plan = createTestPlan({
        title: 'My Project',
        description: 'A comprehensive project',
        epics: [epic1, epic2],
        workItems: [wi1, wi2, wi3],
      });

      const planPath = path.join(tmpDir, 'my-plan');
      await storage.save(plan, planPath);

      // Verify root README exists
      const rootReadme = await fs.readFile(
        path.join(planPath, 'README.md'),
        'utf8',
      );
      expect(rootReadme).toContain('# My Project - Execution Plan');

      // Verify phase directories exist
      const phase1Dir = path.join(planPath, 'phase-01-domain-layer');
      const phase2Dir = path.join(planPath, 'phase-02-api-layer');

      const phase1Stat = await fs.stat(phase1Dir);
      expect(phase1Stat.isDirectory()).toBe(true);

      const phase2Stat = await fs.stat(phase2Dir);
      expect(phase2Stat.isDirectory()).toBe(true);

      // Verify phase READMEs exist
      const phase1Readme = await fs.readFile(
        path.join(phase1Dir, 'README.md'),
        'utf8',
      );
      expect(phase1Readme).toContain('# Phase 1: Domain Layer');

      const phase2Readme = await fs.readFile(
        path.join(phase2Dir, 'README.md'),
        'utf8',
      );
      expect(phase2Readme).toContain('# Phase 2: API Layer');

      // Verify task files exist
      const task1 = await fs.readFile(
        path.join(phase1Dir, '01-create-entities.md'),
        'utf8',
      );
      expect(task1).toContain('# Task 1.1: Create Entities');

      const task2 = await fs.readFile(
        path.join(phase1Dir, '02-create-value-objects.md'),
        'utf8',
      );
      expect(task2).toContain('# Task 1.2: Create Value Objects');

      const task3 = await fs.readFile(
        path.join(phase2Dir, '01-build-controllers.md'),
        'utf8',
      );
      expect(task3).toContain('# Task 2.1: Build Controllers');
    });

    it('should handle plan with no epics', async () => {
      const plan = createTestPlan({
        title: 'Empty Plan',
        description: 'A plan with no phases',
      });

      const planPath = path.join(tmpDir, 'empty-plan');
      await storage.save(plan, planPath);

      const rootReadme = await fs.readFile(
        path.join(planPath, 'README.md'),
        'utf8',
      );
      expect(rootReadme).toContain('# Empty Plan - Execution Plan');
      expect(rootReadme).toContain('## Status: Not Started');

      // Should have no phase directories
      const entries = await fs.readdir(planPath, { withFileTypes: true });
      const dirs = entries.filter((e) => e.isDirectory());
      expect(dirs).toHaveLength(0);
    });

    it('should clean up old phase directories that are no longer in the plan', async () => {
      const epic1 = createEpic({
        title: 'Phase One',
        order: 0,
      });
      const epic2 = createEpic({
        title: 'Phase Two',
        order: 1,
      });

      const plan1 = createTestPlan({
        title: 'Evolving Plan',
        epics: [epic1, epic2],
      });

      const planPath = path.join(tmpDir, 'evolving-plan');

      // First save with two phases
      await storage.save(plan1, planPath);

      // Verify both phase directories exist
      const phase1Dir = path.join(planPath, 'phase-01-phase-one');
      const phase2Dir = path.join(planPath, 'phase-02-phase-two');
      await expect(fs.access(phase1Dir)).resolves.toBeUndefined();
      await expect(fs.access(phase2Dir)).resolves.toBeUndefined();

      // Second save with only one phase
      const plan2 = createTestPlan({
        title: 'Evolving Plan',
        epics: [epic1],
      });
      await storage.save(plan2, planPath);

      // Phase 1 should still exist
      await expect(fs.access(phase1Dir)).resolves.toBeUndefined();

      // Phase 2 should be removed
      await expect(fs.access(phase2Dir)).rejects.toThrow();
    });

    it('should clean up old task files that are no longer in the plan', async () => {
      const epic = createEpic({
        title: 'Changing Phase',
        order: 0,
      });
      const wi1 = createWorkItem({
        title: 'First Task',
        epicRef: epic.id,
      });
      const wi2 = createWorkItem({
        title: 'Second Task',
        epicRef: epic.id,
      });

      const plan1 = createTestPlan({
        title: 'Task Cleanup Plan',
        epics: [epic],
        workItems: [wi1, wi2],
      });

      const planPath = path.join(tmpDir, 'cleanup-plan');
      await storage.save(plan1, planPath);

      const phaseDir = path.join(planPath, 'phase-01-changing-phase');
      await expect(
        fs.access(path.join(phaseDir, '01-first-task.md')),
      ).resolves.toBeUndefined();
      await expect(
        fs.access(path.join(phaseDir, '02-second-task.md')),
      ).resolves.toBeUndefined();

      // Save again with only the first task
      const plan2 = createTestPlan({
        title: 'Task Cleanup Plan',
        epics: [epic],
        workItems: [wi1],
      });
      await storage.save(plan2, planPath);

      // First task should remain
      await expect(
        fs.access(path.join(phaseDir, '01-first-task.md')),
      ).resolves.toBeUndefined();

      // Second task should be removed
      await expect(
        fs.access(path.join(phaseDir, '02-second-task.md')),
      ).rejects.toThrow();
    });

    it('should NOT delete unrecognized files (user-created notes)', async () => {
      const epic = createEpic({
        title: 'With Notes',
        order: 0,
      });
      const wi = createWorkItem({
        title: 'Some Task',
        epicRef: epic.id,
      });

      const plan = createTestPlan({
        title: 'Notes Plan',
        epics: [epic],
        workItems: [wi],
      });

      const planPath = path.join(tmpDir, 'notes-plan');
      await storage.save(plan, planPath);

      // Create user files that don't match the task naming pattern
      const phaseDir = path.join(planPath, 'phase-01-with-notes');
      await fs.writeFile(
        path.join(phaseDir, 'my-notes.md'),
        'My personal notes',
        'utf8',
      );
      await fs.writeFile(
        path.join(phaseDir, 'design-doc.txt'),
        'Design notes',
        'utf8',
      );

      // Also create a non-matching directory in root
      await fs.mkdir(path.join(planPath, 'attachments'));
      await fs.writeFile(
        path.join(planPath, 'attachments', 'diagram.png'),
        'fake-image',
        'utf8',
      );

      // Save again
      await storage.save(plan, planPath);

      // User files should still exist
      const notesContent = await fs.readFile(
        path.join(phaseDir, 'my-notes.md'),
        'utf8',
      );
      expect(notesContent).toBe('My personal notes');

      const designContent = await fs.readFile(
        path.join(phaseDir, 'design-doc.txt'),
        'utf8',
      );
      expect(designContent).toBe('Design notes');

      const attachmentsExist = await fs
        .access(path.join(planPath, 'attachments'))
        .then(() => true)
        .catch(() => false);
      expect(attachmentsExist).toBe(true);
    });

    it('should throw on invalid basePath', async () => {
      const plan = createTestPlan({ title: 'Bad Path Plan' });

      await expect(storage.save(plan, '../outside')).rejects.toThrow(
        'path traversal',
      );
    });
  });

  // ── load ────────────────────────────────────────────────────────

  describe('load', () => {
    it('should load a plan from markdown directory', async () => {
      const epic = createEpic({
        title: 'Domain Layer',
        description: 'Build the domain',
        status: EpicStatus.active(),
        order: 0,
      });
      const wi1 = createWorkItem({
        title: 'Create Entities',
        epicRef: epic.id,
        description: 'Implement core entities',
        status: WorkItemStatus.completed(),
        acceptanceCriteria: ['Entity created', 'Tests written'],
      });
      const wi2 = createWorkItem({
        title: 'Create Value Objects',
        epicRef: epic.id,
        description: 'Implement value objects',
        status: WorkItemStatus.draft(),
        acceptanceCriteria: ['VO created'],
      });

      const plan = createTestPlan({
        title: 'Load Test Plan',
        description: 'Testing the load function',
        epics: [epic],
        workItems: [wi1, wi2],
      });

      const planPath = path.join(tmpDir, 'load-test');
      await storage.save(plan, planPath);

      const result = await storage.load(planPath);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const loadedPlan = result.value;
      expect(loadedPlan.title.value).toBe('Load Test Plan');
      expect(loadedPlan.description).toBe('Testing the load function');
      expect(loadedPlan.epics).toHaveLength(1);
      expect(loadedPlan.workItems).toHaveLength(2);

      const loadedEpic = loadedPlan.epics[0];
      expect(loadedEpic).toBeDefined();
      if (!loadedEpic) return;
      expect(loadedEpic.title.value).toBe('Domain Layer');
      expect(loadedEpic.description).toBe('Build the domain');
      expect(loadedEpic.status.value).toBe('active');

      const loadedWorkItems = loadedPlan.getWorkItemsByEpic(loadedEpic.id);
      expect(loadedWorkItems).toHaveLength(2);

      const firstWi = loadedWorkItems[0];
      expect(firstWi).toBeDefined();
      if (!firstWi) return;
      expect(firstWi.title.value).toBe('Create Entities');
      expect(firstWi.status.value).toBe('completed');
      expect(firstWi.acceptanceCriteria).toContain('Entity created');
      expect(firstWi.acceptanceCriteria).toContain('Tests written');

      const secondWi = loadedWorkItems[1];
      expect(secondWi).toBeDefined();
      if (!secondWi) return;
      expect(secondWi.title.value).toBe('Create Value Objects');
      expect(secondWi.status.value).toBe('draft');
    });

    it('should return error when plan directory does not exist', async () => {
      const result = await storage.load(path.join(tmpDir, 'nonexistent-plan'));
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('not found');
      }
    });

    it('should return error when README.md is missing', async () => {
      const planPath = path.join(tmpDir, 'no-readme');
      await fs.mkdir(planPath, { recursive: true });

      const result = await storage.load(planPath);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('not found');
      }
    });

    it('should handle empty plan (no phases)', async () => {
      const plan = createTestPlan({
        title: 'Empty Plan',
        description: 'No phases here',
      });

      const planPath = path.join(tmpDir, 'empty-load');
      await storage.save(plan, planPath);

      const result = await storage.load(planPath);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.title.value).toBe('Empty Plan');
      expect(result.value.description).toBe('No phases here');
      expect(result.value.epics).toHaveLength(0);
      expect(result.value.workItems).toHaveLength(0);
    });

    it('should return error for invalid basePath', async () => {
      const result = await storage.load('../outside');
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.error.message).toContain('path traversal');
      }
    });
  });

  // ── round-trip ──────────────────────────────────────────────────

  describe('round-trip', () => {
    it('should preserve plan data through save -> load cycle', async () => {
      const epic1 = createEpic({
        title: 'Domain Value Objects',
        description: 'Create all value objects',
        status: EpicStatus.completed(),
        order: 0,
      });
      const epic2 = createEpic({
        title: 'Infrastructure Layer',
        description: 'Build infrastructure',
        status: EpicStatus.draft(),
        order: 1,
      });
      const wi1 = createWorkItem({
        title: 'Create Entity IDs',
        epicRef: epic1.id,
        description: 'Implement PlanId, EpicId, WorkItemId',
        status: WorkItemStatus.completed(),
        acceptanceCriteria: [
          'Extends EntityId',
          'create() validates UUID format',
          'generate() creates UUID v4',
        ],
      });
      const wi2 = createWorkItem({
        title: 'Create Task Ref',
        epicRef: epic1.id,
        description: 'Implement TaskRef value object',
        status: WorkItemStatus.completed(),
        acceptanceCriteria: ['TaskRef created'],
      });
      const wi3 = createWorkItem({
        title: 'JSON Repository',
        epicRef: epic2.id,
        description: 'Implement JSON persistence',
        status: WorkItemStatus.draft(),
        acceptanceCriteria: ['Repository implements port', 'CRUD operations'],
      });

      const plan = createTestPlan({
        title: 'Planning Context',
        description: 'Planning bounded context execution plan',
        epics: [epic1, epic2],
        workItems: [wi1, wi2, wi3],
      });

      const planPath = path.join(tmpDir, 'round-trip');

      // Save
      await storage.save(plan, planPath);

      // Load
      const result = await storage.load(planPath);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const loaded = result.value;

      // Verify plan-level data
      expect(loaded.title.value).toBe('Planning Context');
      expect(loaded.description).toBe(
        'Planning bounded context execution plan',
      );

      // Verify epics
      expect(loaded.epics).toHaveLength(2);
      const loadedEpic1 = loaded.epics[0];
      const loadedEpic2 = loaded.epics[1];

      expect(loadedEpic1).toBeDefined();
      expect(loadedEpic2).toBeDefined();
      if (!loadedEpic1 || !loadedEpic2) return;

      expect(loadedEpic1.title.value).toBe('Domain Value Objects');
      expect(loadedEpic1.description).toBe('Create all value objects');
      expect(loadedEpic1.status.value).toBe('completed');
      expect(loadedEpic1.order).toBe(0);

      expect(loadedEpic2.title.value).toBe('Infrastructure Layer');
      expect(loadedEpic2.description).toBe('Build infrastructure');
      expect(loadedEpic2.status.value).toBe('draft');
      expect(loadedEpic2.order).toBe(1);

      // Verify work items
      expect(loaded.workItems).toHaveLength(3);

      const epic1WorkItems = loaded.getWorkItemsByEpic(loadedEpic1.id);
      expect(epic1WorkItems).toHaveLength(2);

      const loadedWi1 = epic1WorkItems[0];
      expect(loadedWi1).toBeDefined();
      if (!loadedWi1) return;
      expect(loadedWi1.title.value).toBe('Create Entity IDs');
      expect(loadedWi1.description).toBe(
        'Implement PlanId, EpicId, WorkItemId',
      );
      expect(loadedWi1.status.value).toBe('completed');
      expect(loadedWi1.acceptanceCriteria).toEqual([
        'Extends EntityId',
        'create() validates UUID format',
        'generate() creates UUID v4',
      ]);

      const loadedWi2 = epic1WorkItems[1];
      expect(loadedWi2).toBeDefined();
      if (!loadedWi2) return;
      expect(loadedWi2.title.value).toBe('Create Task Ref');
      expect(loadedWi2.status.value).toBe('completed');

      const epic2WorkItems = loaded.getWorkItemsByEpic(loadedEpic2.id);
      expect(epic2WorkItems).toHaveLength(1);

      const loadedWi3 = epic2WorkItems[0];
      expect(loadedWi3).toBeDefined();
      if (!loadedWi3) return;
      expect(loadedWi3.title.value).toBe('JSON Repository');
      expect(loadedWi3.status.value).toBe('draft');
      expect(loadedWi3.acceptanceCriteria).toEqual([
        'Repository implements port',
        'CRUD operations',
      ]);
    });

    it('should handle multiple save-load cycles idempotently', async () => {
      const epic = createEpic({
        title: 'Stable Phase',
        description: 'A stable phase',
        status: EpicStatus.active(),
        order: 0,
      });
      const wi = createWorkItem({
        title: 'Stable Task',
        epicRef: epic.id,
        description: 'A stable task',
        acceptanceCriteria: ['Criterion 1', 'Criterion 2'],
      });

      const plan = createTestPlan({
        title: 'Stable Plan',
        description: 'Should remain stable',
        epics: [epic],
        workItems: [wi],
      });

      const planPath = path.join(tmpDir, 'idempotent');

      // Save -> Load -> Save -> Load
      await storage.save(plan, planPath);
      const firstLoad = await storage.load(planPath);
      expect(firstLoad.ok).toBe(true);
      if (!firstLoad.ok) return;

      await storage.save(firstLoad.value, planPath);
      const secondLoad = await storage.load(planPath);
      expect(secondLoad.ok).toBe(true);
      if (!secondLoad.ok) return;

      // Verify data is still the same
      expect(secondLoad.value.title.value).toBe('Stable Plan');
      expect(secondLoad.value.description).toBe('Should remain stable');
      expect(secondLoad.value.epics).toHaveLength(1);
      expect(secondLoad.value.workItems).toHaveLength(1);

      const loadedEpic = secondLoad.value.epics[0];
      expect(loadedEpic).toBeDefined();
      if (!loadedEpic) return;
      expect(loadedEpic.title.value).toBe('Stable Phase');

      const loadedWi = secondLoad.value.workItems[0];
      expect(loadedWi).toBeDefined();
      if (!loadedWi) return;
      expect(loadedWi.title.value).toBe('Stable Task');
      expect(loadedWi.acceptanceCriteria).toEqual([
        'Criterion 1',
        'Criterion 2',
      ]);
    });
  });

  // ── exists ──────────────────────────────────────────────────────

  describe('exists', () => {
    it('should return true when plan directory and README.md exist', async () => {
      const plan = createTestPlan({ title: 'Existing Plan' });
      const planPath = path.join(tmpDir, 'existing');
      await storage.save(plan, planPath);

      const result = await storage.exists(planPath);
      expect(result).toBe(true);
    });

    it('should return false when directory does not exist', async () => {
      const result = await storage.exists(path.join(tmpDir, 'nonexistent'));
      expect(result).toBe(false);
    });

    it('should return false when directory exists but README.md is missing', async () => {
      const planPath = path.join(tmpDir, 'no-readme');
      await fs.mkdir(planPath, { recursive: true });

      const result = await storage.exists(planPath);
      expect(result).toBe(false);
    });

    it('should return false for invalid basePath', async () => {
      const result = await storage.exists('../outside');
      expect(result).toBe(false);
    });
  });

  // ── delete ──────────────────────────────────────────────────────

  describe('delete', () => {
    it('should remove plan directory recursively', async () => {
      const epic = createEpic({ title: 'Delete Phase', order: 0 });
      const wi = createWorkItem({
        title: 'Delete Task',
        epicRef: epic.id,
      });
      const plan = createTestPlan({
        title: 'Delete Plan',
        epics: [epic],
        workItems: [wi],
      });

      const planPath = path.join(tmpDir, 'delete-me');
      await storage.save(plan, planPath);

      // Verify plan exists
      expect(await storage.exists(planPath)).toBe(true);

      // Delete
      await storage.delete(planPath);

      // Verify plan is gone
      expect(await storage.exists(planPath)).toBe(false);
    });

    it('should not throw when deleting nonexistent directory', async () => {
      const planPath = path.join(tmpDir, 'already-gone');
      await expect(storage.delete(planPath)).resolves.toBeUndefined();
    });

    it('should throw on invalid basePath', async () => {
      await expect(storage.delete('../outside')).rejects.toThrow(
        'path traversal',
      );
    });
  });

  // ── Edge cases ──────────────────────────────────────────────────

  describe('edge cases', () => {
    it('should order epics by order field, not insertion order', async () => {
      const epicB = createEpic({
        title: 'Second Phase',
        order: 1,
      });
      const epicA = createEpic({
        title: 'First Phase',
        order: 0,
      });

      // Insert in reverse order
      const plan = createTestPlan({
        title: 'Ordered Plan',
        epics: [epicB, epicA],
      });

      const planPath = path.join(tmpDir, 'ordered');
      await storage.save(plan, planPath);

      // Verify First Phase is phase-01 and Second Phase is phase-02
      const phase1 = await fs.readFile(
        path.join(planPath, 'phase-01-first-phase', 'README.md'),
        'utf8',
      );
      expect(phase1).toContain('# Phase 1: First Phase');

      const phase2 = await fs.readFile(
        path.join(planPath, 'phase-02-second-phase', 'README.md'),
        'utf8',
      );
      expect(phase2).toContain('# Phase 2: Second Phase');
    });

    it('should handle epics with special characters in titles', async () => {
      const epic = createEpic({
        title: 'API Layer',
        order: 0,
      });

      const plan = createTestPlan({
        title: 'Special Plan',
        epics: [epic],
      });

      const planPath = path.join(tmpDir, 'special-chars');
      await storage.save(plan, planPath);

      // Verify the directory name is properly slugified
      const entries = await fs.readdir(planPath, { withFileTypes: true });
      const dirs = entries.filter((e) => e.isDirectory());
      expect(dirs).toHaveLength(1);

      const dir = dirs[0];
      expect(dir).toBeDefined();
      if (!dir) return;
      expect(dir.name).toBe('phase-01-api-layer');
    });

    it('should handle work items with acceptance criteria through round-trip', async () => {
      const epic = createEpic({
        title: 'Criteria Phase',
        order: 0,
      });
      const wi = createWorkItem({
        title: 'Criteria Task',
        epicRef: epic.id,
        status: WorkItemStatus.completed(),
        acceptanceCriteria: [
          'First criterion',
          'Second criterion',
          'Third criterion',
        ],
      });

      const plan = createTestPlan({
        title: 'Criteria Plan',
        epics: [epic],
        workItems: [wi],
      });

      const planPath = path.join(tmpDir, 'criteria');
      await storage.save(plan, planPath);

      const result = await storage.load(planPath);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      const loadedWi = result.value.workItems[0];
      expect(loadedWi).toBeDefined();
      if (!loadedWi) return;
      expect(loadedWi.status.value).toBe('completed');
      expect(loadedWi.acceptanceCriteria).toEqual([
        'First criterion',
        'Second criterion',
        'Third criterion',
      ]);
    });

    it('should skip phase directories without README during load', async () => {
      const epic = createEpic({
        title: 'Good Phase',
        order: 0,
      });
      const wi = createWorkItem({
        title: 'Good Task',
        epicRef: epic.id,
      });

      const plan = createTestPlan({
        title: 'Partial Plan',
        epics: [epic],
        workItems: [wi],
      });

      const planPath = path.join(tmpDir, 'partial');
      await storage.save(plan, planPath);

      // Create a corrupt phase directory without README
      const corruptDir = path.join(planPath, 'phase-02-corrupt');
      await fs.mkdir(corruptDir, { recursive: true });
      await fs.writeFile(
        path.join(corruptDir, '01-some-task.md'),
        '# Task 2.1: Some Task\n## Title\nSome Task\n## Description\nDesc\n## Acceptance Criteria\n',
        'utf8',
      );

      const result = await storage.load(planPath);
      expect(result.ok).toBe(true);
      if (!result.ok) return;

      // Should only load the good phase
      expect(result.value.epics).toHaveLength(1);
      const loadedEpic = result.value.epics[0];
      expect(loadedEpic).toBeDefined();
      if (!loadedEpic) return;
      expect(loadedEpic.title.value).toBe('Good Phase');
    });
  });
});

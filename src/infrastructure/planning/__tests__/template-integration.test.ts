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
import { MarkdownPlanStorage } from '../local/markdown-plan-storage.js';
import { TemplateRegistry } from '../templates/template-registry.js';

describe('TemplateIntegration', () => {
  let registry: TemplateRegistry;
  let storage: MarkdownPlanStorage;
  let testDir: string;

  beforeEach(async () => {
    // Create temp directory in project root for path validation
    testDir = await fs.mkdtemp(
      path.join(process.cwd(), '.test-tmp-plans-integration-'),
    );
    registry = new TemplateRegistry();
    storage = new MarkdownPlanStorage(registry);
  });

  afterEach(async () => {
    // Clean up test directory
    try {
      await fs.rm(testDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('Scenario 1: Round-trip with execution-plan template', () => {
    it('should preserve work item metadata through save and load', async () => {
      // Create plan with work items containing metadata
      const epicTitleResult = PlanTitle.create('Test Epic');
      if (!epicTitleResult.ok) throw new Error('Failed to create epic title');

      const epic = Epic.create({
        id: EpicId.generate(),
        title: epicTitleResult.value,
        description: 'Epic with execution plan work items',
        status: EpicStatus.draft(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wiTitleResult = PlanTitle.create('Task 1');
      if (!wiTitleResult.ok)
        throw new Error('Failed to create work item title');

      const bodyResult = WorkItemBody.create('Implement the feature');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/domain/entity.ts', 'src/domain/entity.test.ts'],
        testCases: 'Unit tests for entity creation',
        additionalNotes: 'Use factory pattern',
        architectureNotes: 'Follow DDD principles',
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: wiTitleResult.value,
        description: 'Task description',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['AC1: Feature works', 'AC2: Tests pass'],
        body: bodyResult.value,
        metadata: metadataResult.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const planTitleResult = PlanTitle.create('Integration Test Plan');
      if (!planTitleResult.ok) throw new Error('Failed to create plan title');

      const originalPlan = Plan.create({
        id: PlanId.generate(),
        title: planTitleResult.value,
        description: 'Test plan for integration testing',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });

      // Save to markdown
      await storage.save(originalPlan, testDir);

      // Verify files exist
      const readmePath = path.join(testDir, 'README.md');
      const readmeExists = await fs
        .access(readmePath)
        .then(() => true)
        .catch(() => false);
      expect(readmeExists).toBe(true);

      // Load from markdown
      const loadResult = await storage.load(testDir);
      expect(loadResult.ok).toBe(true);
      if (!loadResult.ok) return;

      const loadedPlan = loadResult.value;

      // Verify plan structure preserved
      expect(loadedPlan.title.value).toBe('Integration Test Plan');
      expect(loadedPlan.epics).toHaveLength(1);
      expect(loadedPlan.workItems).toHaveLength(1);

      // Verify work item data preserved
      const loadedWorkItem = loadedPlan.workItems[0];
      expect(loadedWorkItem).toBeDefined();
      if (!loadedWorkItem) return;

      expect(loadedWorkItem.title.value).toBe('Task 1');
      expect(loadedWorkItem.body.content).toBe('Implement the feature');
      expect(loadedWorkItem.acceptanceCriteria).toEqual([
        'AC1: Feature works',
        'AC2: Tests pass',
      ]);

      // Verify metadata preserved
      expect(loadedWorkItem.metadata).toBeDefined();
      expect(loadedWorkItem.metadata?.templateType).toBe('execution-plan');

      const execData = loadedWorkItem.getExecutionPlanMetadata();
      expect(execData).toBeDefined();
      expect(execData?.files).toEqual([
        'src/domain/entity.ts',
        'src/domain/entity.test.ts',
      ]);
      expect(execData?.testCases).toBe('Unit tests for entity creation');
      expect(execData?.additionalNotes).toBe('Use factory pattern');
      expect(execData?.architectureNotes).toBe('Follow DDD principles');
    });
  });

  describe('Scenario 2: Round-trip with generic template', () => {
    it('should work with generic template format', async () => {
      // Create simple plan with generic template metadata
      const epicTitleResult = PlanTitle.create('Simple Epic');
      if (!epicTitleResult.ok) throw new Error('Failed to create epic title');

      const epic = Epic.create({
        id: EpicId.generate(),
        title: epicTitleResult.value,
        description: 'Simple epic description',
        status: EpicStatus.active(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wiTitleResult = PlanTitle.create('Simple Task');
      if (!wiTitleResult.ok)
        throw new Error('Failed to create work item title');

      const bodyResult = WorkItemBody.create('Task body content');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      // Create metadata with generic template type
      const metadataResult = WorkItemMetadata.create('generic', {});
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: wiTitleResult.value,
        description: 'Simple description',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['AC1'],
        body: bodyResult.value,
        metadata: metadataResult.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const planTitleResult = PlanTitle.create('Simple Plan');
      if (!planTitleResult.ok) throw new Error('Failed to create plan title');

      const originalPlan = Plan.create({
        id: PlanId.generate(),
        title: planTitleResult.value,
        description: 'Simple test plan',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });

      // Save and load
      await storage.save(originalPlan, testDir);
      const loadResult = await storage.load(testDir);

      expect(loadResult.ok).toBe(true);
      if (!loadResult.ok) return;

      const loadedPlan = loadResult.value;

      // Verify structure
      expect(loadedPlan.title.value).toBe('Simple Plan');
      expect(loadedPlan.workItems).toHaveLength(1);

      const loadedWorkItem = loadedPlan.workItems[0];
      expect(loadedWorkItem).toBeDefined();
      if (!loadedWorkItem) return;

      expect(loadedWorkItem.title.value).toBe('Simple Task');
      expect(loadedWorkItem.body.content).toBe('Task body content');
      expect(loadedWorkItem.metadata?.templateType).toBe('generic');
    });
  });

  describe('Scenario 3: Template fallback during load', () => {
    it('should try multiple templates when loading', async () => {
      // Create a plan with execution-plan template
      const epicTitleResult = PlanTitle.create('Fallback Epic');
      if (!epicTitleResult.ok) throw new Error('Failed to create epic title');

      const epic = Epic.create({
        id: EpicId.generate(),
        title: epicTitleResult.value,
        description: 'Epic with execution-plan work items',
        status: EpicStatus.draft(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wiTitleResult = PlanTitle.create('Task with Files');
      if (!wiTitleResult.ok)
        throw new Error('Failed to create work item title');

      const bodyResult = WorkItemBody.create('Task content');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/test.ts'],
      });
      if (!metadataResult.ok) throw new Error('Failed to create metadata');

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: wiTitleResult.value,
        description: 'Task description',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [],
        body: bodyResult.value,
        metadata: metadataResult.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const planTitleResult = PlanTitle.create('Fallback Test Plan');
      if (!planTitleResult.ok) throw new Error('Failed to create plan title');

      const originalPlan = Plan.create({
        id: PlanId.generate(),
        title: planTitleResult.value,
        description: 'Test fallback parsing',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });

      // Save with execution-plan template
      await storage.save(originalPlan, testDir);

      // Load should work (will try default execution-plan, which succeeds)
      const loadResult = await storage.load(testDir);

      expect(loadResult.ok).toBe(true);
      if (!loadResult.ok) return;

      const loadedPlan = loadResult.value;
      expect(loadedPlan.workItems).toHaveLength(1);

      const loadedWorkItem = loadedPlan.workItems[0];
      expect(loadedWorkItem).toBeDefined();
      if (!loadedWorkItem) return;

      // Should parse execution-plan format successfully
      expect(loadedWorkItem.title.value).toBe('Task with Files');
      const execData = loadedWorkItem.getExecutionPlanMetadata();
      expect(execData?.files).toEqual(['src/test.ts']);
    });
  });

  describe('Scenario 4: Multiple work items with different metadata', () => {
    it('should handle multiple work items with varied metadata', async () => {
      const epicTitleResult = PlanTitle.create('Complex Epic');
      if (!epicTitleResult.ok) throw new Error('Failed to create epic title');

      const epic = Epic.create({
        id: EpicId.generate(),
        title: epicTitleResult.value,
        description: 'Epic with varied work items',
        status: EpicStatus.draft(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Work item 1: Full execution-plan metadata
      const wi1TitleResult = PlanTitle.create('Task 1 Full');
      if (!wi1TitleResult.ok)
        throw new Error('Failed to create work item 1 title');

      const body1Result = WorkItemBody.create('Full metadata task');
      if (!body1Result.ok) throw new Error('Failed to create body 1');

      const metadata1Result = WorkItemMetadata.create('execution-plan', {
        files: ['src/file1.ts'],
        testCases: 'test1',
        additionalNotes: 'notes1',
        architectureNotes: 'arch1',
      });
      if (!metadata1Result.ok) throw new Error('Failed to create metadata 1');

      const workItem1 = WorkItem.create({
        id: WorkItemId.generate(),
        title: wi1TitleResult.value,
        description: 'Description 1',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['AC1'],
        body: body1Result.value,
        metadata: metadata1Result.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Work item 2: Partial execution-plan metadata
      const wi2TitleResult = PlanTitle.create('Task 2 Partial');
      if (!wi2TitleResult.ok)
        throw new Error('Failed to create work item 2 title');

      const body2Result = WorkItemBody.create('Partial metadata task');
      if (!body2Result.ok) throw new Error('Failed to create body 2');

      const metadata2Result = WorkItemMetadata.create('execution-plan', {
        files: ['src/file2.ts'],
      });
      if (!metadata2Result.ok) throw new Error('Failed to create metadata 2');

      const workItem2 = WorkItem.create({
        id: WorkItemId.generate(),
        title: wi2TitleResult.value,
        description: 'Description 2',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['AC2'],
        body: body2Result.value,
        metadata: metadata2Result.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Work item 3: No metadata
      const wi3TitleResult = PlanTitle.create('Task 3 Simple');
      if (!wi3TitleResult.ok)
        throw new Error('Failed to create work item 3 title');

      const body3Result = WorkItemBody.create('Simple task');
      if (!body3Result.ok) throw new Error('Failed to create body 3');

      const workItem3 = WorkItem.create({
        id: WorkItemId.generate(),
        title: wi3TitleResult.value,
        description: 'Description 3',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['AC3'],
        body: body3Result.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const planTitleResult = PlanTitle.create('Complex Plan');
      if (!planTitleResult.ok) throw new Error('Failed to create plan title');

      const originalPlan = Plan.create({
        id: PlanId.generate(),
        title: planTitleResult.value,
        description: 'Plan with varied work items',
        epics: [epic],
        workItems: [workItem1, workItem2, workItem3],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });

      // Save and load
      await storage.save(originalPlan, testDir);
      const loadResult = await storage.load(testDir);

      expect(loadResult.ok).toBe(true);
      if (!loadResult.ok) return;

      const loadedPlan = loadResult.value;
      expect(loadedPlan.workItems).toHaveLength(3);

      // Verify work item 1 (full metadata)
      const loaded1 = loadedPlan.workItems[0];
      expect(loaded1).toBeDefined();
      if (!loaded1) return;
      const exec1 = loaded1.getExecutionPlanMetadata();
      expect(exec1?.files).toEqual(['src/file1.ts']);
      expect(exec1?.testCases).toBe('test1');
      expect(exec1?.additionalNotes).toBe('notes1');
      expect(exec1?.architectureNotes).toBe('arch1');

      // Verify work item 2 (partial metadata)
      const loaded2 = loadedPlan.workItems[1];
      expect(loaded2).toBeDefined();
      if (!loaded2) return;
      const exec2 = loaded2.getExecutionPlanMetadata();
      expect(exec2?.files).toEqual(['src/file2.ts']);
      expect(exec2?.testCases).toBeUndefined();

      // Verify work item 3 (no metadata)
      const loaded3 = loadedPlan.workItems[2];
      expect(loaded3).toBeDefined();
      if (!loaded3) return;
      expect(loaded3.metadata).toBeUndefined();
    });
  });

  describe('Scenario 5: File system verification', () => {
    it('should create correct directory structure', async () => {
      const epicTitleResult = PlanTitle.create('FS Test Epic');
      if (!epicTitleResult.ok) throw new Error('Failed to create epic title');

      const epic = Epic.create({
        id: EpicId.generate(),
        title: epicTitleResult.value,
        description: 'Test file system structure',
        status: EpicStatus.draft(),
        order: 0,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const wiTitleResult = PlanTitle.create('FS Task');
      if (!wiTitleResult.ok)
        throw new Error('Failed to create work item title');

      const bodyResult = WorkItemBody.create('FS test task');
      if (!bodyResult.ok) throw new Error('Failed to create body');

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: wiTitleResult.value,
        description: 'FS description',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: epic.id,
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [],
        body: bodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const planTitleResult = PlanTitle.create('FS Test Plan');
      if (!planTitleResult.ok) throw new Error('Failed to create plan title');

      const plan = Plan.create({
        id: PlanId.generate(),
        title: planTitleResult.value,
        description: 'Plan for FS verification',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 0,
      });

      await storage.save(plan, testDir);

      // Verify root README
      const rootReadme = await fs.readFile(
        path.join(testDir, 'README.md'),
        'utf8',
      );
      expect(rootReadme).toContain('FS Test Plan');
      expect(rootReadme).toContain('Plan for FS verification');

      // Verify phase directory exists
      const entries = await fs.readdir(testDir, { withFileTypes: true });
      const phaseDirs = entries.filter(
        (e) => e.isDirectory() && e.name.startsWith('phase-01-'),
      );
      expect(phaseDirs).toHaveLength(1);

      const phaseDir = phaseDirs[0];
      expect(phaseDir).toBeDefined();
      if (!phaseDir) return;

      // Verify phase README
      const phaseReadme = await fs.readFile(
        path.join(testDir, phaseDir.name, 'README.md'),
        'utf8',
      );
      expect(phaseReadme).toContain('FS Test Epic');

      // Verify task file
      const taskEntries = await fs.readdir(path.join(testDir, phaseDir.name), {
        withFileTypes: true,
      });
      const taskFiles = taskEntries.filter(
        (e) => e.isFile() && e.name.match(/^01-.*\.md$/),
      );
      expect(taskFiles).toHaveLength(1);
    });
  });
});

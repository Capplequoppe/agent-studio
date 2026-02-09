import { describe, expect, it } from 'vitest';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemBody } from '../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../../domain/planning/work-item.entity.js';
import { GenericTemplateAdapter } from './generic-template.adapter.js';

describe('GenericTemplateAdapter', () => {
  const adapter = new GenericTemplateAdapter();

  describe('templateType', () => {
    it('should have correct template type', () => {
      expect(adapter.templateType).toBe('generic');
    });
  });

  describe('parseWorkItem', () => {
    it('should parse basic markdown with title, description, and acceptance criteria', () => {
      const content = `# 01 - Create user endpoint

**Status:** todo

## Description

Create a REST endpoint for user management.
This should support CRUD operations.

## Acceptance Criteria

- Endpoint responds to GET requests
- Endpoint validates input
- Endpoint returns proper status codes
`;

      const result = adapter.parseWorkItem(content);

      expect(result).not.toBeNull();
      expect(result?.taskNumber).toBe('01');
      expect(result?.title).toBe('Create user endpoint');
      expect(result?.description).toContain('Create a REST endpoint');
      expect(result?.body).toContain('Create a REST endpoint');
      expect(result?.status).toBe('todo');
      expect(result?.acceptanceCriteria).toEqual([
        'Endpoint responds to GET requests',
        'Endpoint validates input',
        'Endpoint returns proper status codes',
      ]);
    });

    it('should handle markdown without status field', () => {
      const content = `# 02 - Another task

## Description

Some description here.

## Acceptance Criteria

- Criteria one
`;

      const result = adapter.parseWorkItem(content);

      expect(result).not.toBeNull();
      expect(result?.taskNumber).toBe('02');
      expect(result?.status).toBe('todo');
    });

    it('should handle markdown without acceptance criteria', () => {
      const content = `# 03 - Simple task

**Status:** done

## Description

Just a simple description.
`;

      const result = adapter.parseWorkItem(content);

      expect(result).not.toBeNull();
      expect(result?.taskNumber).toBe('03');
      expect(result?.acceptanceCriteria).toEqual([]);
      expect(result?.status).toBe('done');
    });
  });

  describe('generateWorkItem', () => {
    it('should generate markdown from WorkItem', () => {
      const titleResult = PlanTitle.create('Create user endpoint');
      expect(titleResult.ok).toBe(true);
      if (!titleResult.ok) return;

      const bodyResult = WorkItemBody.create(
        'Create a REST endpoint for user management.\nThis should support CRUD operations.',
      );
      expect(bodyResult.ok).toBe(true);
      if (!bodyResult.ok) return;

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult.value,
        description: 'Short description',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [
          'Endpoint responds to GET requests',
          'Endpoint validates input',
          'Endpoint returns proper status codes',
        ],
        body: bodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = adapter.generateWorkItem(workItem, '1.1');

      expect(result).toContain('# 1.1 - Create user endpoint');
      expect(result).toContain('**Status:** draft');
      expect(result).toContain('## Description');
      expect(result).toContain('Create a REST endpoint');
      expect(result).toContain('## Acceptance Criteria');
      expect(result).toContain('- Endpoint responds to GET requests');
      expect(result).toContain('- Endpoint validates input');
      expect(result).toContain('- Endpoint returns proper status codes');
    });

    it('should handle WorkItem without acceptance criteria', () => {
      const titleResult = PlanTitle.create('Simple task');
      expect(titleResult.ok).toBe(true);
      if (!titleResult.ok) return;

      const bodyResult = WorkItemBody.create('Just a simple description.');
      expect(bodyResult.ok).toBe(true);
      if (!bodyResult.ok) return;

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult.value,
        description: 'Short description',
        status: WorkItemStatus.completed(),
        priority: WorkItemPriority.medium(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [],
        body: bodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = adapter.generateWorkItem(workItem, '2.1');

      expect(result).toContain('# 2.1 - Simple task');
      expect(result).toContain('**Status:** completed');
      expect(result).not.toContain('## Acceptance Criteria');
    });
  });

  describe('round-trip', () => {
    it('should preserve data through generate → parse → generate cycle', () => {
      const titleResult = PlanTitle.create('Test task');
      expect(titleResult.ok).toBe(true);
      if (!titleResult.ok) return;

      const bodyResult = WorkItemBody.create(
        'This is a test task description.\nWith multiple lines.',
      );
      expect(bodyResult.ok).toBe(true);
      if (!bodyResult.ok) return;

      const originalWorkItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult.value,
        description: 'Short description',
        status: WorkItemStatus.ready(),
        priority: WorkItemPriority.high(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['Criteria one', 'Criteria two'],
        body: bodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Generate markdown
      const markdown1 = adapter.generateWorkItem(originalWorkItem, '1.1');

      // Parse it back
      const parsed = adapter.parseWorkItem(markdown1);
      expect(parsed).not.toBeNull();
      if (!parsed) return;

      // Verify parsed data matches original
      expect(parsed.title).toBe(originalWorkItem.title.value);
      expect(parsed.body).toBe(originalWorkItem.body.content);
      expect(parsed.acceptanceCriteria).toEqual(
        originalWorkItem.acceptanceCriteria,
      );

      // Create a new WorkItem from parsed data
      const titleResult2 = PlanTitle.create(parsed.title);
      expect(titleResult2.ok).toBe(true);
      if (!titleResult2.ok) return;

      const bodyResult2 = WorkItemBody.create(parsed.body ?? '');
      expect(bodyResult2.ok).toBe(true);
      if (!bodyResult2.ok) return;

      const parsedWorkItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult2.value,
        description: 'Short description',
        status: WorkItemStatus.ready(),
        priority: WorkItemPriority.high(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [...parsed.acceptanceCriteria],
        body: bodyResult2.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Generate markdown again
      const markdown2 = adapter.generateWorkItem(parsedWorkItem, '1.1');

      // Compare key sections (not exact string match due to formatting)
      expect(markdown2).toContain(originalWorkItem.title.value);
      expect(markdown2).toContain(originalWorkItem.body.content);
      expect(markdown2).toContain('Criteria one');
      expect(markdown2).toContain('Criteria two');
    });
  });
});

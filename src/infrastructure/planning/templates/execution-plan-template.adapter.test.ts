import { describe, expect, it } from 'vitest';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemBody } from '../../../domain/planning/value-objects/work-item-body.vo.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemMetadata } from '../../../domain/planning/value-objects/work-item-metadata.vo.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../../domain/planning/work-item.entity.js';
import { ExecutionPlanTemplateAdapter } from './execution-plan-template.adapter.js';

describe('ExecutionPlanTemplateAdapter', () => {
  const adapter = new ExecutionPlanTemplateAdapter();

  describe('templateType', () => {
    it('should have correct template type', () => {
      expect(adapter.templateType).toBe('execution-plan');
    });
  });

  describe('parseWorkItem', () => {
    it('should parse execution plan format with all sections', () => {
      const content = `# Task 1.1: Create Entity IDs

## Title

Create Entity IDs

## Description

Implement PlanId, EpicId, and WorkItemId.

## Acceptance Criteria

- [ ] Extends EntityId<string>
- [ ] create() validates UUID format
- [ ] generate() creates UUID v4

## Files

- \`src/domain/plan-id.ts\`
- \`src/domain/epic-id.ts\`
- \`src/domain/work-item-id.ts\`

## Test Cases

Test ID validation and generation.

## Architecture Notes

Follow existing entity ID patterns.

## Additional Notes

Remember to export from index.ts
`;

      const result = adapter.parseWorkItem(content);

      expect(result).not.toBeNull();
      expect(result?.taskNumber).toBe('1.1');
      expect(result?.title).toBe('Create Entity IDs');
      expect(result?.description).toBe(
        'Implement PlanId, EpicId, and WorkItemId.',
      );
      expect(result?.status).toBe('Not Started');
      expect(result?.acceptanceCriteria).toEqual([
        'Extends EntityId<string>',
        'create() validates UUID format',
        'generate() creates UUID v4',
      ]);
      expect(result?.metadata).toBeDefined();
      expect(result?.metadata?.templateType).toBe('execution-plan');
      expect(result?.metadata?.data.files).toEqual([
        'src/domain/plan-id.ts',
        'src/domain/epic-id.ts',
        'src/domain/work-item-id.ts',
      ]);
      expect(result?.metadata?.data.testCases).toBe(
        'Test ID validation and generation.',
      );
      expect(result?.metadata?.data.architectureNotes).toBe(
        'Follow existing entity ID patterns.',
      );
      expect(result?.metadata?.data.additionalNotes).toBe(
        'Remember to export from index.ts',
      );
    });

    it('should detect Done status from fully checked criteria', () => {
      const content = `# Task 2.1: Build API

## Title

Build API

## Description

Build the API layer.

## Acceptance Criteria

- [x] Controller created
- [x] DTOs defined
`;

      const result = adapter.parseWorkItem(content);

      expect(result?.status).toBe('Done');
    });

    it('should detect In Progress status from partially checked criteria', () => {
      const content = `# Task 3.1: Setup

## Title

Setup

## Description

Setup infrastructure.

## Acceptance Criteria

- [x] Repository created
- [ ] Tests written
`;

      const result = adapter.parseWorkItem(content);

      expect(result?.status).toBe('In Progress');
    });

    it('should handle missing optional sections gracefully', () => {
      const content = `# Task 4.1: Simple Task

## Title

Simple Task

## Description

A simple task without extra sections.

## Acceptance Criteria

- [ ] Do the thing
`;

      const result = adapter.parseWorkItem(content);

      expect(result).not.toBeNull();
      expect(result?.title).toBe('Simple Task');
      expect(result?.description).toBe('A simple task without extra sections.');
      expect(result?.acceptanceCriteria).toEqual(['Do the thing']);
      expect(result?.metadata).toBeUndefined();
    });

    it('should handle files without backticks', () => {
      const content = `# Task 5.1: Create Files

## Title

Create Files

## Description

Create some files.

## Acceptance Criteria

- [ ] Files created

## Files

- src/domain/plan.ts
- src/domain/epic.ts
`;

      const result = adapter.parseWorkItem(content);

      expect(result?.metadata).toBeDefined();
      expect(result?.metadata?.data.files).toEqual([
        'src/domain/plan.ts',
        'src/domain/epic.ts',
      ]);
    });

    it('should handle fallback to heading title when Title section missing', () => {
      const content = `# Task 6.1: Fallback Title

## Description

Some description.

## Acceptance Criteria

- [ ] Something
`;

      const result = adapter.parseWorkItem(content);

      expect(result?.title).toBe('Fallback Title');
    });
  });

  describe('generateWorkItem', () => {
    it('should generate execution plan format with all sections', () => {
      const titleResult = PlanTitle.create('Create Entity IDs');
      expect(titleResult.ok).toBe(true);
      if (!titleResult.ok) return;

      const bodyResult = WorkItemBody.create(
        'Implement PlanId, EpicId, and WorkItemId.',
      );
      expect(bodyResult.ok).toBe(true);
      if (!bodyResult.ok) return;

      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: [
          'src/domain/plan-id.ts',
          'src/domain/epic-id.ts',
          'src/domain/work-item-id.ts',
        ],
        testCases: 'Test ID validation and generation.',
        architectureNotes: 'Follow existing entity ID patterns.',
        additionalNotes: 'Remember to export from index.ts',
      });
      expect(metadataResult.ok).toBe(true);
      if (!metadataResult.ok) return;

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult.value,
        description: 'Implement PlanId, EpicId, and WorkItemId.',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [
          'Extends EntityId<string>',
          'create() validates UUID format',
          'generate() creates UUID v4',
        ],
        body: bodyResult.value,
        metadata: metadataResult.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = adapter.generateWorkItem(workItem, '1.1');

      expect(result).toContain('# Task 1.1: Create Entity IDs');
      expect(result).toContain('## Title');
      expect(result).toContain('Create Entity IDs');
      expect(result).toContain('## Description');
      expect(result).toContain('Implement PlanId, EpicId, and WorkItemId.');
      expect(result).toContain('## Acceptance Criteria');
      expect(result).toContain('- [ ] Extends EntityId<string>');
      expect(result).toContain('- [ ] create() validates UUID format');
      expect(result).toContain('- [ ] generate() creates UUID v4');
      expect(result).toContain('## Files');
      expect(result).toContain('- `src/domain/plan-id.ts`');
      expect(result).toContain('- `src/domain/epic-id.ts`');
      expect(result).toContain('- `src/domain/work-item-id.ts`');
      expect(result).toContain('## Test Cases');
      expect(result).toContain('Test ID validation and generation.');
      expect(result).toContain('## Architecture Notes');
      expect(result).toContain('Follow existing entity ID patterns.');
      expect(result).toContain('## Additional Notes');
      expect(result).toContain('Remember to export from index.ts');
    });

    it('should mark criteria as checked when status is completed', () => {
      const titleResult = PlanTitle.create('Build API');
      expect(titleResult.ok).toBe(true);
      if (!titleResult.ok) return;

      const bodyResult = WorkItemBody.create('Build the API layer.');
      expect(bodyResult.ok).toBe(true);
      if (!bodyResult.ok) return;

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult.value,
        description: 'Build the API layer.',
        status: WorkItemStatus.completed(),
        priority: WorkItemPriority.medium(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['Controller created', 'DTOs defined'],
        body: bodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = adapter.generateWorkItem(workItem, '2.1');

      expect(result).toContain('- [x] Controller created');
      expect(result).toContain('- [x] DTOs defined');
    });

    it('should omit optional sections when not present', () => {
      const titleResult = PlanTitle.create('Simple Task');
      expect(titleResult.ok).toBe(true);
      if (!titleResult.ok) return;

      const bodyResult = WorkItemBody.create(
        'A simple task without extra sections.',
      );
      expect(bodyResult.ok).toBe(true);
      if (!bodyResult.ok) return;

      const workItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult.value,
        description: 'A simple task without extra sections.',
        status: WorkItemStatus.draft(),
        priority: WorkItemPriority.medium(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['Do the thing'],
        body: bodyResult.value,
        metadata: undefined,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      const result = adapter.generateWorkItem(workItem, '4.1');

      expect(result).not.toContain('## Files');
      expect(result).not.toContain('## Test Cases');
      expect(result).not.toContain('## Architecture Notes');
      expect(result).not.toContain('## Additional Notes');
    });
  });

  describe('round-trip', () => {
    it('should preserve data through generate → parse → generate cycle', () => {
      const titleResult = PlanTitle.create('Full Featured Task');
      expect(titleResult.ok).toBe(true);
      if (!titleResult.ok) return;

      const bodyResult = WorkItemBody.create('A task with all sections.');
      expect(bodyResult.ok).toBe(true);
      if (!bodyResult.ok) return;

      const metadataResult = WorkItemMetadata.create('execution-plan', {
        files: ['src/file1.ts', 'src/file2.ts'],
        testCases: 'Test the main functionality',
        architectureNotes: 'Depends on task 3.1',
        additionalNotes: 'Implementation notes',
      });
      expect(metadataResult.ok).toBe(true);
      if (!metadataResult.ok) return;

      const originalWorkItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult.value,
        description: 'A task with all sections.',
        status: WorkItemStatus.ready(),
        priority: WorkItemPriority.high(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: ['All sections present'],
        body: bodyResult.value,
        metadata: metadataResult.value,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Generate markdown
      const markdown1 = adapter.generateWorkItem(originalWorkItem, '5.1');

      // Parse it back
      const parsed = adapter.parseWorkItem(markdown1);
      expect(parsed).not.toBeNull();
      if (!parsed) return;

      // Verify parsed data matches original
      expect(parsed.title).toBe(originalWorkItem.title.value);
      expect(parsed.description).toBe(originalWorkItem.description);
      expect(parsed.acceptanceCriteria).toEqual(
        originalWorkItem.acceptanceCriteria,
      );
      expect(parsed.metadata?.data.files).toEqual([
        'src/file1.ts',
        'src/file2.ts',
      ]);
      expect(parsed.metadata?.data.testCases).toBe(
        'Test the main functionality',
      );
      expect(parsed.metadata?.data.architectureNotes).toBe(
        'Depends on task 3.1',
      );
      expect(parsed.metadata?.data.additionalNotes).toBe(
        'Implementation notes',
      );

      // Create a new WorkItem from parsed data
      const titleResult2 = PlanTitle.create(parsed.title);
      expect(titleResult2.ok).toBe(true);
      if (!titleResult2.ok) return;

      const bodyResult2 = WorkItemBody.create(parsed.body ?? '');
      expect(bodyResult2.ok).toBe(true);
      if (!bodyResult2.ok) return;

      let metadata: WorkItemMetadata | undefined;
      if (parsed.metadata) {
        const metadataResult2 = WorkItemMetadata.create(
          parsed.metadata.templateType,
          parsed.metadata.data,
        );
        if (!metadataResult2.ok) return;
        metadata = metadataResult2.value;
      }

      const parsedWorkItem = WorkItem.create({
        id: WorkItemId.generate(),
        title: titleResult2.value,
        description: parsed.description,
        status: WorkItemStatus.ready(),
        priority: WorkItemPriority.high(),
        epicRef: EpicId.generate(),
        taskRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        acceptanceCriteria: [...parsed.acceptanceCriteria],
        body: bodyResult2.value,
        metadata,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Generate markdown again
      const markdown2 = adapter.generateWorkItem(parsedWorkItem, '5.1');

      // Compare key sections
      expect(markdown2).toContain(originalWorkItem.title.value);
      expect(markdown2).toContain(originalWorkItem.description);
      expect(markdown2).toContain('All sections present');
      expect(markdown2).toContain('src/file1.ts');
      expect(markdown2).toContain('src/file2.ts');
      expect(markdown2).toContain('Test the main functionality');
      expect(markdown2).toContain('Depends on task 3.1');
      expect(markdown2).toContain('Implementation notes');
    });
  });
});

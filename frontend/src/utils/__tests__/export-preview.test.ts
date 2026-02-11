/**
 * Export Preview Utility Tests
 *
 * Test coverage:
 * - Directory structure generation
 * - Phase numbering and naming
 * - Work item file naming
 * - Epic sorting by order
 * - Work item filtering by epic
 * - File counting
 */

import { describe, expect, it } from 'vitest';
import type { Epic, Plan, WorkItem } from '../../api/types';
import { PlanStatus, WorkItemPriority, WorkItemStatus } from '../../api/types';
import { countExportFiles, generateExportPreview } from '../export-preview';

const mockPlan: Plan = {
  id: 'plan-1',
  title: 'My Test Plan',
  description: 'Test description',
  status: PlanStatus.Active,
  createdAt: new Date('2024-01-01'),
  updatedAt: new Date('2024-01-02'),
  version: 1,
};

const mockEpics: Epic[] = [
  {
    id: 'epic-1',
    planId: 'plan-1',
    title: 'Foundation',
    description: 'Setup',
    order: 1,
    createdAt: new Date('2024-01-01'),
    updatedAt: new Date('2024-01-01'),
  },
  {
    id: 'epic-2',
    planId: 'plan-1',
    title: 'Implementation',
    description: 'Build',
    order: 2,
    createdAt: new Date('2024-01-02'),
    updatedAt: new Date('2024-01-02'),
  },
];

const mockWorkItems: WorkItem[] = [
  {
    id: 'wi-1',
    planId: 'plan-1',
    epicId: 'epic-1',
    title: 'Setup Environment',
    status: WorkItemStatus.Completed,
    priority: WorkItemPriority.High,
    body: 'Setup dev environment',
    acceptanceCriteria: ['Dependencies installed'],
    createdAt: new Date('2024-01-01T10:00:00Z'),
    updatedAt: new Date('2024-01-01T10:00:00Z'),
  },
  {
    id: 'wi-2',
    planId: 'plan-1',
    epicId: 'epic-1',
    title: 'Configure Tools',
    status: WorkItemStatus.InProgress,
    priority: WorkItemPriority.Medium,
    body: 'Configure linting',
    acceptanceCriteria: ['Biome configured'],
    createdAt: new Date('2024-01-01T11:00:00Z'),
    updatedAt: new Date('2024-01-01T11:00:00Z'),
  },
  {
    id: 'wi-3',
    planId: 'plan-1',
    epicId: 'epic-2',
    title: 'Build API',
    status: WorkItemStatus.Draft,
    priority: WorkItemPriority.Critical,
    body: 'Implement REST API',
    acceptanceCriteria: ['Endpoints created'],
    createdAt: new Date('2024-01-02T10:00:00Z'),
    updatedAt: new Date('2024-01-02T10:00:00Z'),
  },
];

describe('generateExportPreview', () => {
  it('should generate basic directory structure', () => {
    const preview = generateExportPreview(mockPlan, mockEpics, mockWorkItems);

    expect(preview).toContain('my-test-plan/');
    expect(preview).toContain('  README.md');
  });

  it('should generate phase directories with correct numbering', () => {
    const preview = generateExportPreview(mockPlan, mockEpics, mockWorkItems);

    expect(preview).toContain('  phase-01-foundation/');
    expect(preview).toContain('  phase-02-implementation/');
  });

  it('should generate work item files with correct numbering', () => {
    const preview = generateExportPreview(mockPlan, mockEpics, mockWorkItems);

    expect(preview).toContain('    01-setup-environment.md');
    expect(preview).toContain('    02-configure-tools.md');
    expect(preview).toContain('    01-build-api.md');
  });

  it('should include phase README files', () => {
    const preview = generateExportPreview(mockPlan, mockEpics, mockWorkItems);

    // Each phase should have README.md
    const phaseReadmes = preview.match(/ {4}README\.md/g);
    expect(phaseReadmes).toHaveLength(2);
  });

  it('should sort epics by order', () => {
    // Create epics with reversed order
    const epic1 = mockEpics[0];
    const epic2 = mockEpics[1];
    if (!epic1 || !epic2) throw new Error('Missing epics');

    const unorderedEpics: Epic[] = [
      { ...epic2, order: 2 },
      { ...epic1, order: 1 },
    ];

    const preview = generateExportPreview(
      mockPlan,
      unorderedEpics,
      mockWorkItems,
    );

    // Foundation (order 1) should come before Implementation (order 2)
    const foundationIndex = preview.indexOf('phase-01-foundation');
    const implementationIndex = preview.indexOf('phase-02-implementation');

    expect(foundationIndex).toBeLessThan(implementationIndex);
  });

  it('should filter work items by epic', () => {
    const epic1 = mockEpics[0];
    if (!epic1) throw new Error('Missing epic');

    const preview = generateExportPreview(mockPlan, [epic1], mockWorkItems);

    // Should include work items from epic-1
    expect(preview).toContain('01-setup-environment.md');
    expect(preview).toContain('02-configure-tools.md');

    // Should NOT include work items from epic-2
    expect(preview).not.toContain('build-api.md');
  });

  it('should handle epic with no work items', () => {
    const emptyEpic: Epic = {
      id: 'epic-empty',
      planId: 'plan-1',
      title: 'Empty Phase',
      description: 'No work items',
      order: 3,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const preview = generateExportPreview(mockPlan, [emptyEpic], []);

    expect(preview).toContain('phase-01-empty-phase/');
    expect(preview).toContain('    README.md');
  });

  it('should handle plan with no epics', () => {
    const preview = generateExportPreview(mockPlan, [], []);

    expect(preview).toBe('my-test-plan/\n  README.md');
  });

  it('should slugify plan title', () => {
    const complexPlan: Plan = {
      ...mockPlan,
      title: 'Phase 1: Foundation & Setup!',
    };

    const preview = generateExportPreview(complexPlan, [], []);

    expect(preview).toContain('phase-1-foundation-setup/');
  });

  it('should slugify epic titles', () => {
    const complexEpics: Epic[] = [
      {
        id: 'epic-1',
        planId: 'plan-1',
        title: 'Phase 1: Setup & Config',
        description: 'Setup',
        order: 1,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const preview = generateExportPreview(mockPlan, complexEpics, []);

    expect(preview).toContain('phase-01-phase-1-setup-config/');
  });

  it('should slugify work item titles', () => {
    const complexWorkItems: WorkItem[] = [
      {
        id: 'wi-1',
        planId: 'plan-1',
        epicId: 'epic-1',
        title: 'Task #1: Setup (v2)',
        status: WorkItemStatus.Draft,
        priority: WorkItemPriority.High,
        body: 'Test',
        acceptanceCriteria: [],
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    ];

    const preview = generateExportPreview(
      mockPlan,
      mockEpics,
      complexWorkItems,
    );

    expect(preview).toContain('01-task-1-setup-v2.md');
  });

  it('should pad phase numbers with zeros', () => {
    // Create 12 epics to test padding
    const manyEpics: Epic[] = Array.from({ length: 12 }, (_, i) => ({
      id: `epic-${i + 1}`,
      planId: 'plan-1',
      title: `Epic ${i + 1}`,
      description: '',
      order: i + 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const preview = generateExportPreview(mockPlan, manyEpics, []);

    expect(preview).toContain('phase-01-epic-1/');
    expect(preview).toContain('phase-09-epic-9/');
    expect(preview).toContain('phase-10-epic-10/');
    expect(preview).toContain('phase-11-epic-11/');
    expect(preview).toContain('phase-12-epic-12/');
  });

  it('should pad work item numbers with zeros', () => {
    // Create 12 work items for one epic
    const manyWorkItems: WorkItem[] = Array.from({ length: 12 }, (_, i) => ({
      id: `wi-${i + 1}`,
      planId: 'plan-1',
      epicId: 'epic-1',
      title: `Work Item ${i + 1}`,
      status: WorkItemStatus.Draft,
      priority: WorkItemPriority.Medium,
      body: 'Test',
      acceptanceCriteria: [],
      createdAt: new Date(`2024-01-01T${String(i).padStart(2, '0')}:00:00Z`),
      updatedAt: new Date(`2024-01-01T${String(i).padStart(2, '0')}:00:00Z`),
    }));

    const preview = generateExportPreview(mockPlan, mockEpics, manyWorkItems);

    expect(preview).toContain('01-work-item-1.md');
    expect(preview).toContain('09-work-item-9.md');
    expect(preview).toContain('10-work-item-10.md');
    expect(preview).toContain('11-work-item-11.md');
    expect(preview).toContain('12-work-item-12.md');
  });

  it('should maintain correct indentation', () => {
    const preview = generateExportPreview(mockPlan, mockEpics, mockWorkItems);
    const lines = preview.split('\n');

    // Root directory (no indent)
    expect(lines[0]).toMatch(/^my-test-plan\/$/);

    // Root README (2 spaces)
    expect(lines[1]).toMatch(/^ {2}README\.md$/);

    // Phase directory (2 spaces)
    expect(lines.some((line) => /^ {2}phase-\d{2}-.+\/$/.test(line))).toBe(
      true,
    );

    // Work item file (4 spaces)
    expect(lines.some((line) => /^ {4}\d{2}-.+\.md$/.test(line))).toBe(true);

    // Phase README (4 spaces)
    expect(lines.some((line) => /^ {4}README\.md$/.test(line))).toBe(true);
  });
});

describe('countExportFiles', () => {
  it('should count root README and phase READMEs', () => {
    const count = countExportFiles(mockEpics);

    // 1 root README + 2 phase READMEs = 3
    expect(count).toBe(3);
  });

  it('should handle no epics', () => {
    const count = countExportFiles([]);

    // Only root README
    expect(count).toBe(1);
  });

  it('should count many epics', () => {
    const manyEpics: Epic[] = Array.from({ length: 10 }, (_, i) => ({
      id: `epic-${i + 1}`,
      planId: 'plan-1',
      title: `Epic ${i + 1}`,
      description: '',
      order: i + 1,
      createdAt: new Date(),
      updatedAt: new Date(),
    }));

    const count = countExportFiles(manyEpics);

    // 1 root README + 10 phase READMEs = 11
    expect(count).toBe(11);
  });
});

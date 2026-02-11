/**
 * Export Preview Utility
 *
 * Generates directory structure preview for markdown export.
 * Shows tree view of files that will be created in the ZIP.
 */

import type { Epic, Plan, WorkItem } from '../api/types';
import { slugify } from './slugify';

/**
 * Generate export directory structure preview
 *
 * Creates ASCII tree showing:
 * - Root directory (plan name)
 * - README.md (plan overview)
 * - Phase directories (one per epic)
 * - Work item files within phase directories
 * - Phase README.md files
 *
 * Example output:
 * ```
 * my-plan/
 *   README.md
 *   phase-01-foundation/
 *     01-setup.md
 *     02-config.md
 *     README.md
 *   phase-02-implementation/
 *     01-api.md
 *     README.md
 * ```
 */
export function generateExportPreview(
  plan: Plan,
  epics: Epic[],
  workItems: WorkItem[],
): string {
  const tree: string[] = [];

  // Root directory
  tree.push(`${slugify(plan.title)}/`);
  tree.push('  README.md');

  // Sort epics by order
  const sortedEpics = [...epics].sort((a, b) => a.order - b.order);

  // Add each epic as a phase directory
  for (const [index, epic] of sortedEpics.entries()) {
    const phaseNumber = String(index + 1).padStart(2, '0');
    const phaseDir = `phase-${phaseNumber}-${slugify(epic.title)}`;
    tree.push(`  ${phaseDir}/`);

    // Find work items for this epic
    const epicWorkItems = workItems
      .filter((wi) => wi.epicId === epic.id)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());

    // Add work item files
    for (const [wiIndex, workItem] of epicWorkItems.entries()) {
      const taskNumber = String(wiIndex + 1).padStart(2, '0');
      const fileName = `${taskNumber}-${slugify(workItem.title)}.md`;
      tree.push(`    ${fileName}`);
    }

    // Add phase README
    tree.push('    README.md');
  }

  return tree.join('\n');
}

/**
 * Count total files in export
 */
export function countExportFiles(epics: Epic[]): number {
  // 1 root README + (1 phase README per epic) + phase directories (not counted)
  return 1 + epics.length;
}

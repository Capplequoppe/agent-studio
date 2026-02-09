#!/usr/bin/env tsx
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * One-time migration script for existing plans in .data/plans.json
 * Migrates WorkItem structure from old format to body + metadata format
 *
 * Run with: tsx scripts/migrate-work-items-to-templates.ts
 */

interface SyncMetadataDto {
  lastSyncedAt: string | null;
  lastModifiedLocally: string | null;
  lastModifiedRemotely: string | null;
  remoteEtag: string | null;
}

interface RemoteRefDto {
  provider: string;
  projectId: string;
  remoteId: string;
  url: string | null;
}

interface LegacyWorkItemDto {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  epicRef: string;
  taskRef: string | null;
  remoteRef: RemoteRefDto | null;
  syncMetadata: SyncMetadataDto;
  acceptanceCriteria: string[];
  // Legacy fields (pre-template refactoring)
  files: string[] | null;
  testCases: string | null;
  additionalNotes: string | null;
  architectureNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface NewWorkItemDto {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  epicRef: string;
  taskRef: string | null;
  remoteRef: RemoteRefDto | null;
  syncMetadata: SyncMetadataDto;
  acceptanceCriteria: string[];
  // New fields
  body?: string;
  metadata?: {
    templateType: string;
    data: Record<string, unknown>;
  };
  // Keep legacy fields for backward compatibility
  files: string[] | null;
  testCases: string | null;
  additionalNotes: string | null;
  architectureNotes: string | null;
  createdAt: string;
  updatedAt: string;
}

interface PlanDto {
  id: string;
  title: string;
  description: string;
  epics: unknown[];
  workItems: (LegacyWorkItemDto | NewWorkItemDto)[];
  dependencies: unknown[];
  remoteRef: RemoteRefDto | null;
  syncMetadata: SyncMetadataDto;
  createdAt: string;
  updatedAt: string;
  version: number;
}

/**
 * Check if work item needs migration (lacks body field)
 */
function needsMigration(workItem: LegacyWorkItemDto | NewWorkItemDto): boolean {
  return !('body' in workItem) || workItem.body === undefined;
}

/**
 * Migrate a legacy work item to new format
 */
function migrateWorkItem(legacy: LegacyWorkItemDto): NewWorkItemDto {
  // Body field: use description as body
  const body = legacy.description;

  // Check if any execution-plan fields are present
  const hasExecutionPlanFields =
    (legacy.files && legacy.files.length > 0) ||
    legacy.testCases !== null ||
    legacy.additionalNotes !== null ||
    legacy.architectureNotes !== null;

  // Build metadata if execution-plan fields exist
  let metadata: { templateType: string; data: Record<string, unknown> } | undefined;

  if (hasExecutionPlanFields) {
    const data: Record<string, unknown> = {};

    if (legacy.files && legacy.files.length > 0) {
      data.files = legacy.files;
    }
    if (legacy.testCases) {
      data.testCases = legacy.testCases;
    }
    if (legacy.additionalNotes) {
      data.additionalNotes = legacy.additionalNotes;
    }
    if (legacy.architectureNotes) {
      data.architectureNotes = legacy.architectureNotes;
    }

    metadata = {
      templateType: 'execution-plan',
      data,
    };
  }

  // Build migrated work item (keep legacy fields for rollback safety)
  const migrated: NewWorkItemDto = {
    ...legacy,
    body,
    metadata,
  };

  return migrated;
}

/**
 * Main migration function
 */
function main() {
  const plansPath = join(process.cwd(), '.data', 'plans.json');

  console.log('Work Item Migration Script');
  console.log('==========================');
  console.log(`Target file: ${plansPath}\n`);

  // Read existing plans file
  let plansContent: string;
  try {
    plansContent = readFileSync(plansPath, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      console.log('No plans.json file found. Nothing to migrate.');
      process.exit(0);
    }
    throw error;
  }

  // Parse JSON
  let plans: PlanDto[];
  try {
    plans = JSON.parse(plansContent) as PlanDto[];
  } catch (error) {
    console.error('Failed to parse plans.json:', error);
    process.exit(1);
  }

  console.log(`Found ${plans.length} plan(s)\n`);

  // Track migration statistics
  let totalWorkItems = 0;
  let migratedWorkItems = 0;
  let alreadyMigrated = 0;

  // Migrate each plan's work items
  for (const plan of plans) {
    console.log(`Plan: ${plan.title} (${plan.id})`);

    for (let i = 0; i < plan.workItems.length; i++) {
      const workItem = plan.workItems[i];
      if (!workItem) continue;

      totalWorkItems++;

      if (needsMigration(workItem)) {
        const migrated = migrateWorkItem(workItem as LegacyWorkItemDto);
        plan.workItems[i] = migrated;
        migratedWorkItems++;
        console.log(`  ✓ Migrated: ${workItem.title}`);
      } else {
        alreadyMigrated++;
        console.log(`  - Already migrated: ${workItem.title}`);
      }
    }

    console.log('');
  }

  // Create backup before writing
  const backupPath = `${plansPath}.backup`;
  try {
    writeFileSync(backupPath, plansContent, 'utf8');
    console.log(`Backup created: ${backupPath}`);
  } catch (error) {
    console.error('Failed to create backup:', error);
    process.exit(1);
  }

  // Write migrated plans back to file
  try {
    writeFileSync(plansPath, JSON.stringify(plans, null, 2), 'utf8');
    console.log(`Migration written to: ${plansPath}\n`);
  } catch (error) {
    console.error('Failed to write migrated plans:', error);
    console.log('Backup is available at:', backupPath);
    process.exit(1);
  }

  // Print summary
  console.log('Migration Summary');
  console.log('=================');
  console.log(`Total work items:     ${totalWorkItems}`);
  console.log(`Migrated:            ${migratedWorkItems}`);
  console.log(`Already migrated:    ${alreadyMigrated}`);
  console.log('');

  if (migratedWorkItems > 0) {
    console.log('✓ Migration complete!');
    console.log('');
    console.log('Next steps:');
    console.log('1. Test the application to ensure everything works');
    console.log('2. If there are issues, restore from backup:');
    console.log(`   cp ${backupPath} ${plansPath}`);
  } else {
    console.log('No migration needed. All work items already use the new format.');
  }
}

// Run migration
main();

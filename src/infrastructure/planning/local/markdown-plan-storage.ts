import type { Dirent } from 'node:fs';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import type { LocalPlanStorage } from '../../../application/planning/local-plan-storage.js';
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
import {
  WorkItem,
  type WorkItemProps,
} from '../../../domain/planning/work-item.entity.js';
import {
  BusinessRuleError,
  type DomainError,
} from '../../../domain/shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../../domain/shared/result.js';
import type { TemplateRegistry } from '../templates/template-registry.js';
import {
  generatePhaseDirectoryName,
  generatePhaseReadme,
  generateRootReadme,
  generateTaskFileName,
  markdownToEpicStatus,
  markdownToWorkItemStatus,
  parsePhaseReadme,
  parseRootReadme,
} from './markdown-parser.js';

// ── Sensitive directory patterns ─────────────────────────────────────

const SENSITIVE_DIRECTORIES = [
  '.git',
  'node_modules',
  'src',
  'dist',
  '.env',
  '.ssh',
  '.aws',
  '.config',
];

// ── Path validation ──────────────────────────────────────────────────

export function validateBasePath(
  basePath: string,
): Result<string, DomainError> {
  // Reject paths containing path traversal
  if (basePath.includes('..')) {
    return err(
      new BusinessRuleError(
        'InvalidBasePath',
        'Base path must not contain path traversal sequences (..)',
      ),
    );
  }

  const normalized = path.resolve(basePath);
  const cwd = process.cwd();

  // Reject absolute paths outside project root
  if (!normalized.startsWith(cwd)) {
    return err(
      new BusinessRuleError(
        'InvalidBasePath',
        'Base path must be within the project root',
      ),
    );
  }

  // Reject paths pointing to sensitive directories
  const relativePath = path.relative(cwd, normalized);
  const segments = relativePath.split(path.sep);

  for (const segment of segments) {
    if (SENSITIVE_DIRECTORIES.includes(segment)) {
      return err(
        new BusinessRuleError(
          'InvalidBasePath',
          `Base path must not point to sensitive directory: ${segment}`,
        ),
      );
    }
  }

  return ok(normalized);
}

// ── Phase directory pattern matching ─────────────────────────────────

const PHASE_DIR_PATTERN = /^phase-(\d+)-/;
const TASK_FILE_PATTERN = /^(\d+)-.*\.md$/;

// ── MarkdownPlanStorage ──────────────────────────────────────────────

export class MarkdownPlanStorage implements LocalPlanStorage {
  constructor(private readonly templateRegistry: TemplateRegistry) {}

  async save(plan: Plan, basePath: string): Promise<void> {
    const validationResult = validateBasePath(basePath);
    if (!validationResult.ok) {
      throw validationResult.error;
    }
    const resolvedPath = validationResult.value;

    // Ensure base directory exists
    await fs.mkdir(resolvedPath, { recursive: true });

    // Write root README.md
    const rootReadme = generateRootReadme(plan);
    await fs.writeFile(
      path.join(resolvedPath, 'README.md'),
      rootReadme,
      'utf8',
    );

    // Sort epics by order for consistent phase numbering
    const sortedEpics = [...plan.epics].sort((a, b) => a.order - b.order);

    // Track which phase directories and task files we create,
    // so we can clean up old ones that no longer exist
    const currentPhaseDirs = new Set<string>();
    const currentTaskFiles = new Map<string, Set<string>>();

    for (let i = 0; i < sortedEpics.length; i++) {
      const epic = sortedEpics[i];
      if (!epic) continue;

      const phaseNumber = i + 1;
      const workItems = plan.getWorkItemsByEpic(epic.id);
      const phaseDirName = generatePhaseDirectoryName(
        phaseNumber,
        epic.title.value,
      );
      const phaseDirPath = path.join(resolvedPath, phaseDirName);

      currentPhaseDirs.add(phaseDirName);

      // Ensure phase directory exists
      await fs.mkdir(phaseDirPath, { recursive: true });

      // Write phase README.md
      const phaseReadme = generatePhaseReadme(epic, phaseNumber, workItems);
      await fs.writeFile(
        path.join(phaseDirPath, 'README.md'),
        phaseReadme,
        'utf8',
      );

      // Track task files for this phase
      const taskFileNames = new Set<string>();
      currentTaskFiles.set(phaseDirName, taskFileNames);

      // Write task files using template adapter
      for (let j = 0; j < workItems.length; j++) {
        const workItem = workItems[j];
        if (!workItem) continue;

        const taskNumber = `${phaseNumber}.${j + 1}`;
        const taskFileName = generateTaskFileName(j + 1, workItem.title.value);

        // Determine template type from work item metadata
        const templateType =
          workItem.metadata?.templateType ?? 'execution-plan';
        const template = this.templateRegistry.getTemplate(templateType);
        const taskFileContent = template.generateWorkItem(workItem, taskNumber);

        taskFileNames.add(taskFileName);

        await fs.writeFile(
          path.join(phaseDirPath, taskFileName),
          taskFileContent,
          'utf8',
        );
      }
    }

    // Clean up old phase directories and task files
    await this.cleanupOldFiles(
      resolvedPath,
      currentPhaseDirs,
      currentTaskFiles,
    );
  }

  async load(basePath: string): Promise<Result<Plan, DomainError>> {
    const validationResult = validateBasePath(basePath);
    if (!validationResult.ok) {
      return validationResult;
    }
    const resolvedPath = validationResult.value;

    // Check if directory and README.md exist
    const readmePath = path.join(resolvedPath, 'README.md');
    try {
      await fs.access(readmePath);
    } catch {
      return err(
        new BusinessRuleError(
          'PlanNotFound',
          `Plan not found at path: ${basePath}`,
        ),
      );
    }

    // Parse root README
    const rootContent = await fs.readFile(readmePath, 'utf8');
    const parsedRoot = parseRootReadme(rootContent);

    // Create PlanTitle
    const titleResult = PlanTitle.create(parsedRoot.title);
    if (!titleResult.ok) {
      return titleResult;
    }

    // Find and sort phase directories
    const entries = await fs.readdir(resolvedPath, { withFileTypes: true });
    const phaseDirs = entries
      .filter(
        (entry) => entry.isDirectory() && PHASE_DIR_PATTERN.test(entry.name),
      )
      .sort((a, b) => {
        const aMatch = PHASE_DIR_PATTERN.exec(a.name);
        const bMatch = PHASE_DIR_PATTERN.exec(b.name);
        const aNum = aMatch?.[1] ? Number.parseInt(aMatch[1], 10) : 0;
        const bNum = bMatch?.[1] ? Number.parseInt(bMatch[1], 10) : 0;
        return aNum - bNum;
      });

    const epics: Epic[] = [];
    const workItems: WorkItem[] = [];

    for (const phaseDir of phaseDirs) {
      const phaseDirPath = path.join(resolvedPath, phaseDir.name);
      const phaseReadmePath = path.join(phaseDirPath, 'README.md');

      // Read and parse phase README
      let phaseContent: string;
      try {
        phaseContent = await fs.readFile(phaseReadmePath, 'utf8');
      } catch {
        continue; // Skip phases without README
      }

      const parsedPhase = parsePhaseReadme(phaseContent);

      // Create Epic
      const epicTitleResult = PlanTitle.create(parsedPhase.title);
      if (!epicTitleResult.ok) {
        return epicTitleResult;
      }

      const epicStatusResult = EpicStatus.create(
        markdownToEpicStatus(parsedPhase.status),
      );
      if (!epicStatusResult.ok) {
        return epicStatusResult;
      }

      const epicId = EpicId.generate();
      const epic = Epic.create({
        id: epicId,
        title: epicTitleResult.value,
        description: parsedPhase.description,
        status: epicStatusResult.value,
        order: parsedPhase.phaseNumber - 1,
        parentEpicRef: undefined,
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      epics.push(epic);

      // Find and parse task files in phase directory
      const phaseEntries = await fs.readdir(phaseDirPath, {
        withFileTypes: true,
      });
      const taskFiles = phaseEntries
        .filter(
          (entry) =>
            entry.isFile() &&
            TASK_FILE_PATTERN.test(entry.name) &&
            entry.name !== 'README.md',
        )
        .sort((a, b) => {
          const aMatch = TASK_FILE_PATTERN.exec(a.name);
          const bMatch = TASK_FILE_PATTERN.exec(b.name);
          const aNum = aMatch?.[1] ? Number.parseInt(aMatch[1], 10) : 0;
          const bNum = bMatch?.[1] ? Number.parseInt(bMatch[1], 10) : 0;
          return aNum - bNum;
        });

      for (const taskFile of taskFiles) {
        const taskFilePath = path.join(phaseDirPath, taskFile.name);
        const taskContent = await fs.readFile(taskFilePath, 'utf8');

        // Try default template first (execution-plan), fall back to generic
        const defaultTemplate = this.templateRegistry.getTemplate();
        let parsedTask = defaultTemplate.parseWorkItem(taskContent);

        // If default template fails, try other registered templates
        if (!parsedTask) {
          const registeredTemplates =
            this.templateRegistry.getRegisteredTemplates();
          for (const templateType of registeredTemplates) {
            if (templateType === defaultTemplate.templateType) continue;
            const template = this.templateRegistry.getTemplate(templateType);
            parsedTask = template.parseWorkItem(taskContent);
            if (parsedTask) break;
          }
        }

        // If all templates fail, skip this task file
        if (!parsedTask) {
          continue;
        }

        const workItemTitleResult = PlanTitle.create(parsedTask.title);
        if (!workItemTitleResult.ok) {
          return workItemTitleResult;
        }

        const workItemStatusResult = WorkItemStatus.create(
          markdownToWorkItemStatus(parsedTask.status),
        );
        if (!workItemStatusResult.ok) {
          return workItemStatusResult;
        }

        // Create body VO
        const bodyResult = WorkItemBody.create(parsedTask.body ?? '');
        if (!bodyResult.ok) {
          return bodyResult;
        }

        // Create metadata VO if present
        let metadata: WorkItemMetadata | undefined;
        if (parsedTask.metadata) {
          const metadataResult = WorkItemMetadata.create(
            parsedTask.metadata.templateType,
            parsedTask.metadata.data,
          );
          if (!metadataResult.ok) {
            return metadataResult;
          }
          metadata = metadataResult.value;
        }

        const workItemProps: WorkItemProps = {
          id: WorkItemId.generate(),
          title: workItemTitleResult.value,
          description: parsedTask.description,
          status: workItemStatusResult.value,
          priority: WorkItemPriority.medium(),
          epicRef: epicId,
          taskRef: undefined,
          remoteRef: undefined,
          syncMetadata: SyncMetadata.empty(),
          acceptanceCriteria: [...parsedTask.acceptanceCriteria],
          body: bodyResult.value,
          metadata,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        const workItem = WorkItem.create(workItemProps);
        workItems.push(workItem);
      }
    }

    const plan = Plan.create({
      id: PlanId.generate(),
      title: titleResult.value,
      description: parsedRoot.description,
      epics,
      workItems,
      dependencies: [],
      remoteRef: undefined,
      syncMetadata: SyncMetadata.empty(),
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 0,
    });

    return ok(plan);
  }

  async exists(basePath: string): Promise<boolean> {
    const validationResult = validateBasePath(basePath);
    if (!validationResult.ok) {
      return false;
    }
    const resolvedPath = validationResult.value;

    try {
      const dirStat = await fs.stat(resolvedPath);
      if (!dirStat.isDirectory()) return false;

      await fs.access(path.join(resolvedPath, 'README.md'));
      return true;
    } catch {
      return false;
    }
  }

  async delete(basePath: string): Promise<void> {
    const validationResult = validateBasePath(basePath);
    if (!validationResult.ok) {
      throw validationResult.error;
    }
    const resolvedPath = validationResult.value;

    await fs.rm(resolvedPath, { recursive: true, force: true });
  }

  // ── Private helpers ──────────────────────────────────────────────

  private async cleanupOldFiles(
    resolvedPath: string,
    currentPhaseDirs: Set<string>,
    currentTaskFiles: Map<string, Set<string>>,
  ): Promise<void> {
    const entries = await fs.readdir(resolvedPath, { withFileTypes: true });

    // Clean up old phase directories
    for (const entry of entries) {
      if (entry.isDirectory() && PHASE_DIR_PATTERN.test(entry.name)) {
        if (!currentPhaseDirs.has(entry.name)) {
          // This phase directory is no longer in the plan -- remove it
          await fs.rm(path.join(resolvedPath, entry.name), {
            recursive: true,
            force: true,
          });
        }
      }
    }

    // Clean up old task files within current phase directories
    for (const [phaseDirName, taskFileNames] of currentTaskFiles) {
      const phaseDirPath = path.join(resolvedPath, phaseDirName);
      let phaseEntries: Dirent[];
      try {
        phaseEntries = await fs.readdir(phaseDirPath, { withFileTypes: true });
      } catch {
        continue;
      }

      for (const entry of phaseEntries) {
        if (
          entry.isFile() &&
          entry.name !== 'README.md' &&
          TASK_FILE_PATTERN.test(entry.name) &&
          !taskFileNames.has(entry.name)
        ) {
          // This task file is no longer in the plan -- remove it
          await fs.rm(path.join(phaseDirPath, entry.name));
        }
      }
    }
  }
}

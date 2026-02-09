import type {
  EpicRemoteData,
  RemotePlanProvider,
  WorkItemRemoteData,
} from '../../../application/planning/remote-plan-provider.js';
import type { Epic } from '../../../domain/planning/epic.entity.js';
import type { Plan } from '../../../domain/planning/plan.aggregate.js';
import type { EpicStatusType } from '../../../domain/planning/value-objects/epic-status.js';
import type { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import {
  type RemoteProviderType,
  RemoteRef,
} from '../../../domain/planning/value-objects/remote-ref.js';
import type { WorkItemPriorityType } from '../../../domain/planning/value-objects/work-item-priority.js';
import type { WorkItemStatusType } from '../../../domain/planning/value-objects/work-item-status.js';
import type { WorkItem } from '../../../domain/planning/work-item.entity.js';
import {
  BusinessRuleError,
  type DomainError,
} from '../../../domain/shared/errors/domain-errors.js';
import { err, ok, type Result } from '../../../domain/shared/result.js';
import type { RemoteProviderConfigService } from '../../config/remote-provider.config.js';
import type { HttpClient, HttpResponse } from './http-client.util.js';

// ── GitLab API types ─────────────────────────────────────────────

interface GitLabMilestone {
  id: number;
  iid: number;
  title: string;
  description: string;
  state: 'active' | 'closed';
  web_url: string;
}

interface GitLabIssue {
  id: number;
  iid: number;
  title: string;
  description: string;
  state: 'opened' | 'closed';
  labels: string[];
  milestone: GitLabMilestone | null;
  web_url: string;
}

// ── Status/priority mappings ─────────────────────────────────────

function epicStatusToGitLab(status: EpicStatusType): 'active' | 'closed' {
  switch (status) {
    case 'draft':
    case 'active':
      return 'active';
    case 'completed':
    case 'cancelled':
      return 'closed';
  }
}

function gitLabStateToEpicStatus(state: 'active' | 'closed'): string {
  return state === 'active' ? 'active' : 'completed';
}

function workItemStatusToGitLab(
  status: WorkItemStatusType,
): 'opened' | 'closed' {
  switch (status) {
    case 'draft':
    case 'ready':
    case 'in_progress':
    case 'blocked':
    case 'failed':
      return 'opened';
    case 'completed':
    case 'cancelled':
      return 'closed';
  }
}

function workItemStatusToLabel(status: WorkItemStatusType): string {
  return `status::${status}`;
}

function labelToWorkItemStatus(labels: string[]): string {
  for (const label of labels) {
    if (label.startsWith('status::')) {
      return label.replace('status::', '');
    }
  }
  return 'draft';
}

function workItemPriorityToLabel(priority: WorkItemPriorityType): string {
  return `priority::${priority}`;
}

function labelToWorkItemPriority(labels: string[]): string {
  for (const label of labels) {
    if (label.startsWith('priority::')) {
      return label.replace('priority::', '');
    }
  }
  return 'medium';
}

function extractAcceptanceCriteria(description: string): string[] {
  const criteria: string[] = [];
  const lines = description.split('\n');
  let inAcSection = false;

  for (const line of lines) {
    if (line.trim().toLowerCase().startsWith('## acceptance criteria')) {
      inAcSection = true;
      continue;
    }
    if (inAcSection && line.trim().startsWith('## ')) {
      break;
    }
    if (inAcSection && line.trim().startsWith('- ')) {
      criteria.push(
        line
          .trim()
          .replace(/^- \[[ x]\] /, '')
          .replace(/^- /, ''),
      );
    }
  }

  return criteria;
}

function buildDescriptionWithAcceptanceCriteria(
  description: string,
  acceptanceCriteria: readonly string[],
): string {
  if (acceptanceCriteria.length === 0) {
    return description;
  }

  const acSection = acceptanceCriteria.map((c) => `- [ ] ${c}`).join('\n');

  return `${description}\n\n## Acceptance Criteria\n${acSection}`;
}

// ── Provider implementation ──────────────────────────────────────

export class GitLabPlanProvider implements RemotePlanProvider {
  readonly providerType: RemoteProviderType = 'gitlab';

  private readonly _baseUrl: string;
  private readonly _token: string;
  private readonly _httpClient: HttpClient;

  constructor(config: RemoteProviderConfigService, httpClient: HttpClient) {
    const token = config.gitlab.token;
    if (!token) {
      throw new Error('GitLab token is required');
    }
    this._token = token;
    this._baseUrl = config.gitlab.baseUrl;
    this._httpClient = httpClient;
  }

  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      'PRIVATE-TOKEN': this._token,
    };
  }

  private apiUrl(projectId: string, ...segments: string[]): string {
    const encoded = encodeURIComponent(projectId);
    return `${this._baseUrl}/api/v4/projects/${encoded}/${segments.join('/')}`;
  }

  // ── publishEpic ────────────────────────────────────────────────

  async publishEpic(
    epic: Epic,
    projectId: string,
  ): Promise<Result<RemoteRef, BusinessRuleError>> {
    const existingRef = epic.remoteRef;

    if (existingRef && existingRef.provider === 'gitlab') {
      // Update existing milestone
      const url = this.apiUrl(projectId, 'milestones', existingRef.remoteId);
      const result = await this._httpClient.put<GitLabMilestone>(
        url,
        this.headers(),
        {
          title: epic.title.value,
          description: epic.description,
          state_event:
            epicStatusToGitLab(epic.status.value) === 'closed'
              ? 'close'
              : 'activate',
        },
      );

      if (!result.ok) {
        return err(result.error);
      }

      return this.createRemoteRef(projectId, result.value);
    }

    // Create new milestone
    const url = this.apiUrl(projectId, 'milestones');
    const result = await this._httpClient.post<GitLabMilestone>(
      url,
      this.headers(),
      {
        title: epic.title.value,
        description: epic.description,
      },
    );

    if (!result.ok) {
      return err(result.error);
    }

    return this.createRemoteRef(projectId, result.value);
  }

  // ── pullEpic ───────────────────────────────────────────────────

  async pullEpic(
    remoteRef: RemoteRef,
  ): Promise<Result<EpicRemoteData, BusinessRuleError>> {
    const url = this.apiUrl(
      remoteRef.projectId,
      'milestones',
      remoteRef.remoteId,
    );
    const result = await this._httpClient.get<GitLabMilestone>(
      url,
      this.headers(),
    );

    if (!result.ok) {
      return err(result.error);
    }

    const milestone = result.value.data;

    return ok({
      title: milestone.title,
      description: milestone.description,
      status: gitLabStateToEpicStatus(milestone.state),
      remoteRef,
    });
  }

  // ── publishWorkItem ────────────────────────────────────────────

  async publishWorkItem(
    workItem: WorkItem,
    projectId: string,
    epicRemoteRef?: RemoteRef,
  ): Promise<Result<RemoteRef, BusinessRuleError>> {
    const labels = [
      workItemStatusToLabel(workItem.status.value),
      workItemPriorityToLabel(workItem.priority.value),
    ];

    const description = buildDescriptionWithAcceptanceCriteria(
      workItem.description,
      workItem.acceptanceCriteria,
    );

    const existingRef = workItem.remoteRef;

    if (existingRef && existingRef.provider === 'gitlab') {
      // Update existing issue
      const url = this.apiUrl(projectId, 'issues', existingRef.remoteId);

      interface UpdateBody {
        title: string;
        description: string;
        labels: string;
        state_event: 'close' | 'reopen';
        milestone_id?: number;
      }

      const body: UpdateBody = {
        title: workItem.title.value,
        description,
        labels: labels.join(','),
        state_event:
          workItemStatusToGitLab(workItem.status.value) === 'closed'
            ? 'close'
            : 'reopen',
      };

      if (epicRemoteRef) {
        body.milestone_id = Number.parseInt(epicRemoteRef.remoteId, 10);
      }

      const result = await this._httpClient.put<GitLabIssue>(
        url,
        this.headers(),
        body,
      );

      if (!result.ok) {
        return err(result.error);
      }

      return this.createIssueRemoteRef(projectId, result.value);
    }

    // Create new issue
    interface CreateBody {
      title: string;
      description: string;
      labels: string;
      milestone_id?: number;
    }

    const body: CreateBody = {
      title: workItem.title.value,
      description,
      labels: labels.join(','),
    };

    if (epicRemoteRef) {
      body.milestone_id = Number.parseInt(epicRemoteRef.remoteId, 10);
    }

    const url = this.apiUrl(projectId, 'issues');
    const result = await this._httpClient.post<GitLabIssue>(
      url,
      this.headers(),
      body,
    );

    if (!result.ok) {
      return err(result.error);
    }

    return this.createIssueRemoteRef(projectId, result.value);
  }

  // ── pullWorkItem ───────────────────────────────────────────────

  async pullWorkItem(
    remoteRef: RemoteRef,
  ): Promise<Result<WorkItemRemoteData, BusinessRuleError>> {
    const url = this.apiUrl(remoteRef.projectId, 'issues', remoteRef.remoteId);
    const result = await this._httpClient.get<GitLabIssue>(url, this.headers());

    if (!result.ok) {
      return err(result.error);
    }

    const issue = result.value.data;

    return ok({
      title: issue.title,
      description: issue.description,
      status: labelToWorkItemStatus(issue.labels),
      priority: labelToWorkItemPriority(issue.labels),
      acceptanceCriteria: extractAcceptanceCriteria(issue.description),
      remoteRef,
    });
  }

  // ── updateWorkItemStatus ───────────────────────────────────────

  async updateWorkItemStatus(
    remoteRef: RemoteRef,
    status: WorkItemStatusType,
  ): Promise<Result<void, BusinessRuleError>> {
    const url = this.apiUrl(remoteRef.projectId, 'issues', remoteRef.remoteId);

    // First fetch current labels to preserve non-status labels
    const getResult = await this._httpClient.get<GitLabIssue>(
      url,
      this.headers(),
    );

    if (!getResult.ok) {
      return err(getResult.error);
    }

    const existingLabels = getResult.value.data.labels.filter(
      (l) => !l.startsWith('status::'),
    );
    const newLabels = [...existingLabels, workItemStatusToLabel(status)];

    const result = await this._httpClient.put<GitLabIssue>(
      url,
      this.headers(),
      {
        labels: newLabels.join(','),
        state_event:
          workItemStatusToGitLab(status) === 'closed' ? 'close' : 'reopen',
      },
    );

    if (!result.ok) {
      return err(result.error);
    }

    return ok(undefined);
  }

  async updateWorkItemLabels(
    remoteRef: RemoteRef,
    labelsToAdd: string[],
    labelsToRemove: string[],
  ): Promise<Result<void, BusinessRuleError>> {
    const url = this.apiUrl(remoteRef.projectId, 'issues', remoteRef.remoteId);

    // Fetch current labels
    const getResult = await this._httpClient.get<GitLabIssue>(
      url,
      this.headers(),
    );

    if (!getResult.ok) {
      return err(getResult.error);
    }

    // Calculate new labels: current + add - remove
    let newLabels = [...getResult.value.data.labels];

    // Remove labels
    for (const labelToRemove of labelsToRemove) {
      newLabels = newLabels.filter((l) => l !== labelToRemove);
    }

    // Add labels (avoid duplicates)
    for (const labelToAdd of labelsToAdd) {
      if (!newLabels.includes(labelToAdd)) {
        newLabels.push(labelToAdd);
      }
    }

    // Update labels on remote
    const result = await this._httpClient.put<GitLabIssue>(
      url,
      this.headers(),
      {
        labels: newLabels.join(','),
      },
    );

    if (!result.ok) {
      return err(result.error);
    }

    return ok(undefined);
  }

  // ── publishPlan ────────────────────────────────────────────────

  async publishPlan(
    plan: Plan,
    projectId: string,
  ): Promise<Result<Plan, DomainError>> {
    // Publish all epics first to get milestone IDs
    const epicRefMap = new Map<string, RemoteRef>();
    let currentPlan = plan;

    for (const epic of plan.epics) {
      const result = await this.publishEpic(epic, projectId);
      if (!result.ok) {
        return err(result.error);
      }

      epicRefMap.set(epic.id.value, result.value);

      const updateResult = currentPlan.updateEpic(epic.id, (e) =>
        ok(e.linkRemote(result.value)),
      );
      if (!updateResult.ok) {
        return err(updateResult.error);
      }
      currentPlan = updateResult.value;
    }

    // Publish all work items
    for (const workItem of plan.workItems) {
      const epicRef = epicRefMap.get(workItem.epicRef.value);

      const result = await this.publishWorkItem(workItem, projectId, epicRef);
      if (!result.ok) {
        return err(result.error);
      }

      const updateResult = currentPlan.updateWorkItem(workItem.id, (w) =>
        ok(w.linkRemote(result.value)),
      );
      if (!updateResult.ok) {
        return err(updateResult.error);
      }
      currentPlan = updateResult.value;
    }

    // Link plan itself
    const planRefResult = RemoteRef.create(
      'gitlab',
      projectId,
      projectId,
      `${this._baseUrl}/${projectId}`,
    );

    if (!planRefResult.ok) {
      return err(
        new BusinessRuleError(
          'InvalidRemoteRef',
          `Failed to create remote ref for plan: ${planRefResult.error.message}`,
        ),
      );
    }

    return ok(currentPlan.linkRemote(planRefResult.value));
  }

  // ── pullPlan ───────────────────────────────────────────────────

  async pullPlan(
    _planId: PlanId,
    projectId: string,
    _remoteRef: RemoteRef,
  ): Promise<Result<Plan, DomainError>> {
    // Pull all milestones and issues from the project.
    // This is a stub -- full implementation requires reconstructing the Plan aggregate
    // from remote data, which depends on Phase 8's sync service for conflict resolution.
    return err(
      new BusinessRuleError(
        'NotImplemented',
        `pullPlan for GitLab project ${projectId} is deferred to Phase 8 sync service`,
      ),
    );
  }

  // ── Paginated list helpers ─────────────────────────────────────

  async listMilestones(
    projectId: string,
  ): Promise<Result<GitLabMilestone[], BusinessRuleError>> {
    return this.paginateGitLab<GitLabMilestone>(
      this.apiUrl(projectId, 'milestones'),
    );
  }

  async listIssues(
    projectId: string,
  ): Promise<Result<GitLabIssue[], BusinessRuleError>> {
    return this.paginateGitLab<GitLabIssue>(this.apiUrl(projectId, 'issues'));
  }

  private async paginateGitLab<T>(
    baseUrl: string,
  ): Promise<Result<T[], BusinessRuleError>> {
    const allItems: T[] = [];
    let page = 1;

    while (true) {
      const separator = baseUrl.includes('?') ? '&' : '?';
      const url = `${baseUrl}${separator}page=${page}&per_page=20`;
      const result = await this._httpClient.get<T[]>(url, this.headers());

      if (!result.ok) {
        return err(result.error);
      }

      allItems.push(...result.value.data);

      const nextPage = result.value.headers['x-next-page'];
      if (!nextPage || nextPage === '') {
        break;
      }

      page = Number.parseInt(nextPage, 10);
      if (Number.isNaN(page)) {
        break;
      }
    }

    return ok(allItems);
  }

  // ── Private helpers ────────────────────────────────────────────

  private createRemoteRef(
    projectId: string,
    response: HttpResponse<GitLabMilestone>,
  ): Result<RemoteRef, BusinessRuleError> {
    const milestone = response.data;
    const refResult = RemoteRef.create(
      'gitlab',
      projectId,
      String(milestone.id),
      milestone.web_url,
    );

    if (!refResult.ok) {
      return err(
        new BusinessRuleError(
          'InvalidRemoteRef',
          `Failed to create remote ref: ${refResult.error.message}`,
        ),
      );
    }

    return ok(refResult.value);
  }

  private createIssueRemoteRef(
    projectId: string,
    response: HttpResponse<GitLabIssue>,
  ): Result<RemoteRef, BusinessRuleError> {
    const issue = response.data;
    const refResult = RemoteRef.create(
      'gitlab',
      projectId,
      String(issue.id),
      issue.web_url,
    );

    if (!refResult.ok) {
      return err(
        new BusinessRuleError(
          'InvalidRemoteRef',
          `Failed to create remote ref: ${refResult.error.message}`,
        ),
      );
    }

    return ok(refResult.value);
  }
}

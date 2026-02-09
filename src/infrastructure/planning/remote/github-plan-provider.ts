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

const GITHUB_API_BASE = 'https://api.github.com';

// ── GitHub API types ─────────────────────────────────────────────

interface GitHubMilestone {
  id: number;
  number: number;
  title: string;
  description: string | null;
  state: 'open' | 'closed';
  html_url: string;
}

interface GitHubIssue {
  id: number;
  number: number;
  title: string;
  body: string | null;
  state: 'open' | 'closed';
  labels: Array<{ name: string }>;
  milestone: GitHubMilestone | null;
  html_url: string;
}

// ── Status/priority mappings ─────────────────────────────────────

function epicStatusToGitHub(status: EpicStatusType): 'open' | 'closed' {
  switch (status) {
    case 'draft':
    case 'active':
      return 'open';
    case 'completed':
    case 'cancelled':
      return 'closed';
  }
}

function gitHubStateToEpicStatus(state: 'open' | 'closed'): string {
  return state === 'open' ? 'active' : 'completed';
}

function workItemStatusToGitHub(status: WorkItemStatusType): 'open' | 'closed' {
  switch (status) {
    case 'draft':
    case 'ready':
    case 'in_progress':
    case 'blocked':
    case 'failed':
      return 'open';
    case 'completed':
    case 'cancelled':
      return 'closed';
  }
}

function workItemStatusToLabel(status: WorkItemStatusType): string {
  return `status: ${status}`;
}

function labelToWorkItemStatus(labels: Array<{ name: string }>): string {
  for (const label of labels) {
    if (label.name.startsWith('status: ')) {
      return label.name.replace('status: ', '');
    }
  }
  return 'draft';
}

function workItemPriorityToLabel(priority: WorkItemPriorityType): string {
  return `priority: ${priority}`;
}

function labelToWorkItemPriority(labels: Array<{ name: string }>): string {
  for (const label of labels) {
    if (label.name.startsWith('priority: ')) {
      return label.name.replace('priority: ', '');
    }
  }
  return 'medium';
}

function extractAcceptanceCriteria(body: string | null): string[] {
  if (!body) return [];

  const criteria: string[] = [];
  const lines = body.split('\n');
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

function buildBodyWithAcceptanceCriteria(
  description: string,
  acceptanceCriteria: readonly string[],
): string {
  if (acceptanceCriteria.length === 0) {
    return description;
  }

  const acSection = acceptanceCriteria.map((c) => `- [ ] ${c}`).join('\n');

  return `${description}\n\n## Acceptance Criteria\n${acSection}`;
}

function parseOwnerRepo(
  projectId: string,
): Result<{ owner: string; repo: string }, BusinessRuleError> {
  const parts = projectId.split('/');
  if (parts.length !== 2) {
    return err(
      new BusinessRuleError(
        'InvalidProjectId',
        `GitHub projectId must be in "owner/repo" format, got "${projectId}"`,
      ),
    );
  }

  const owner = parts[0];
  const repo = parts[1];

  if (!owner || !repo) {
    return err(
      new BusinessRuleError(
        'InvalidProjectId',
        `GitHub projectId must have non-empty owner and repo, got "${projectId}"`,
      ),
    );
  }

  return ok({ owner, repo });
}

// ── Provider implementation ──────────────────────────────────────

export class GitHubPlanProvider implements RemotePlanProvider {
  readonly providerType: RemoteProviderType = 'github';

  private readonly _token: string;
  private readonly _httpClient: HttpClient;

  constructor(config: RemoteProviderConfigService, httpClient: HttpClient) {
    const token = config.github.token;
    if (!token) {
      throw new Error('GitHub token is required');
    }
    this._token = token;
    this._httpClient = httpClient;
  }

  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${this._token}`,
      'X-GitHub-Api-Version': '2022-11-28',
    };
  }

  private repoUrl(owner: string, repo: string, ...segments: string[]): string {
    return `${GITHUB_API_BASE}/repos/${owner}/${repo}/${segments.join('/')}`;
  }

  // ── publishEpic ────────────────────────────────────────────────

  async publishEpic(
    epic: Epic,
    projectId: string,
  ): Promise<Result<RemoteRef, BusinessRuleError>> {
    const parseResult = parseOwnerRepo(projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    const existingRef = epic.remoteRef;

    if (existingRef && existingRef.provider === 'github') {
      // Update existing milestone
      const url = this.repoUrl(owner, repo, 'milestones', existingRef.remoteId);
      const result = await this._httpClient.patch<GitHubMilestone>(
        url,
        this.headers(),
        {
          title: epic.title.value,
          description: epic.description,
          state: epicStatusToGitHub(epic.status.value),
        },
      );

      if (!result.ok) {
        return err(result.error);
      }

      return this.createMilestoneRemoteRef(projectId, result.value);
    }

    // Create new milestone
    const url = this.repoUrl(owner, repo, 'milestones');
    const result = await this._httpClient.post<GitHubMilestone>(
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

    return this.createMilestoneRemoteRef(projectId, result.value);
  }

  // ── pullEpic ───────────────────────────────────────────────────

  async pullEpic(
    remoteRef: RemoteRef,
  ): Promise<Result<EpicRemoteData, BusinessRuleError>> {
    const parseResult = parseOwnerRepo(remoteRef.projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    const url = this.repoUrl(owner, repo, 'milestones', remoteRef.remoteId);
    const result = await this._httpClient.get<GitHubMilestone>(
      url,
      this.headers(),
    );

    if (!result.ok) {
      return err(result.error);
    }

    const milestone = result.value.data;

    return ok({
      title: milestone.title,
      description: milestone.description ?? '',
      status: gitHubStateToEpicStatus(milestone.state),
      remoteRef,
    });
  }

  // ── publishWorkItem ────────────────────────────────────────────

  async publishWorkItem(
    workItem: WorkItem,
    projectId: string,
    epicRemoteRef?: RemoteRef,
  ): Promise<Result<RemoteRef, BusinessRuleError>> {
    const parseResult = parseOwnerRepo(projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    const labels = [
      workItemStatusToLabel(workItem.status.value),
      workItemPriorityToLabel(workItem.priority.value),
    ];

    const body = buildBodyWithAcceptanceCriteria(
      workItem.description,
      workItem.acceptanceCriteria,
    );

    const existingRef = workItem.remoteRef;

    if (existingRef && existingRef.provider === 'github') {
      // Update existing issue
      const url = this.repoUrl(owner, repo, 'issues', existingRef.remoteId);

      interface UpdatePayload {
        title: string;
        body: string;
        labels: string[];
        state: 'open' | 'closed';
        milestone?: number;
      }

      const payload: UpdatePayload = {
        title: workItem.title.value,
        body,
        labels,
        state: workItemStatusToGitHub(workItem.status.value),
      };

      if (epicRemoteRef) {
        payload.milestone = Number.parseInt(epicRemoteRef.remoteId, 10);
      }

      const result = await this._httpClient.patch<GitHubIssue>(
        url,
        this.headers(),
        payload,
      );

      if (!result.ok) {
        return err(result.error);
      }

      return this.createIssueRemoteRef(projectId, result.value);
    }

    // Create new issue
    interface CreatePayload {
      title: string;
      body: string;
      labels: string[];
      milestone?: number;
    }

    const payload: CreatePayload = {
      title: workItem.title.value,
      body,
      labels,
    };

    if (epicRemoteRef) {
      payload.milestone = Number.parseInt(epicRemoteRef.remoteId, 10);
    }

    const url = this.repoUrl(owner, repo, 'issues');
    const result = await this._httpClient.post<GitHubIssue>(
      url,
      this.headers(),
      payload,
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
    const parseResult = parseOwnerRepo(remoteRef.projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    const url = this.repoUrl(owner, repo, 'issues', remoteRef.remoteId);
    const result = await this._httpClient.get<GitHubIssue>(url, this.headers());

    if (!result.ok) {
      return err(result.error);
    }

    const issue = result.value.data;

    return ok({
      title: issue.title,
      description: issue.body ?? '',
      status: labelToWorkItemStatus(issue.labels),
      priority: labelToWorkItemPriority(issue.labels),
      acceptanceCriteria: extractAcceptanceCriteria(issue.body),
      remoteRef,
    });
  }

  // ── updateWorkItemStatus ───────────────────────────────────────

  async updateWorkItemStatus(
    remoteRef: RemoteRef,
    status: WorkItemStatusType,
  ): Promise<Result<void, BusinessRuleError>> {
    const parseResult = parseOwnerRepo(remoteRef.projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    const url = this.repoUrl(owner, repo, 'issues', remoteRef.remoteId);

    // Fetch current labels to preserve non-status labels
    const getResult = await this._httpClient.get<GitHubIssue>(
      url,
      this.headers(),
    );

    if (!getResult.ok) {
      return err(getResult.error);
    }

    const existingLabels = getResult.value.data.labels
      .map((l) => l.name)
      .filter((l) => !l.startsWith('status: '));
    const newLabels = [...existingLabels, workItemStatusToLabel(status)];

    const result = await this._httpClient.patch<GitHubIssue>(
      url,
      this.headers(),
      {
        labels: newLabels,
        state: workItemStatusToGitHub(status),
      },
    );

    if (!result.ok) {
      return err(result.error);
    }

    return ok(undefined);
  }

  // ── updateWorkItemLabels ───────────────────────────────────────

  async updateWorkItemLabels(
    remoteRef: RemoteRef,
    labelsToAdd: string[],
    labelsToRemove: string[],
  ): Promise<Result<void, BusinessRuleError>> {
    const parseResult = parseOwnerRepo(remoteRef.projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    const url = this.repoUrl(owner, repo, 'issues', remoteRef.remoteId);

    // Fetch current labels
    const getResult = await this._httpClient.get<GitHubIssue>(
      url,
      this.headers(),
    );

    if (!getResult.ok) {
      return err(getResult.error);
    }

    // Calculate new labels: current + add - remove
    let newLabels = getResult.value.data.labels.map((l) => l.name);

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
    const result = await this._httpClient.patch<GitHubIssue>(
      url,
      this.headers(),
      {
        labels: newLabels,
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
    const parseResult = parseOwnerRepo(projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }

    // Publish all epics first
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
      'github',
      projectId,
      projectId,
      `https://github.com/${projectId}`,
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
    return err(
      new BusinessRuleError(
        'NotImplemented',
        `pullPlan for GitHub repository ${projectId} is deferred to Phase 8 sync service`,
      ),
    );
  }

  // ── Paginated list helpers ─────────────────────────────────────

  async listMilestones(
    projectId: string,
  ): Promise<Result<GitHubMilestone[], BusinessRuleError>> {
    const parseResult = parseOwnerRepo(projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    return this.paginateGitHub<GitHubMilestone>(
      this.repoUrl(owner, repo, 'milestones'),
    );
  }

  async listIssues(
    projectId: string,
  ): Promise<Result<GitHubIssue[], BusinessRuleError>> {
    const parseResult = parseOwnerRepo(projectId);
    if (!parseResult.ok) {
      return err(parseResult.error);
    }
    const { owner, repo } = parseResult.value;

    return this.paginateGitHub<GitHubIssue>(
      this.repoUrl(owner, repo, 'issues'),
    );
  }

  private async paginateGitHub<T>(
    baseUrl: string,
  ): Promise<Result<T[], BusinessRuleError>> {
    const allItems: T[] = [];
    let url: string | null = `${baseUrl}?per_page=30`;

    while (url) {
      const result = await this._httpClient.get<T[]>(url, this.headers());

      if (!result.ok) {
        return err(result.error);
      }

      allItems.push(...result.value.data);

      // Parse Link header for next page
      url = this.parseNextLinkUrl(result.value.headers.link);
    }

    return ok(allItems);
  }

  private parseNextLinkUrl(linkHeader: string | undefined): string | null {
    if (!linkHeader) return null;

    const links = linkHeader.split(',');
    for (const link of links) {
      const match = /<([^>]+)>;\s*rel="next"/.exec(link.trim());
      const nextUrl = match?.[1];
      if (nextUrl) {
        return nextUrl;
      }
    }
    return null;
  }

  // ── Private helpers ────────────────────────────────────────────

  private createMilestoneRemoteRef(
    projectId: string,
    response: HttpResponse<GitHubMilestone>,
  ): Result<RemoteRef, BusinessRuleError> {
    const milestone = response.data;
    const refResult = RemoteRef.create(
      'github',
      projectId,
      String(milestone.number),
      milestone.html_url,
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
    response: HttpResponse<GitHubIssue>,
  ): Result<RemoteRef, BusinessRuleError> {
    const issue = response.data;
    const refResult = RemoteRef.create(
      'github',
      projectId,
      String(issue.number),
      issue.html_url,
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

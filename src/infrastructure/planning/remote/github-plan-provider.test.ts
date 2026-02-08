import { describe, expect, it, vi } from 'vitest';
import { Epic } from '../../../domain/planning/epic.entity.js';
import { Plan } from '../../../domain/planning/plan.aggregate.js';
import { EpicId } from '../../../domain/planning/value-objects/epic-id.js';
import { EpicStatus } from '../../../domain/planning/value-objects/epic-status.js';
import { PlanId } from '../../../domain/planning/value-objects/plan-id.js';
import { PlanTitle } from '../../../domain/planning/value-objects/plan-title.js';
import { RemoteRef } from '../../../domain/planning/value-objects/remote-ref.js';
import { SyncMetadata } from '../../../domain/planning/value-objects/sync-metadata.js';
import { WorkItemId } from '../../../domain/planning/value-objects/work-item-id.js';
import { WorkItemPriority } from '../../../domain/planning/value-objects/work-item-priority.js';
import { WorkItemStatus } from '../../../domain/planning/value-objects/work-item-status.js';
import { WorkItem } from '../../../domain/planning/work-item.entity.js';
import { unwrap } from '../../../domain/shared/result.js';
import type { RemoteProviderConfigService } from '../../config/remote-provider.config.js';
import { GitHubPlanProvider } from './github-plan-provider.js';
import { HttpClient } from './http-client.util.js';

// ── Test helpers ─────────────────────────────────────────────────

function createMockConfig(): RemoteProviderConfigService {
  return {
    gitlab: { token: undefined, baseUrl: 'https://gitlab.com' },
    github: { token: 'ghp_test-token' },
    isGitLabConfigured: false,
    isGitHubConfigured: true,
  } as RemoteProviderConfigService;
}

function createMockFetch(
  responses: Array<{
    status: number;
    body: unknown;
    headers?: Record<string, string>;
  }>,
): typeof globalThis.fetch {
  let callIndex = 0;

  return vi.fn(async (_url: string | URL | Request, _init?: RequestInit) => {
    const response = responses[callIndex];
    if (!response) {
      throw new Error(`Unexpected fetch call #${callIndex}`);
    }
    callIndex++;

    const responseHeaders = new Headers(response.headers ?? {});

    return {
      ok: response.status >= 200 && response.status < 300,
      status: response.status,
      headers: responseHeaders,
      json: async () => response.body,
      text: async () =>
        typeof response.body === 'string'
          ? response.body
          : JSON.stringify(response.body),
    } as Response;
  });
}

function createTestEpic(overrides?: Partial<{ remoteRef: RemoteRef }>): Epic {
  const title = unwrap(PlanTitle.create('Test Epic'));

  const props: {
    id: EpicId;
    title: PlanTitle;
    description: string;
    status: EpicStatus;
    order: number;
    parentEpicRef: EpicId | undefined;
    remoteRef: RemoteRef | undefined;
    syncMetadata: SyncMetadata;
    createdAt: Date;
    updatedAt: Date;
  } = {
    id: EpicId.generate(),
    title,
    description: 'A test epic description',
    status: EpicStatus.draft(),
    order: 1,
    parentEpicRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  if (overrides?.remoteRef !== undefined) {
    props.remoteRef = overrides.remoteRef;
  }

  return Epic.create(props);
}

function createTestWorkItem(
  epicRef: EpicId,
  overrides?: Partial<{
    remoteRef: RemoteRef;
    acceptanceCriteria: string[];
  }>,
): WorkItem {
  const title = unwrap(PlanTitle.create('Test Work Item'));

  const props: {
    id: WorkItemId;
    title: PlanTitle;
    description: string;
    status: WorkItemStatus;
    priority: WorkItemPriority;
    epicRef: EpicId;
    taskRef: undefined;
    remoteRef: RemoteRef | undefined;
    syncMetadata: SyncMetadata;
    acceptanceCriteria: string[];
    createdAt: Date;
    updatedAt: Date;
  } = {
    id: WorkItemId.generate(),
    title,
    description: 'A test work item',
    status: WorkItemStatus.draft(),
    priority: WorkItemPriority.medium(),
    epicRef,
    taskRef: undefined,
    remoteRef: undefined,
    syncMetadata: SyncMetadata.empty(),
    acceptanceCriteria: overrides?.acceptanceCriteria ?? ['Criterion 1'],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  if (overrides?.remoteRef !== undefined) {
    props.remoteRef = overrides.remoteRef;
  }

  return WorkItem.create(props);
}

// ── Tests ────────────────────────────────────────────────────────

describe('GitHubPlanProvider', () => {
  const projectId = 'my-org/my-repo';

  describe('publishEpic', () => {
    it('should create a new milestone for an epic without remote ref', async () => {
      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 1001,
            number: 1,
            title: 'Test Epic',
            description: 'A test epic description',
            state: 'open',
            html_url: 'https://github.com/my-org/my-repo/milestone/1',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.provider).toBe('github');
      expect(result.value.remoteId).toBe('1');
      expect(result.value.projectId).toBe(projectId);

      expect(mockFetch).toHaveBeenCalledOnce();
      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      expect(call[0] as string).toContain('/repos/my-org/my-repo/milestones');
      expect(call[1]?.method).toBe('POST');
    });

    it('should update an existing milestone when epic has remote ref', async () => {
      const existingRef = unwrap(
        RemoteRef.create(
          'github',
          projectId,
          '1',
          'https://github.com/my-org/my-repo/milestone/1',
        ),
      );

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 1001,
            number: 1,
            title: 'Updated Epic',
            description: 'Updated description',
            state: 'open',
            html_url: 'https://github.com/my-org/my-repo/milestone/1',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const epic = createTestEpic({ remoteRef: existingRef });

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(true);

      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      expect(call[1]?.method).toBe('PATCH');
    });

    it('should reject invalid projectId format', async () => {
      const mockFetch = createMockFetch([]);
      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, 'invalid-format');

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('owner/repo');
    });
  });

  describe('pullEpic', () => {
    it('should fetch and map milestone data to EpicRemoteData', async () => {
      const remoteRef = unwrap(RemoteRef.create('github', projectId, '1'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 1001,
            number: 1,
            title: 'Remote Epic',
            description: 'Remote description',
            state: 'open',
            html_url: 'https://github.com/my-org/my-repo/milestone/1',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.pullEpic(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.title).toBe('Remote Epic');
      expect(result.value.description).toBe('Remote description');
      expect(result.value.status).toBe('active');
      expect(result.value.remoteRef).toBe(remoteRef);
    });

    it('should map closed state to completed status', async () => {
      const remoteRef = unwrap(RemoteRef.create('github', projectId, '1'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 1001,
            number: 1,
            title: 'Closed Epic',
            description: null,
            state: 'closed',
            html_url: 'https://github.com/my-org/my-repo/milestone/1',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.pullEpic(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.status).toBe('completed');
      expect(result.value.description).toBe('');
    });
  });

  describe('publishWorkItem', () => {
    it('should create a new issue for a work item', async () => {
      const epicId = EpicId.generate();

      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 2001,
            number: 10,
            title: 'Test Work Item',
            body: 'A test work item',
            state: 'open',
            labels: [{ name: 'status: draft' }, { name: 'priority: medium' }],
            milestone: null,
            html_url: 'https://github.com/my-org/my-repo/issues/10',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const workItem = createTestWorkItem(epicId);

      const result = await provider.publishWorkItem(workItem, projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.provider).toBe('github');
      expect(result.value.remoteId).toBe('10');
    });

    it('should associate issue with milestone when epicRemoteRef is provided', async () => {
      const epicId = EpicId.generate();
      const epicRef = unwrap(RemoteRef.create('github', projectId, '1'));

      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 2002,
            number: 11,
            title: 'Test Work Item',
            body: 'A test work item',
            state: 'open',
            labels: [],
            milestone: { number: 1 },
            html_url: 'https://github.com/my-org/my-repo/issues/11',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const workItem = createTestWorkItem(epicId);

      const result = await provider.publishWorkItem(
        workItem,
        projectId,
        epicRef,
      );

      expect(result.ok).toBe(true);

      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      const body = JSON.parse(call[1]?.body as string) as Record<
        string,
        unknown
      >;
      expect(body.milestone).toBe(1);
    });

    it('should update an existing issue when work item has remote ref', async () => {
      const epicId = EpicId.generate();
      const existingRef = unwrap(RemoteRef.create('github', projectId, '10'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 2001,
            number: 10,
            title: 'Updated Work Item',
            body: 'Updated description',
            state: 'open',
            labels: [{ name: 'status: draft' }, { name: 'priority: medium' }],
            milestone: null,
            html_url: 'https://github.com/my-org/my-repo/issues/10',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const workItem = createTestWorkItem(epicId, { remoteRef: existingRef });

      const result = await provider.publishWorkItem(workItem, projectId);

      expect(result.ok).toBe(true);

      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      expect(call[1]?.method).toBe('PATCH');
    });

    it('should include acceptance criteria in body', async () => {
      const epicId = EpicId.generate();

      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 2003,
            number: 12,
            title: 'Work Item',
            body: '',
            state: 'open',
            labels: [],
            milestone: null,
            html_url: 'https://github.com/my-org/my-repo/issues/12',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const workItem = createTestWorkItem(epicId, {
        acceptanceCriteria: ['Must pass', 'Must be fast'],
      });

      await provider.publishWorkItem(workItem, projectId);

      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      const body = JSON.parse(call[1]?.body as string) as Record<
        string,
        unknown
      >;
      expect(body.body).toContain('## Acceptance Criteria');
      expect(body.body).toContain('Must pass');
      expect(body.body).toContain('Must be fast');
    });
  });

  describe('pullWorkItem', () => {
    it('should fetch and map issue data to WorkItemRemoteData', async () => {
      const remoteRef = unwrap(RemoteRef.create('github', projectId, '10'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 2001,
            number: 10,
            title: 'Remote Issue',
            body: 'Some description\n\n## Acceptance Criteria\n- [ ] First\n- [x] Second',
            state: 'open',
            labels: [
              { name: 'status: in_progress' },
              { name: 'priority: high' },
            ],
            milestone: null,
            html_url: 'https://github.com/my-org/my-repo/issues/10',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.pullWorkItem(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.title).toBe('Remote Issue');
      expect(result.value.status).toBe('in_progress');
      expect(result.value.priority).toBe('high');
      expect(result.value.acceptanceCriteria).toEqual(['First', 'Second']);
    });

    it('should use default status when no status label present', async () => {
      const remoteRef = unwrap(RemoteRef.create('github', projectId, '10'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 2001,
            number: 10,
            title: 'No Labels Issue',
            body: 'desc',
            state: 'open',
            labels: [],
            milestone: null,
            html_url: 'https://github.com/my-org/my-repo/issues/10',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.pullWorkItem(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.status).toBe('draft');
      expect(result.value.priority).toBe('medium');
    });
  });

  describe('updateWorkItemStatus', () => {
    it('should update issue state and labels', async () => {
      const remoteRef = unwrap(RemoteRef.create('github', projectId, '10'));

      const mockFetch = createMockFetch([
        // GET to fetch existing labels
        {
          status: 200,
          body: {
            id: 2001,
            number: 10,
            title: 'Issue',
            body: '',
            state: 'open',
            labels: [
              { name: 'status: draft' },
              { name: 'priority: medium' },
              { name: 'custom-label' },
            ],
            milestone: null,
            html_url: 'https://github.com/my-org/my-repo/issues/10',
          },
        },
        // PATCH to update
        {
          status: 200,
          body: {
            id: 2001,
            number: 10,
            title: 'Issue',
            body: '',
            state: 'closed',
            labels: [
              { name: 'priority: medium' },
              { name: 'custom-label' },
              { name: 'status: completed' },
            ],
            milestone: null,
            html_url: 'https://github.com/my-org/my-repo/issues/10',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.updateWorkItemStatus(
        remoteRef,
        'completed',
      );

      expect(result.ok).toBe(true);

      // Verify the PATCH body
      const patchCall = vi.mocked(mockFetch).mock.calls[1];
      if (!patchCall) return;
      const body = JSON.parse(patchCall[1]?.body as string) as Record<
        string,
        unknown
      >;
      const labels = body.labels as string[];
      expect(labels).toContain('status: completed');
      expect(labels).toContain('priority: medium');
      expect(labels).toContain('custom-label');
      expect(labels).not.toContain('status: draft');
      expect(body.state).toBe('closed');
    });
  });

  describe('error handling', () => {
    it('should return error for 401 Unauthorized', async () => {
      const mockFetch = createMockFetch([
        {
          status: 401,
          body: 'Bad credentials',
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('Authentication failed');
    });

    it('should return error for 404 Not Found', async () => {
      const remoteRef = unwrap(RemoteRef.create('github', projectId, '999'));

      const mockFetch = createMockFetch([
        {
          status: 404,
          body: 'Not Found',
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.pullEpic(remoteRef);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('not found');
    });

    it('should return error for 429 Rate Limited', async () => {
      const mockFetch = createMockFetch([
        {
          status: 429,
          body: 'Rate limit exceeded',
          headers: { 'retry-after': '120' },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('Rate limited');
    });

    it('should return error for 500 Server Error', async () => {
      const mockFetch = createMockFetch([
        {
          status: 500,
          body: 'Internal Server Error',
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('Server error');
    });

    it('should return error on timeout', async () => {
      const mockFetch = vi.fn(
        async (_url: string | URL | Request, init?: RequestInit) => {
          return new Promise<Response>((_resolve, reject) => {
            if (init?.signal) {
              init.signal.addEventListener('abort', () => {
                reject(
                  new DOMException('The operation was aborted.', 'AbortError'),
                );
              });
            }
          });
        },
      );

      const client = new HttpClient(
        { timeoutMs: 50 },
        mockFetch as typeof globalThis.fetch,
      );
      const provider = new GitHubPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('timed out');
    });
  });

  describe('pagination', () => {
    it('should paginate through milestones using Link header', async () => {
      const mockFetch = createMockFetch([
        {
          status: 200,
          body: [
            {
              id: 1001,
              number: 1,
              title: 'Milestone 1',
              description: '',
              state: 'open',
              html_url: 'https://github.com/my-org/my-repo/milestone/1',
            },
          ],
          headers: {
            link: '<https://api.github.com/repos/my-org/my-repo/milestones?page=2&per_page=30>; rel="next", <https://api.github.com/repos/my-org/my-repo/milestones?page=2&per_page=30>; rel="last"',
          },
        },
        {
          status: 200,
          body: [
            {
              id: 1002,
              number: 2,
              title: 'Milestone 2',
              description: '',
              state: 'open',
              html_url: 'https://github.com/my-org/my-repo/milestone/2',
            },
          ],
          headers: {},
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.listMilestones(projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value).toHaveLength(2);
      expect(result.value[0]?.title).toBe('Milestone 1');
      expect(result.value[1]?.title).toBe('Milestone 2');
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should paginate through issues using Link header', async () => {
      const mockFetch = createMockFetch([
        {
          status: 200,
          body: [
            {
              id: 2001,
              number: 1,
              title: 'Issue 1',
              body: '',
              state: 'open',
              labels: [],
              milestone: null,
              html_url: 'https://github.com/my-org/my-repo/issues/1',
            },
          ],
          headers: {
            link: '<https://api.github.com/repos/my-org/my-repo/issues?page=2&per_page=30>; rel="next"',
          },
        },
        {
          status: 200,
          body: [
            {
              id: 2002,
              number: 2,
              title: 'Issue 2',
              body: '',
              state: 'open',
              labels: [],
              milestone: null,
              html_url: 'https://github.com/my-org/my-repo/issues/2',
            },
          ],
          headers: {},
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.listIssues(projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value).toHaveLength(2);
    });
  });

  describe('publishPlan', () => {
    it('should publish all epics and work items', async () => {
      const title = unwrap(PlanTitle.create('Test Plan'));
      const epic = createTestEpic();
      const workItem = createTestWorkItem(epic.id);

      const plan = Plan.create({
        id: PlanId.generate(),
        title,
        description: 'Test plan',
        epics: [epic],
        workItems: [workItem],
        dependencies: [],
        remoteRef: undefined,
        syncMetadata: SyncMetadata.empty(),
        createdAt: new Date(),
        updatedAt: new Date(),
        version: 1,
      });

      const mockFetch = createMockFetch([
        // publishEpic - create milestone
        {
          status: 201,
          body: {
            id: 1001,
            number: 1,
            title: epic.title.value,
            description: epic.description,
            state: 'open',
            html_url: 'https://github.com/my-org/my-repo/milestone/1',
          },
        },
        // publishWorkItem - create issue
        {
          status: 201,
          body: {
            id: 2001,
            number: 10,
            title: workItem.title.value,
            body: workItem.description,
            state: 'open',
            labels: [{ name: 'status: draft' }, { name: 'priority: medium' }],
            milestone: { number: 1 },
            html_url: 'https://github.com/my-org/my-repo/issues/10',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const result = await provider.publishPlan(plan, projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.remoteRef).toBeDefined();
      expect(result.value.remoteRef?.provider).toBe('github');

      // Verify epic got linked
      const linkedEpic = result.value.epics[0];
      expect(linkedEpic).toBeDefined();
      if (!linkedEpic) return;
      expect(linkedEpic.remoteRef).toBeDefined();
      expect(linkedEpic.remoteRef?.remoteId).toBe('1');

      // Verify work item got linked
      const linkedWorkItem = result.value.workItems[0];
      expect(linkedWorkItem).toBeDefined();
      if (!linkedWorkItem) return;
      expect(linkedWorkItem.remoteRef).toBeDefined();
      expect(linkedWorkItem.remoteRef?.remoteId).toBe('10');
    });
  });

  describe('pullPlan', () => {
    it('should return not implemented error', async () => {
      const mockFetch = createMockFetch([]);
      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitHubPlanProvider(createMockConfig(), client);

      const planId = PlanId.generate();
      const remoteRef = unwrap(
        RemoteRef.create('github', projectId, projectId),
      );

      const result = await provider.pullPlan(planId, projectId, remoteRef);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('deferred');
    });
  });
});

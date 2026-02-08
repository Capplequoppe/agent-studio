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
import { GitLabPlanProvider } from './gitlab-plan-provider.js';
import { HttpClient } from './http-client.util.js';

// ── Test helpers ─────────────────────────────────────────────────

function createMockConfig(): RemoteProviderConfigService {
  return {
    gitlab: {
      token: 'glpat-test-token',
      baseUrl: 'https://gitlab.example.com',
    },
    github: { token: undefined },
    isGitLabConfigured: true,
    isGitHubConfigured: false,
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
  const epicId = EpicId.generate();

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
    id: epicId,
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

describe('GitLabPlanProvider', () => {
  const projectId = 'my-group/my-project';

  describe('publishEpic', () => {
    it('should create a new milestone for an epic without remote ref', async () => {
      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 42,
            iid: 1,
            title: 'Test Epic',
            description: 'A test epic description',
            state: 'active',
            web_url:
              'https://gitlab.example.com/my-group/my-project/-/milestones/1',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.provider).toBe('gitlab');
      expect(result.value.remoteId).toBe('42');
      expect(result.value.projectId).toBe(projectId);

      expect(mockFetch).toHaveBeenCalledOnce();
      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      expect(call[0]).toContain('/api/v4/projects/');
      expect(call[0]).toContain('/milestones');
    });

    it('should update an existing milestone when epic has remote ref', async () => {
      const existingRef = unwrap(
        RemoteRef.create(
          'gitlab',
          projectId,
          '42',
          'https://gitlab.example.com/milestone/42',
        ),
      );

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 42,
            iid: 1,
            title: 'Updated Epic',
            description: 'Updated description',
            state: 'active',
            web_url: 'https://gitlab.example.com/milestone/42',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const epic = createTestEpic({ remoteRef: existingRef });

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.remoteId).toBe('42');

      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      expect(call[1]?.method).toBe('PUT');
    });
  });

  describe('pullEpic', () => {
    it('should fetch and map milestone data to EpicRemoteData', async () => {
      const remoteRef = unwrap(
        RemoteRef.create(
          'gitlab',
          projectId,
          '42',
          'https://gitlab.example.com/milestone/42',
        ),
      );

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 42,
            iid: 1,
            title: 'Remote Epic',
            description: 'Remote description',
            state: 'active',
            web_url: 'https://gitlab.example.com/milestone/42',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.pullEpic(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.title).toBe('Remote Epic');
      expect(result.value.description).toBe('Remote description');
      expect(result.value.status).toBe('active');
      expect(result.value.remoteRef).toBe(remoteRef);
    });

    it('should map closed state to completed status', async () => {
      const remoteRef = unwrap(RemoteRef.create('gitlab', projectId, '42'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 42,
            iid: 1,
            title: 'Closed Epic',
            description: '',
            state: 'closed',
            web_url: 'https://gitlab.example.com/milestone/42',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.pullEpic(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.status).toBe('completed');
    });
  });

  describe('publishWorkItem', () => {
    it('should create a new issue for a work item', async () => {
      const epicId = EpicId.generate();

      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 100,
            iid: 5,
            title: 'Test Work Item',
            description: 'A test work item',
            state: 'opened',
            labels: ['status::draft', 'priority::medium'],
            milestone: null,
            web_url: 'https://gitlab.example.com/issues/5',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const workItem = createTestWorkItem(epicId);

      const result = await provider.publishWorkItem(workItem, projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.provider).toBe('gitlab');
      expect(result.value.remoteId).toBe('100');
    });

    it('should associate issue with milestone when epicRemoteRef is provided', async () => {
      const epicId = EpicId.generate();
      const epicRef = unwrap(RemoteRef.create('gitlab', projectId, '42'));

      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 101,
            iid: 6,
            title: 'Test Work Item',
            description: 'A test work item',
            state: 'opened',
            labels: [],
            milestone: { id: 42 },
            web_url: 'https://gitlab.example.com/issues/6',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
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
      expect(body.milestone_id).toBe(42);
    });

    it('should update an existing issue when work item has remote ref', async () => {
      const epicId = EpicId.generate();
      const existingRef = unwrap(RemoteRef.create('gitlab', projectId, '100'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 100,
            iid: 5,
            title: 'Updated Work Item',
            description: 'Updated description',
            state: 'opened',
            labels: ['status::draft', 'priority::medium'],
            milestone: null,
            web_url: 'https://gitlab.example.com/issues/5',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const workItem = createTestWorkItem(epicId, { remoteRef: existingRef });

      const result = await provider.publishWorkItem(workItem, projectId);

      expect(result.ok).toBe(true);

      const call = vi.mocked(mockFetch).mock.calls[0];
      if (!call) return;
      expect(call[1]?.method).toBe('PUT');
    });

    it('should include acceptance criteria in description', async () => {
      const epicId = EpicId.generate();

      const mockFetch = createMockFetch([
        {
          status: 201,
          body: {
            id: 102,
            iid: 7,
            title: 'Work Item',
            description: '',
            state: 'opened',
            labels: [],
            milestone: null,
            web_url: 'https://gitlab.example.com/issues/7',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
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
      expect(body.description).toContain('## Acceptance Criteria');
      expect(body.description).toContain('Must pass');
      expect(body.description).toContain('Must be fast');
    });
  });

  describe('pullWorkItem', () => {
    it('should fetch and map issue data to WorkItemRemoteData', async () => {
      const remoteRef = unwrap(RemoteRef.create('gitlab', projectId, '100'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 100,
            iid: 5,
            title: 'Remote Issue',
            description:
              'Some description\n\n## Acceptance Criteria\n- [ ] First\n- [x] Second',
            state: 'opened',
            labels: ['status::in_progress', 'priority::high'],
            milestone: null,
            web_url: 'https://gitlab.example.com/issues/5',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.pullWorkItem(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.title).toBe('Remote Issue');
      expect(result.value.status).toBe('in_progress');
      expect(result.value.priority).toBe('high');
      expect(result.value.acceptanceCriteria).toEqual(['First', 'Second']);
    });

    it('should use default status when no status label present', async () => {
      const remoteRef = unwrap(RemoteRef.create('gitlab', projectId, '100'));

      const mockFetch = createMockFetch([
        {
          status: 200,
          body: {
            id: 100,
            iid: 5,
            title: 'No Labels Issue',
            description: 'desc',
            state: 'opened',
            labels: [],
            milestone: null,
            web_url: 'https://gitlab.example.com/issues/5',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.pullWorkItem(remoteRef);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value.status).toBe('draft');
      expect(result.value.priority).toBe('medium');
    });
  });

  describe('updateWorkItemStatus', () => {
    it('should update issue state and labels', async () => {
      const remoteRef = unwrap(RemoteRef.create('gitlab', projectId, '100'));

      const mockFetch = createMockFetch([
        // GET to fetch existing labels
        {
          status: 200,
          body: {
            id: 100,
            iid: 5,
            title: 'Issue',
            description: '',
            state: 'opened',
            labels: ['status::draft', 'priority::medium', 'custom-label'],
            milestone: null,
            web_url: 'https://gitlab.example.com/issues/5',
          },
        },
        // PUT to update
        {
          status: 200,
          body: {
            id: 100,
            iid: 5,
            title: 'Issue',
            description: '',
            state: 'closed',
            labels: ['priority::medium', 'custom-label', 'status::completed'],
            milestone: null,
            web_url: 'https://gitlab.example.com/issues/5',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.updateWorkItemStatus(
        remoteRef,
        'completed',
      );

      expect(result.ok).toBe(true);

      // Verify the PUT body
      const putCall = vi.mocked(mockFetch).mock.calls[1];
      if (!putCall) return;
      const body = JSON.parse(putCall[1]?.body as string) as Record<
        string,
        unknown
      >;
      expect(body.labels).toContain('status::completed');
      expect(body.labels).toContain('priority::medium');
      expect(body.labels).toContain('custom-label');
      expect(body.labels).not.toContain('status::draft');
      expect(body.state_event).toBe('close');
    });
  });

  describe('error handling', () => {
    it('should return error for 401 Unauthorized', async () => {
      const mockFetch = createMockFetch([
        {
          status: 401,
          body: 'Unauthorized',
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('Authentication failed');
    });

    it('should return error for 429 Rate Limited', async () => {
      const mockFetch = createMockFetch([
        {
          status: 429,
          body: 'Rate limited',
          headers: { 'retry-after': '60' },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('Rate limited');
    });

    it('should return error for 404 Not Found', async () => {
      const remoteRef = unwrap(RemoteRef.create('gitlab', projectId, '999'));

      const mockFetch = createMockFetch([
        {
          status: 404,
          body: 'Not Found',
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.pullEpic(remoteRef);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('not found');
    });

    it('should return error for 500 Server Error', async () => {
      const mockFetch = createMockFetch([
        {
          status: 500,
          body: 'Internal Server Error',
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('Server error');
    });

    it('should return error on timeout', async () => {
      const mockFetch = vi.fn(
        async (_url: string | URL | Request, init?: RequestInit) => {
          // Simulate abort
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
      const provider = new GitLabPlanProvider(createMockConfig(), client);
      const epic = createTestEpic();

      const result = await provider.publishEpic(epic, projectId);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('timed out');
    });
  });

  describe('pagination', () => {
    it('should paginate through milestones using x-next-page header', async () => {
      const mockFetch = createMockFetch([
        {
          status: 200,
          body: [
            {
              id: 1,
              iid: 1,
              title: 'Milestone 1',
              description: '',
              state: 'active',
              web_url: 'https://gitlab.example.com/milestones/1',
            },
          ],
          headers: { 'x-next-page': '2' },
        },
        {
          status: 200,
          body: [
            {
              id: 2,
              iid: 2,
              title: 'Milestone 2',
              description: '',
              state: 'active',
              web_url: 'https://gitlab.example.com/milestones/2',
            },
          ],
          headers: { 'x-next-page': '' },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.listMilestones(projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;
      expect(result.value).toHaveLength(2);
      expect(result.value[0]?.title).toBe('Milestone 1');
      expect(result.value[1]?.title).toBe('Milestone 2');
      expect(mockFetch).toHaveBeenCalledTimes(2);
    });

    it('should paginate through issues', async () => {
      const mockFetch = createMockFetch([
        {
          status: 200,
          body: [
            {
              id: 10,
              iid: 1,
              title: 'Issue 1',
              description: '',
              state: 'opened',
              labels: [],
              milestone: null,
              web_url: 'https://gitlab.example.com/issues/1',
            },
          ],
          headers: { 'x-next-page': '2' },
        },
        {
          status: 200,
          body: [
            {
              id: 11,
              iid: 2,
              title: 'Issue 2',
              description: '',
              state: 'opened',
              labels: [],
              milestone: null,
              web_url: 'https://gitlab.example.com/issues/2',
            },
          ],
          headers: {},
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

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
            id: 42,
            iid: 1,
            title: epic.title.value,
            description: epic.description,
            state: 'active',
            web_url: 'https://gitlab.example.com/milestones/1',
          },
        },
        // publishWorkItem - create issue
        {
          status: 201,
          body: {
            id: 100,
            iid: 5,
            title: workItem.title.value,
            description: workItem.description,
            state: 'opened',
            labels: ['status::draft', 'priority::medium'],
            milestone: { id: 42 },
            web_url: 'https://gitlab.example.com/issues/5',
          },
        },
      ]);

      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const result = await provider.publishPlan(plan, projectId);

      expect(result.ok).toBe(true);
      if (!result.ok) return;

      expect(result.value.remoteRef).toBeDefined();
      expect(result.value.remoteRef?.provider).toBe('gitlab');

      // Verify epic got linked
      const linkedEpic = result.value.epics[0];
      expect(linkedEpic).toBeDefined();
      if (!linkedEpic) return;
      expect(linkedEpic.remoteRef).toBeDefined();
      expect(linkedEpic.remoteRef?.remoteId).toBe('42');

      // Verify work item got linked
      const linkedWorkItem = result.value.workItems[0];
      expect(linkedWorkItem).toBeDefined();
      if (!linkedWorkItem) return;
      expect(linkedWorkItem.remoteRef).toBeDefined();
      expect(linkedWorkItem.remoteRef?.remoteId).toBe('100');
    });
  });

  describe('pullPlan', () => {
    it('should return not implemented error', async () => {
      const mockFetch = createMockFetch([]);
      const client = new HttpClient({ timeoutMs: 5000 }, mockFetch);
      const provider = new GitLabPlanProvider(createMockConfig(), client);

      const planId = PlanId.generate();
      const remoteRef = unwrap(
        RemoteRef.create('gitlab', projectId, projectId),
      );

      const result = await provider.pullPlan(planId, projectId, remoteRef);

      expect(result.ok).toBe(false);
      if (result.ok) return;
      expect(result.error.message).toContain('deferred');
    });
  });
});

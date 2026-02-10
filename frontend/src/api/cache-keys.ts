/**
 * Hierarchical cache key strategy
 *
 * Pattern: ['resource', id?, 'relation'?, relationId?]
 *
 * Examples:
 * - All identities: ['identities']
 * - Single identity: ['identities', identityId]
 * - Identity's skills: ['identities', identityId, 'skills']
 *
 * Benefits:
 * - Easy invalidation (invalidate ['identities'] to refetch all identity queries)
 * - No accidental invalidation (invalidating identity doesn't invalidate unrelated sessions)
 * - Clear hierarchy (respects aggregate boundaries)
 */
export const cacheKeys = {
  identities: {
    all: ['identities'] as const,
    detail: (id: string) => ['identities', id] as const,
  },
  skills: {
    all: ['skills'] as const,
    detail: (id: string) => ['skills', id] as const,
  },
  subAgents: {
    all: ['sub-agents'] as const,
    detail: (id: string) => ['sub-agents', id] as const,
  },
  tasks: {
    all: ['tasks'] as const,
    detail: (id: string) => ['tasks', id] as const,
  },
  sessions: {
    all: ['sessions'] as const,
    detail: (id: string) => ['sessions', id] as const,
  },
  plans: {
    all: ['plans'] as const,
    detail: (id: string) => ['plans', id] as const,
    epics: (planId: string) => ['plans', planId, 'epics'] as const,
    epic: (planId: string, epicId: string) =>
      ['plans', planId, 'epics', epicId] as const,
    workItems: (planId: string) => ['plans', planId, 'work-items'] as const,
    workItem: (planId: string, workItemId: string) =>
      ['plans', planId, 'work-items', workItemId] as const,
    dependencies: (planId: string) =>
      ['plans', planId, 'dependencies'] as const,
    unblockedItems: (planId: string) =>
      ['plans', planId, 'unblocked-items'] as const,
    dependencyGraph: (planId: string) =>
      ['plans', planId, 'dependency-graph'] as const,
    workItemBlocked: (planId: string, workItemId: string) =>
      ['plans', planId, 'work-items', workItemId, 'blocked'] as const,
    workItemBlockers: (planId: string, workItemId: string) =>
      ['plans', planId, 'work-items', workItemId, 'blockers'] as const,
  },
} as const;

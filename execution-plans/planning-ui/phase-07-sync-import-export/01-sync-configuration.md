# Task 7.1: Sync Configuration Panel

## Description

Implement a sync settings panel that allows users to configure remote provider integration (GitLab, GitHub) for bidirectional synchronization. Users select the provider, enter project ID, and test the connection before enabling sync.

## Acceptance Criteria

- [ ] Create `SyncConfigPanel.tsx` component
- [ ] Accessible from plan detail page "Sync" tab
- [ ] Provider selection dropdown:
  - Options: "GitLab", "GitHub"
  - Disabled if no tokens configured in backend
- [ ] Project ID input field:
  - Label: "Project ID" (GitLab) or "Repository" (GitHub)
  - Placeholder: "owner/repo" for GitHub, numeric ID for GitLab
  - Validation: numeric for GitLab, "owner/repo" format for GitHub
- [ ] "Test Connection" button:
  - Calls `POST /api/plans/:id/sync/test`
  - Shows loading spinner while testing
  - Success: green checkmark with message "Connection successful"
  - Error: red X with error details
- [ ] "Save Settings" button:
  - Saves provider and project ID to plan's remoteRef
  - Calls `PUT /api/plans/:id` with updated remoteRef
  - Disabled until connection test succeeds
- [ ] Display current sync status:
  - "Not configured" (no remoteRef)
  - "Configured: GitLab project 12345"
  - Last sync timestamp if available
- [ ] Clear configuration button to reset settings
- [ ] Help text explaining sync functionality
- [ ] Loading states during save
- [ ] Error handling with user-friendly messages
- [ ] Mobile responsive layout
- [ ] No TypeScript errors (`pnpm typecheck`)

## How It Contributes to the Overall Execution Plan

Sync configuration is the foundation for remote provider integration. It enables teams to connect plans with external issue trackers, bridging the local planning tool with team collaboration platforms.

## How It Applies DDD, Clean Architecture, Clean Code, and SOLID Principles

- **DDD**: RemoteRef is a value object representing external provider reference
- **Clean Architecture**:
  - Component handles presentation (UI)
  - API client handles infrastructure (HTTP calls)
  - Domain model (Plan) contains remoteRef
- **Clean Code**:
  - Clear validation messages per provider
  - Extract validation to `validateProjectId` utility
  - Descriptive state names: `testConnectionStatus`, not `status`
- **SOLID**:
  - **SRP**: Component handles config UI, mutation hook handles save
  - **OCP**: Easy to add new providers without changing test logic
  - **DIP**: Component depends on sync API interface

## Test Cases

```typescript
// Manual testing workflow - GitLab
// 1. Navigate to /plans/:id
// 2. Click "Sync" tab
// 3. Sync panel displays: "Not configured"
// 4. Select "GitLab" from provider dropdown
// 5. Input field label changes to "Project ID"
// 6. Enter invalid ID: "abc" - validation error
// 7. Enter valid ID: "12345"
// 8. Click "Test Connection"
// 9. Loading spinner shows
// 10. Success: ✓ "Connection successful - Found project: My Project"
// 11. "Save Settings" button becomes enabled
// 12. Click "Save Settings"
// 13. Success notification: "Sync settings saved"
// 14. Panel updates: "Configured: GitLab project 12345"

// Manual testing workflow - GitHub
// 15. Click "Change Settings"
// 16. Select "GitHub" from provider dropdown
// 17. Input field label changes to "Repository"
// 18. Placeholder: "owner/repo"
// 19. Enter invalid format: "myrepo" - validation error
// 20. Enter valid format: "facebook/react"
// 21. Click "Test Connection"
// 22. Success: ✓ "Connection successful - Found repository: facebook/react"
// 23. Click "Save Settings"
// 24. Success notification
// 25. Panel updates: "Configured: GitHub facebook/react"

// Error handling
// 26. Enter non-existent project: "invalid/notfound"
// 27. Click "Test Connection"
// 28. Error: ✗ "Connection failed: Repository not found or access denied"
// 29. "Save Settings" remains disabled
// 30. Fix project ID, test again - success
// 31. Save settings - enabled

// Clear configuration
// 32. Click "Clear Configuration"
// 33. Confirmation modal: "This will disconnect from remote provider"
// 34. Confirm - remoteRef cleared
// 35. Panel resets to "Not configured"
```

## Additional Notes

- Implementation structure:
  ```tsx
  type Provider = 'gitlab' | 'github';

  interface SyncConfig {
    provider: Provider;
    projectId: string;
  }

  function SyncConfigPanel({ planId }: Props) {
    const [config, setConfig] = useState<SyncConfig>({
      provider: 'gitlab',
      projectId: '',
    });
    const [testStatus, setTestStatus] = useState<'idle' | 'loading' | 'success' | 'error'>('idle');
    const [testMessage, setTestMessage] = useState('');

    const { data: plan } = useQuery({
      queryKey: ['plans', planId],
      queryFn: () => api.getPlan(planId),
    });

    const testConnection = useMutation({
      mutationFn: (config: SyncConfig) =>
        api.testSyncConnection(planId, config.provider, config.projectId),
      onSuccess: data => {
        setTestStatus('success');
        setTestMessage(`Connection successful - Found ${config.provider === 'gitlab' ? 'project' : 'repository'}: ${data.projectName}`);
      },
      onError: (error: ApiError) => {
        setTestStatus('error');
        setTestMessage(`Connection failed: ${error.message}`);
      },
    });

    const saveSyncSettings = useMutation({
      mutationFn: (config: SyncConfig) =>
        api.updatePlan(planId, {
          remoteRef: `${config.provider}:${config.projectId}`,
        }),
      onSuccess: () => {
        queryClient.invalidateQueries(['plans', planId]);
        toast.success('Sync settings saved');
      },
      onError: () => {
        toast.error('Failed to save sync settings');
      },
    });

    const handleTestConnection = () => {
      const validationError = validateProjectId(config.provider, config.projectId);
      if (validationError) {
        setTestStatus('error');
        setTestMessage(validationError);
        return;
      }

      setTestStatus('loading');
      testConnection.mutate(config);
    };

    const handleSave = () => {
      saveSyncSettings.mutate(config);
    };

    const parseRemoteRef = (remoteRef?: string | null) => {
      if (!remoteRef) return null;
      const [provider, projectId] = remoteRef.split(':');
      return { provider: provider as Provider, projectId };
    };

    const currentConfig = parseRemoteRef(plan?.remoteRef);
    const isConfigured = !!currentConfig;
    const canSave = testStatus === 'success';

    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold">Sync Configuration</h3>
          <p className="text-sm text-gray-600">
            Connect this plan to GitLab or GitHub for bidirectional synchronization.
          </p>
        </div>

        {isConfigured ? (
          <div className="p-4 bg-green-50 rounded">
            <p className="font-semibold text-green-800">
              Configured: {currentConfig.provider === 'gitlab' ? 'GitLab project' : 'GitHub repository'} {currentConfig.projectId}
            </p>
            {plan?.syncMetadata?.lastSyncedAt && (
              <p className="text-sm text-gray-600 mt-1">
                Last synced: {formatRelativeTime(plan.syncMetadata.lastSyncedAt)}
              </p>
            )}
            <button
              onClick={() => {/* Clear config */}}
              className="mt-2 text-sm text-red-600 hover:underline"
            >
              Clear Configuration
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">
                Provider
              </label>
              <select
                value={config.provider}
                onChange={e => setConfig({ ...config, provider: e.target.value as Provider })}
                className="w-full"
              >
                <option value="gitlab">GitLab</option>
                <option value="github">GitHub</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium mb-1">
                {config.provider === 'gitlab' ? 'Project ID' : 'Repository'}
              </label>
              <input
                type="text"
                value={config.projectId}
                onChange={e => setConfig({ ...config, projectId: e.target.value })}
                placeholder={config.provider === 'gitlab' ? '12345' : 'owner/repo'}
                className="w-full"
              />
              <p className="text-xs text-gray-500 mt-1">
                {config.provider === 'gitlab'
                  ? 'Numeric project ID from GitLab'
                  : 'Format: owner/repository'}
              </p>
            </div>

            <button
              onClick={handleTestConnection}
              disabled={!config.projectId || testStatus === 'loading'}
              className="w-full"
            >
              {testStatus === 'loading' ? 'Testing...' : 'Test Connection'}
            </button>

            {testStatus !== 'idle' && (
              <div
                className={`p-3 rounded ${
                  testStatus === 'success'
                    ? 'bg-green-50 text-green-800'
                    : 'bg-red-50 text-red-800'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span>{testStatus === 'success' ? '✓' : '✗'}</span>
                  <span>{testMessage}</span>
                </div>
              </div>
            )}

            <button
              onClick={handleSave}
              disabled={!canSave || saveSyncSettings.isPending}
              className="w-full"
            >
              {saveSyncSettings.isPending ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </div>
    );
  }

  function validateProjectId(provider: Provider, projectId: string): string | null {
    if (!projectId.trim()) {
      return 'Project ID is required';
    }

    if (provider === 'gitlab') {
      if (!/^\d+$/.test(projectId)) {
        return 'GitLab project ID must be numeric';
      }
    }

    if (provider === 'github') {
      if (!/^[^/]+\/[^/]+$/.test(projectId)) {
        return 'GitHub repository must be in format: owner/repo';
      }
    }

    return null;
  }
  ```

- Backend API for test connection:
  ```typescript
  // POST /api/plans/:id/sync/test
  interface TestConnectionRequest {
    provider: 'gitlab' | 'github';
    projectId: string;
  }

  interface TestConnectionResponse {
    success: boolean;
    projectName: string;
    projectUrl: string;
  }
  ```

- RemoteRef format: `"gitlab:12345"` or `"github:facebook/react"`
- Show warning if backend tokens not configured: "Sync not available. Configure tokens in backend."
- Consider adding "Quick Setup" guide with links to GitLab/GitHub token creation
- Add tooltip explaining project ID (where to find it in GitLab/GitHub)

## References

- Backend API: `POST /api/plans/:id/sync/test`, `PUT /api/plans/:id`
- RemoteRef value object: `src/domain/planning/value-objects/remote-ref.ts`
- Backend sync configuration: `GITLAB_TOKEN`, `GITHUB_TOKEN` env vars

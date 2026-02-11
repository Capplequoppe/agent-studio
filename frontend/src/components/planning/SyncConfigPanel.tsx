import { useState } from 'react';
import { usePlan, useUpdatePlan } from '../../api/hooks/usePlans';
import { useTestConnection } from '../../api/hooks/useSync';
import {
  type Provider,
  formatRemoteRef,
  parseRemoteRef,
  validateProjectId,
} from '../../utils/sync-validation';
import { Button } from '../ui/Button';
import { Input } from '../ui/Input';
import { Select, type SelectOption } from '../ui/Select';

interface SyncConfigPanelProps {
  planId: string;
}

type TestStatus = 'idle' | 'loading' | 'success' | 'error';

const PROVIDER_OPTIONS: readonly SelectOption[] = [
  { value: 'gitlab', label: 'GitLab' },
  { value: 'github', label: 'GitHub' },
];

/**
 * Sync Configuration Panel
 *
 * Allows users to configure remote provider integration (GitLab/GitHub)
 * for bidirectional synchronization.
 */
export function SyncConfigPanel({ planId }: SyncConfigPanelProps) {
  const { data: plan } = usePlan(planId);
  const updatePlan = useUpdatePlan(planId);
  const testConnection = useTestConnection(planId);

  // Parse existing remote ref from plan
  const existingConfig = parseRemoteRef(plan?.remoteRef);

  // Local state for configuration form
  const [provider, setProvider] = useState<Provider>(
    existingConfig?.provider ?? 'gitlab',
  );
  const [projectId, setProjectId] = useState(existingConfig?.projectId ?? '');
  const [testStatus, setTestStatus] = useState<TestStatus>('idle');
  const [testMessage, setTestMessage] = useState('');
  const [isEditing, setIsEditing] = useState(!existingConfig);

  // Validation
  const validationError = validateProjectId(provider, projectId);
  const canTest = !validationError && projectId.trim().length > 0;
  const canSave = testStatus === 'success';

  // Provider-specific labels
  const inputLabel = provider === 'gitlab' ? 'Project ID' : 'Repository';
  const inputPlaceholder = provider === 'gitlab' ? '12345' : 'owner/repo';
  const helpText =
    provider === 'gitlab'
      ? 'Numeric project ID from GitLab'
      : 'Format: owner/repository';

  // Handle test connection
  const handleTestConnection = () => {
    if (!canTest) {
      setTestStatus('error');
      setTestMessage(validationError ?? 'Invalid input');
      return;
    }

    setTestStatus('loading');
    testConnection.mutate(
      { provider, projectId },
      {
        onSuccess: (data) => {
          setTestStatus('success');
          const providerName = provider === 'gitlab' ? 'project' : 'repository';
          setTestMessage(
            `Connection successful - Found ${providerName}: ${data.projectName}`,
          );
        },
        onError: (error) => {
          setTestStatus('error');
          setTestMessage(
            `Connection failed: ${error.message || 'Unknown error'}`,
          );
        },
      },
    );
  };

  // Handle save settings
  const handleSave = () => {
    if (!canSave) return;

    const remoteRef = formatRemoteRef(provider, projectId);
    updatePlan.mutate(
      { remoteRef },
      {
        onSuccess: () => {
          setIsEditing(false);
          setTestStatus('idle');
          setTestMessage('');
        },
      },
    );
  };

  // Handle clear configuration
  const handleClear = () => {
    if (
      !window.confirm(
        'This will disconnect from the remote provider. Are you sure?',
      )
    ) {
      return;
    }

    updatePlan.mutate(
      { remoteRef: null },
      {
        onSuccess: () => {
          setIsEditing(true);
          setTestStatus('idle');
          setTestMessage('');
          setProjectId('');
        },
      },
    );
  };

  // Handle provider change
  const handleProviderChange = (newProvider: Provider) => {
    setProvider(newProvider);
    setTestStatus('idle');
    setTestMessage('');
  };

  // Handle project ID change
  const handleProjectIdChange = (value: string) => {
    setProjectId(value);
    setTestStatus('idle');
    setTestMessage('');
  };

  const isConfigured = !!existingConfig && !isEditing;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h3 className="text-lg font-semibold text-gray-900">
          Sync Configuration
        </h3>
        <p className="mt-1 text-sm text-gray-600">
          Connect this plan to GitLab or GitHub for bidirectional
          synchronization.
        </p>
      </div>

      {/* Configured State */}
      {isConfigured && existingConfig && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-4">
          <div className="flex items-start justify-between">
            <div>
              <p className="font-semibold text-green-800">
                Configured:{' '}
                {existingConfig.provider === 'gitlab'
                  ? 'GitLab project'
                  : 'GitHub repository'}{' '}
                {existingConfig.projectId}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="text-sm text-green-700 hover:underline"
            >
              Change Settings
            </button>
          </div>
          <div className="mt-3 flex gap-2">
            <Button
              type="button"
              onClick={handleClear}
              variant="secondary"
              size="sm"
              disabled={updatePlan.isPending}
            >
              Clear Configuration
            </Button>
          </div>
        </div>
      )}

      {/* Configuration Form */}
      {!isConfigured && (
        <div className="space-y-4">
          {/* Provider Selection */}
          <div>
            <Select
              label="Provider"
              id="provider"
              value={provider}
              onChange={(value) => handleProviderChange(value as Provider)}
              options={PROVIDER_OPTIONS}
              disabled={testStatus === 'loading' || updatePlan.isPending}
            />
          </div>

          {/* Project ID Input */}
          <div>
            <Input
              label={inputLabel}
              id="projectId"
              type="text"
              value={projectId}
              onChange={(value) => handleProjectIdChange(value)}
              placeholder={inputPlaceholder}
              disabled={testStatus === 'loading' || updatePlan.isPending}
              error={
                projectId.length > 0 && validationError ? validationError : ''
              }
            />
            <p className="mt-1 text-xs text-gray-500">{helpText}</p>
          </div>

          {/* Test Connection Button */}
          <Button
            type="button"
            onClick={handleTestConnection}
            disabled={!canTest || testStatus === 'loading'}
            className="w-full"
          >
            {testStatus === 'loading' ? 'Testing...' : 'Test Connection'}
          </Button>

          {/* Test Status Message */}
          {testStatus !== 'idle' && (
            <div
              className={`rounded-lg p-3 ${
                testStatus === 'success'
                  ? 'bg-green-50 text-green-800'
                  : testStatus === 'error'
                    ? 'bg-red-50 text-red-800'
                    : 'bg-gray-50 text-gray-800'
              }`}
            >
              <div className="flex items-center gap-2">
                <span className="text-lg">
                  {testStatus === 'success' ? '✓' : '✗'}
                </span>
                <span className="text-sm">{testMessage}</span>
              </div>
            </div>
          )}

          {/* Save Settings Button */}
          <Button
            type="button"
            onClick={handleSave}
            disabled={!canSave || updatePlan.isPending}
            className="w-full"
            variant="primary"
          >
            {updatePlan.isPending ? 'Saving...' : 'Save Settings'}
          </Button>

          {/* Cancel Button (only shown when editing existing config) */}
          {existingConfig && (
            <Button
              type="button"
              onClick={() => {
                setIsEditing(false);
                setProvider(existingConfig.provider);
                setProjectId(existingConfig.projectId);
                setTestStatus('idle');
                setTestMessage('');
              }}
              variant="secondary"
              className="w-full"
            >
              Cancel
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

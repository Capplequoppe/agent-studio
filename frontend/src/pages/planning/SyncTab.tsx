import { useParams } from 'react-router-dom';
import { SyncActions } from '../../components/planning/SyncActions';
import { SyncConfigPanel } from '../../components/planning/SyncConfigPanel';
import { validateUUIDParam } from '../../utils/validation';

/**
 * Sync Tab
 *
 * Allows users to configure remote provider integration (GitLab/GitHub)
 * for bidirectional synchronization.
 */
export function SyncTab() {
  const { id } = useParams<{ id: string }>();
  const planId = validateUUIDParam(id, 'Plan ID');

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <SyncConfigPanel planId={planId} />
      <SyncActions planId={planId} />
    </div>
  );
}

import { useParams } from 'react-router-dom';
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
    <div className="mx-auto max-w-2xl">
      <SyncConfigPanel planId={planId} />
    </div>
  );
}

import { NavLink, Outlet, useParams } from 'react-router-dom';
import { validateUUIDParam } from '../../utils/validation';

/**
 * Plan Detail Page with nested tabs
 *
 * Placeholder component for Phase 1 - full implementation in Phase 2
 */
export function PlanDetailPage() {
  const { id } = useParams();

  // Validate UUID parameter (throws error if invalid, caught by error boundary)
  const planId = validateUUIDParam(id, 'Plan ID');

  const tabs = [
    { path: 'epics', label: 'Epics' },
    { path: 'work-items', label: 'Work Items' },
    { path: 'kanban', label: 'Kanban' },
    { path: 'dependencies', label: 'Dependencies' },
    { path: 'sync', label: 'Sync' },
  ];

  return (
    <div>
      <h1 className="text-3xl font-bold mb-6">Plan: {planId}</h1>

      {/* Tab Navigation */}
      <div className="border-b border-gray-200 mb-6">
        <nav className="flex gap-8">
          {tabs.map(({ path, label }) => (
            <NavLink
              key={path}
              to={path}
              className={({ isActive }) =>
                `py-4 px-1 border-b-2 font-medium text-sm transition-colors ${
                  isActive
                    ? 'border-primary-600 text-primary-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </div>

      {/* Nested route content */}
      <Outlet />
    </div>
  );
}

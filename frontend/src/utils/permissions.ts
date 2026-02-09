import { useAuth } from '../contexts/AuthContext';

type Role = 'admin' | 'editor' | 'viewer';

type Permission =
  | 'create:identity'
  | 'edit:identity'
  | 'delete:identity'
  | 'create:skill'
  | 'edit:skill'
  | 'delete:skill'
  | 'create:subagent'
  | 'edit:subagent'
  | 'delete:subagent'
  | 'create:task'
  | 'edit:task'
  | 'delete:task'
  | 'create:session'
  | 'edit:session'
  | 'delete:session';

/**
 * Role-based permissions matrix
 *
 * Defines which actions each role can perform
 */
const rolePermissions: Record<Role, Permission[]> = {
  admin: [
    'create:identity',
    'edit:identity',
    'delete:identity',
    'create:skill',
    'edit:skill',
    'delete:skill',
    'create:subagent',
    'edit:subagent',
    'delete:subagent',
    'create:task',
    'edit:task',
    'delete:task',
    'create:session',
    'edit:session',
    'delete:session',
  ],
  editor: [
    'create:identity',
    'edit:identity',
    'create:skill',
    'edit:skill',
    'create:subagent',
    'edit:subagent',
    'create:task',
    'edit:task',
    'create:session',
    'edit:session',
  ],
  viewer: [], // No write permissions
};

/**
 * Check if user has permission
 *
 * @param role - User role
 * @param permission - Permission to check
 * @returns true if user has permission, false otherwise
 */
export function hasPermission(role: Role, permission: Permission): boolean {
  return rolePermissions[role].includes(permission);
}

/**
 * Hook to check permissions in components
 *
 * @param permission - Permission to check
 * @returns true if current user has permission, false otherwise
 *
 * @example
 * ```tsx
 * function IdentityActions({ identityId }: { identityId: string }) {
 *   const canEdit = usePermission('edit:identity');
 *   const canDelete = usePermission('delete:identity');
 *
 *   return (
 *     <div>
 *       {canEdit && <button>Edit Identity</button>}
 *       {canDelete && <button>Delete Identity</button>}
 *     </div>
 *   );
 * }
 * ```
 */
export function usePermission(permission: Permission): boolean {
  const { user } = useAuth();
  if (!user) return false;
  return hasPermission(user.role, permission);
}

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';

interface UIState {
  // Modal state
  isCreateIdentityModalOpen: boolean;
  openCreateIdentityModal: () => void;
  closeCreateIdentityModal: () => void;

  // Filter state
  selectedFilter: string | null;
  setSelectedFilter: (filter: string | null) => void;

  // View preferences
  viewMode: 'grid' | 'list';
  setViewMode: (mode: 'grid' | 'list') => void;

  // Sidebar state
  isSidebarCollapsed: boolean;
  toggleSidebar: () => void;
}

/**
 * Local UI state store
 *
 * Use for: modal state, filters, view preferences, transient UI state
 * DO NOT use for: server data (use React Query), form state (use React Hook Form)
 *
 * @example
 * ```tsx
 * function MyComponent() {
 *   const { isCreateIdentityModalOpen, openCreateIdentityModal } = useUIStore();
 *
 *   return (
 *     <button onClick={openCreateIdentityModal}>
 *       Create Identity
 *     </button>
 *   );
 * }
 * ```
 */
export const useUIStore = create<UIState>()(
  devtools(
    (set) => ({
      // Modal state
      isCreateIdentityModalOpen: false,
      openCreateIdentityModal: () => set({ isCreateIdentityModalOpen: true }),
      closeCreateIdentityModal: () => set({ isCreateIdentityModalOpen: false }),

      // Filter state
      selectedFilter: null,
      setSelectedFilter: (filter) => set({ selectedFilter: filter }),

      // View preferences
      viewMode: 'grid',
      setViewMode: (mode) => set({ viewMode: mode }),

      // Sidebar state
      isSidebarCollapsed: false,
      toggleSidebar: () =>
        set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
    }),
    { name: 'UI Store' },
  ),
);

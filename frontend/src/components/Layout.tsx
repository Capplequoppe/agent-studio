import {
  Bot,
  FolderKanban,
  Home,
  ListTodo,
  Menu,
  Sparkles,
  Terminal,
  User,
  X,
  Zap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useFocusTrap } from '../hooks/useFocusTrap';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { SearchBar } from './search/SearchBar';
import { OfflineIndicator } from './ui/OfflineIndicator';
import { SkipToContent } from './ui/SkipToContent';

interface LayoutProps {
  children: ReactNode;
}

const navItems = [
  { to: '/', icon: Home, label: 'Dashboard' },
  { to: '/personas', icon: User, label: 'Personas' },
  { to: '/skills', icon: Sparkles, label: 'Skills' },
  { to: '/subagents', icon: Bot, label: 'SubAgents' },
  { to: '/tasks', icon: ListTodo, label: 'Tasks' },
  { to: '/sessions', icon: Terminal, label: 'Sessions' },
  { to: '/plans', icon: FolderKanban, label: 'Plans' },
];

export function Layout({ children }: LayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const isMobile = useMediaQuery('(max-width: 767px)');
  const location = useLocation();
  const sidebarRef = useFocusTrap<HTMLElement>(isMobile && isSidebarOpen);

  // Auto-close sidebar on navigation (mobile only)
  // biome-ignore lint/correctness/useExhaustiveDependencies: We only want to close on location change
  useEffect(() => {
    if (isMobile && isSidebarOpen) {
      setIsSidebarOpen(false);
    }
  }, [location.pathname]);

  // Prevent body scroll when mobile sidebar is open
  useEffect(() => {
    if (isMobile && isSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isMobile, isSidebarOpen]);

  // Close sidebar on Escape key
  useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isMobile && isSidebarOpen) {
        setIsSidebarOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isMobile, isSidebarOpen]);

  const toggleSidebar = () => {
    setIsSidebarOpen((prev) => !prev);
  };

  const closeSidebar = () => {
    setIsSidebarOpen(false);
  };

  return (
    <>
      <SkipToContent />
      <OfflineIndicator />
      <div className="min-h-screen flex">
        {/* Backdrop overlay (mobile only) */}
        {isMobile && isSidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={closeSidebar}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                closeSidebar();
              }
            }}
            aria-hidden="true"
          />
        )}

        {/* Sidebar */}
        <aside
          ref={sidebarRef}
          className={`
            w-72 bg-surface-900 text-white p-6 flex flex-col
            ${isMobile ? 'fixed inset-y-0 left-0 z-50 transform transition-transform duration-300' : ''}
            ${isMobile && !isSidebarOpen ? '-translate-x-full' : 'translate-x-0'}
          `}
          aria-label="Main navigation"
        >
          <div className="flex items-center justify-between gap-3 mb-10">
            <div className="flex items-center gap-3">
              <div
                className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary-400 to-accent-500 flex items-center justify-center"
                aria-hidden="true"
              >
                <Zap className="w-7 h-7 text-white" />
              </div>
              <div>
                <h1 className="font-bold text-xl">Agent Studio</h1>
                <p className="text-surface-400 text-sm">Identity Manager</p>
              </div>
            </div>
            {/* Close button (mobile only) */}
            {isMobile && (
              <button
                type="button"
                onClick={closeSidebar}
                className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-white/10 transition-colors"
                aria-label="Close navigation menu"
              >
                <X className="w-6 h-6" aria-hidden="true" />
              </button>
            )}
          </div>

          <nav className="flex-1 space-y-2" aria-label="Primary navigation">
            {navItems.map(({ to, icon: Icon, label }) => (
              <NavLink
                key={to}
                to={to}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200
                  ${
                    isActive
                      ? 'bg-white/10 text-white'
                      : 'text-surface-400 hover:text-white hover:bg-white/5'
                  }`
                }
              >
                <Icon className="w-5 h-5" aria-hidden="true" />
                <span className="font-medium">{label}</span>
              </NavLink>
            ))}
          </nav>

          <div className="pt-6 border-t border-surface-700">
            <a
              href="/api/swagger"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 px-4 py-3 rounded-xl text-surface-400 hover:text-white hover:bg-white/5 transition-all duration-200"
            >
              <Zap className="w-5 h-5" aria-hidden="true" />
              <span className="font-medium">API Docs</span>
            </a>
          </div>
        </aside>

        {/* Main Content */}
        <div className="flex-1 flex flex-col overflow-auto">
          {/* Header with search bar */}
          <header className="border-b border-gray-200 px-4 md:px-8 py-4 bg-white">
            <div className="flex items-center justify-between md:justify-end gap-4">
              {/* Hamburger menu button (mobile only) */}
              {isMobile && (
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="w-11 h-11 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors"
                  aria-label="Open navigation menu"
                  aria-expanded={isSidebarOpen}
                >
                  <Menu className="w-6 h-6" aria-hidden="true" />
                </button>
              )}
              <SearchBar />
            </div>
          </header>

          {/* Page content */}
          <main id="main-content" className="flex-1 p-8" tabIndex={-1}>
            {children}
          </main>
        </div>
      </div>
    </>
  );
}

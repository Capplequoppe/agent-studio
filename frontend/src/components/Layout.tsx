import {
  Bot,
  FolderKanban,
  Home,
  ListTodo,
  Sparkles,
  Terminal,
  User,
  Zap,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { NavLink } from 'react-router-dom';
import { SearchBar } from './search/SearchBar';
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
  return (
    <>
      <SkipToContent />
      <div className="min-h-screen flex">
        {/* Sidebar */}
        <aside
          className="w-72 bg-surface-900 text-white p-6 flex flex-col"
          aria-label="Main navigation"
        >
          <div className="flex items-center gap-3 mb-10">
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
          <header className="border-b border-gray-200 px-8 py-4 bg-white">
            <div className="flex items-center justify-end">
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

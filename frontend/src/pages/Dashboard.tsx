import { useQuery } from '@tanstack/react-query';
import { Bot, Sparkles, TrendingUp, User } from 'lucide-react';
import { Link } from 'react-router-dom';
import { identitiesApi, skillsApi, subAgentsApi } from '../api/client';
import { ActivityFeed } from '../components/dashboard/ActivityFeed';
import { PlanOverviewSection } from '../components/dashboard/PlanOverviewSection';
import { UnblockedItemsWidget } from '../components/dashboard/UnblockedItemsWidget';
import { useDocumentTitle } from '../hooks/useDocumentTitle';

export function Dashboard() {
  useDocumentTitle('Dashboard');
  const { data: identities = [] } = useQuery({
    queryKey: ['identities'],
    queryFn: identitiesApi.getAll,
  });

  const { data: skills = [] } = useQuery({
    queryKey: ['skills'],
    queryFn: skillsApi.getAll,
  });

  const { data: subAgents = [] } = useQuery({
    queryKey: ['subAgents'],
    queryFn: subAgentsApi.getAll,
  });

  const stats = [
    {
      label: 'Personas',
      value: identities.length,
      icon: User,
      color: 'from-rose-400 to-pink-500',
      link: '/personas',
    },
    {
      label: 'Skills',
      value: skills.length,
      icon: Sparkles,
      color: 'from-amber-400 to-orange-500',
      link: '/skills',
    },
    {
      label: 'SubAgents',
      value: subAgents.length,
      icon: Bot,
      color: 'from-cyan-400 to-blue-500',
      link: '/subagents',
    },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-surface-900 mb-2">
          Welcome to Agent Studio
        </h1>
        <p className="text-surface-500 text-lg">
          Create and manage AI personas with unique identities and capabilities
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.link}
            className="card group cursor-pointer"
          >
            <div className="p-6 flex items-center gap-4">
              <div
                className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${stat.color}
                            flex items-center justify-center text-white
                            group-hover:scale-110 transition-transform duration-300`}
              >
                <stat.icon className="w-7 h-7" />
              </div>
              <div>
                <p className="text-surface-500 text-sm font-medium">
                  {stat.label}
                </p>
                <p className="text-3xl font-bold text-surface-900">
                  {stat.value}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>

      {/* Dashboard Grid: Unblocked Items + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
        {/* Unblocked Items Widget */}
        <div className="lg:col-span-1">
          <UnblockedItemsWidget />
        </div>

        {/* Quick Actions */}
        <div className="card p-8 lg:col-span-1">
          <div className="flex items-center gap-3 mb-6">
            <TrendingUp className="w-6 h-6 text-primary-500" />
            <h2 className="text-xl font-bold text-surface-900">
              Quick Actions
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-4">
            <Link
              to="/personas/new"
              className="p-6 rounded-xl border-2 border-dashed border-surface-200 hover:border-primary-400 hover:bg-primary-50/50 transition-all duration-200 text-center group"
            >
              <div className="w-12 h-12 rounded-full bg-primary-100 mx-auto mb-3 flex items-center justify-center group-hover:scale-110 transition-transform">
                <User className="w-6 h-6 text-primary-600" />
              </div>
              <p className="font-semibold text-surface-900">Create Persona</p>
              <p className="text-surface-500 text-sm mt-1">
                Define a new AI identity
              </p>
            </Link>

            <Link
              to="/skills/new"
              className="p-6 rounded-xl border-2 border-dashed border-surface-200 hover:border-amber-400 hover:bg-amber-50/50 transition-all duration-200 text-center group"
            >
              <div className="w-12 h-12 rounded-full bg-amber-100 mx-auto mb-3 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Sparkles className="w-6 h-6 text-amber-600" />
              </div>
              <p className="font-semibold text-surface-900">Add Skill</p>
              <p className="text-surface-500 text-sm mt-1">
                Create reusable capabilities
              </p>
            </Link>

            <Link
              to="/subagents/new"
              className="p-6 rounded-xl border-2 border-dashed border-surface-200 hover:border-cyan-400 hover:bg-cyan-50/50 transition-all duration-200 text-center group"
            >
              <div className="w-12 h-12 rounded-full bg-cyan-100 mx-auto mb-3 flex items-center justify-center group-hover:scale-110 transition-transform">
                <Bot className="w-6 h-6 text-cyan-600" />
              </div>
              <p className="font-semibold text-surface-900">
                Configure SubAgent
              </p>
              <p className="text-surface-500 text-sm mt-1">
                Set up specialized agents
              </p>
            </Link>
          </div>
        </div>
      </div>

      {/* Plan Overview Section */}
      <div className="mb-10">
        <PlanOverviewSection />
      </div>

      {/* Two Column Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-10">
        {/* Recent Personas */}
        {identities.length > 0 && (
          <div className="card p-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-surface-900">
                Recent Personas
              </h2>
              <Link
                to="/personas"
                className="text-primary-600 hover:text-primary-700 font-medium"
              >
                View all
              </Link>
            </div>

            <div className="space-y-4">
              {identities.slice(0, 3).map((identity) => (
                <Link
                  key={identity.id}
                  to={`/personas/${identity.id}`}
                  className="flex items-center gap-4 p-4 rounded-xl hover:bg-surface-50 transition-colors"
                >
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-400 to-purple-500 flex items-center justify-center text-white font-bold">
                    {identity.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-surface-900 truncate">
                      {identity.name}
                    </p>
                    <p className="text-surface-500 text-sm truncate">
                      {identity.description}
                    </p>
                  </div>
                  <div className="text-surface-400 text-sm">
                    {identity.skillRefs.length} skills
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Activity Feed */}
        <ActivityFeed />
      </div>
    </div>
  );
}

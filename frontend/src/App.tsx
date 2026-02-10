import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { RouteErrorBoundary } from './components/error-boundaries';
import { Layout } from './components/Layout';
import { LoadingSpinner } from './components/LoadingSpinner';
import { NotFoundPage } from './pages/NotFoundPage';

// Lazy load all route components for code splitting
const Dashboard = lazy(() =>
  import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })),
);
const PersonasPage = lazy(() =>
  import('./pages/PersonasPage').then((m) => ({ default: m.PersonasPage })),
);
const PersonaFormPage = lazy(() =>
  import('./pages/PersonaFormPage').then((m) => ({
    default: m.PersonaFormPage,
  })),
);
const SkillsPage = lazy(() =>
  import('./pages/SkillsPage').then((m) => ({ default: m.SkillsPage })),
);
const SkillFormPage = lazy(() =>
  import('./pages/SkillFormPage').then((m) => ({ default: m.SkillFormPage })),
);
const SubAgentsPage = lazy(() =>
  import('./pages/SubAgentsPage').then((m) => ({ default: m.SubAgentsPage })),
);
const SubAgentFormPage = lazy(() =>
  import('./pages/SubAgentFormPage').then((m) => ({
    default: m.SubAgentFormPage,
  })),
);
const TasksPage = lazy(() =>
  import('./pages/TasksPage').then((m) => ({ default: m.TasksPage })),
);
const TaskFormPage = lazy(() =>
  import('./pages/TaskFormPage').then((m) => ({ default: m.TaskFormPage })),
);
const SessionsPage = lazy(() =>
  import('./pages/SessionsPage').then((m) => ({ default: m.SessionsPage })),
);
const SessionDetailsPage = lazy(() =>
  import('./pages/SessionDetailsPage').then((m) => ({
    default: m.SessionDetailsPage,
  })),
);

// Planning pages
const PlansPage = lazy(() =>
  import('./pages/planning/PlansPage').then((m) => ({ default: m.PlansPage })),
);
const PlanFormPage = lazy(() =>
  import('./pages/planning/PlanFormPage').then((m) => ({
    default: m.PlanFormPage,
  })),
);
const PlanDetailPage = lazy(() =>
  import('./pages/planning/PlanDetailPage').then((m) => ({
    default: m.PlanDetailPage,
  })),
);
const EpicsTab = lazy(() =>
  import('./pages/planning/EpicsTab').then((m) => ({ default: m.EpicsTab })),
);
const WorkItemsTab = lazy(() =>
  import('./pages/planning/WorkItemsTab').then((m) => ({
    default: m.WorkItemsTab,
  })),
);
const KanbanBoardPage = lazy(() =>
  import('./pages/planning/KanbanBoardPage').then((m) => ({
    default: m.KanbanBoardPage,
  })),
);
const DependencyGraphPage = lazy(() =>
  import('./pages/planning/DependencyGraphPage').then((m) => ({
    default: m.DependencyGraphPage,
  })),
);
const SyncTab = lazy(() =>
  import('./pages/planning/SyncTab').then((m) => ({ default: m.SyncTab })),
);

function App() {
  return (
    <Layout>
      <Suspense fallback={<LoadingSpinner />}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/personas" element={<PersonasPage />} />
          <Route path="/personas/:id" element={<PersonaFormPage />} />
          <Route path="/skills" element={<SkillsPage />} />
          <Route path="/skills/:id" element={<SkillFormPage />} />
          <Route path="/subagents" element={<SubAgentsPage />} />
          <Route path="/subagents/:id" element={<SubAgentFormPage />} />
          <Route path="/tasks" element={<TasksPage />} />
          <Route path="/tasks/:id" element={<TaskFormPage />} />
          <Route path="/sessions" element={<SessionsPage />} />
          <Route path="/sessions/:id" element={<SessionDetailsPage />} />

          {/* Planning routes with error boundaries */}
          <Route
            path="/plans"
            element={<PlansPage />}
            errorElement={<RouteErrorBoundary />}
          />
          <Route
            path="/plans/new"
            element={<PlanFormPage />}
            errorElement={<RouteErrorBoundary />}
          />
          <Route
            path="/plans/:id/edit"
            element={<PlanFormPage />}
            errorElement={<RouteErrorBoundary />}
          />
          <Route
            path="/plans/:id"
            element={<PlanDetailPage />}
            errorElement={<RouteErrorBoundary />}
          >
            {/* Default redirect to epics tab */}
            <Route index element={<Navigate to="epics" replace />} />

            {/* Nested tabs */}
            <Route path="epics" element={<EpicsTab />} />
            <Route path="work-items" element={<WorkItemsTab />} />
            <Route path="kanban" element={<KanbanBoardPage />} />
            <Route path="dependencies" element={<DependencyGraphPage />} />
            <Route path="sync" element={<SyncTab />} />
          </Route>

          {/* 404 catch-all route */}
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

export default App;

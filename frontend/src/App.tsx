import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { PersonaFormPage } from './pages/PersonaFormPage';
import { PersonasPage } from './pages/PersonasPage';
import { SessionDetailsPage } from './pages/SessionDetailsPage';
import { SessionsPage } from './pages/SessionsPage';
import { SkillFormPage } from './pages/SkillFormPage';
import { SkillsPage } from './pages/SkillsPage';
import { SubAgentFormPage } from './pages/SubAgentFormPage';
import { SubAgentsPage } from './pages/SubAgentsPage';
import { TaskFormPage } from './pages/TaskFormPage';
import { TasksPage } from './pages/TasksPage';

function App() {
  return (
    <Layout>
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
      </Routes>
    </Layout>
  );
}

export default App;

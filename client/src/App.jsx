import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/authStore';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Pipeline from './pages/Pipeline';
import Leads from './pages/Leads';
import LeadInbox from './pages/LeadInbox';
import MyDay from './pages/MyDay';
import Activities from './pages/Activities';
import Notes from './pages/Notes';
import Teams from './pages/Teams';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import DealView from './pages/DealView';

function PrivateRoute({ children }) {
  const { isAuthenticated, isLoading } = useAuthStore();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return isAuthenticated ? children : <Navigate to="/login" replace />;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      
      <Route
        path="/*"
        element={
          <PrivateRoute>
            <Layout>
              <Routes>
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="/dashboard" element={<Dashboard />} />
                <Route path="/pipeline" element={<Pipeline />} />
                <Route path="/leads" element={<Leads />} />
                <Route path="/inbox" element={<LeadInbox />} />
                <Route path="/my-day" element={<MyDay />} />
                <Route path="/activities" element={<Activities />} />
                <Route path="/notes" element={<Notes />} />
                <Route path="/teams" element={<Teams />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings/*" element={<Settings />} />
                <Route path="/deal/:id" element={<DealView />} />
              </Routes>
            </Layout>
          </PrivateRoute>
        }
      />
    </Routes>
  );
}

export default App;

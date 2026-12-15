import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import PublicLayout from './components/layout/PublicLayout';
import { roleHome } from './utils/constants';

import HomePage from './pages/public/HomePage';
import AboutPage from './pages/public/AboutPage';
import ServicesPage from './pages/public/ServicesPage';
import ProjectsPage from './pages/public/ProjectsPage';
import InquiryPage from './pages/public/InquiryPage';
import TrackPage from './pages/public/TrackPage';
import ContactPage from './pages/public/ContactPage';
import StaffLoginPage from './pages/public/StaffLoginPage';

import DashboardOverview from './pages/dashboard/DashboardOverview';
import LeadsPage from './pages/dashboard/LeadsPage';
import DashboardProjectsPage from './pages/dashboard/ProjectsPage';
import ResourcesPage from './pages/dashboard/ResourcesPage';
import FieldLogPage from './pages/dashboard/FieldLogPage';
import AdminPage from './pages/dashboard/AdminPage';
import MessagesPage from './pages/dashboard/MessagesPage';
import ModelPreviewsPage from './pages/dashboard/ModelPreviewsPage';
import PortfolioManagePage from './pages/dashboard/PortfolioManagePage';
import ProfilePage from './pages/dashboard/ProfilePage';

function RoleHomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={roleHome(user?.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/projects" element={<ProjectsPage />} />
            <Route path="/inquiry" element={<InquiryPage />} />
            <Route path="/track" element={<TrackPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/staff/login" element={<StaffLoginPage />} />

            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<RoleHomeRedirect />} />

              {/* Admin area */}
              <Route path="/dashboard/admin" element={<RoleRoute roles={['admin']} />}>
                <Route index element={<DashboardOverview />} />
                <Route path="leads" element={<LeadsPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="projects" element={<DashboardProjectsPage />} />
                <Route path="resources" element={<ResourcesPage />} />
                <Route path="field" element={<FieldLogPage />} />
                <Route path="portfolio" element={<PortfolioManagePage />} />
                <Route path="models" element={<ModelPreviewsPage />} />
                <Route path="staff" element={<AdminPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* Technical & Management Staff area */}
              <Route path="/dashboard/operations" element={<RoleRoute roles={['staff']} />}>
                <Route index element={<DashboardOverview />} />
                <Route path="leads" element={<LeadsPage />} />
                <Route path="messages" element={<MessagesPage />} />
                <Route path="projects" element={<DashboardProjectsPage />} />
                <Route path="resources" element={<ResourcesPage />} />
                <Route path="field" element={<FieldLogPage />} />
                <Route path="portfolio" element={<PortfolioManagePage />} />
                <Route path="models" element={<ModelPreviewsPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>

              {/* On-Site Supervisor area — field progress only (no Portfolio) */}
              <Route path="/dashboard/supervisor" element={<RoleRoute roles={['supervisor']} />}>
                <Route index element={<DashboardOverview />} />
                <Route path="projects" element={<DashboardProjectsPage />} />
                <Route path="field" element={<FieldLogPage />} />
                <Route path="profile" element={<ProfilePage />} />
              </Route>
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

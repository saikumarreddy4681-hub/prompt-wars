import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import ProtectedRoute from './components/ProtectedRoute';
import AdminProtectedRoute from './components/AdminProtectedRoute';

import LandingPage from './pages/LandingPage';
import { AboutPage, HowItWorksPage, FeaturesPage } from './pages/PublicInfoPages';
import TeamPage from './pages/TeamPage';
import RegisterPage from './pages/RegisterPage';
import LoginPage from './pages/LoginPage';
import AdminLoginPage from './pages/AdminLoginPage';
import AdminRegisterPage from './pages/AdminRegisterPage';

import UserDashboard from './pages/UserDashboard';
import ReportLostPage from './pages/ReportLostPage';
import ReportFoundPage from './pages/ReportFoundPage';
import MatchResultsPage from './pages/MatchResultsPage';
import VerificationHubPage from './pages/VerificationHubPage';
import OwnershipVerificationPage from './pages/OwnershipVerificationPage';
import NotificationsPage from './pages/NotificationsPage';
import MyReportsPage from './pages/MyReportsPage';
import RecoveryTrackingPage from './pages/RecoveryTrackingPage';
import AgentActivityMonitorPage from './pages/AgentActivityMonitorPage';
import UserProfilePage from './pages/UserProfilePage';

import AdminDashboardPage from './pages/AdminDashboardPage';
import ManageReportsPage from './pages/ManageReportsPage';
import ManageUsersPage from './pages/ManageUsersPage';
import AdminMatchesPage from './pages/AdminMatchesPage';
import AdminVerificationsPage from './pages/AdminVerificationsPage';
import AdminRecoveryPage from './pages/AdminRecoveryPage';
import AdminSettingsPage from './pages/AdminSettingsPage';
import AnalyticsDashboardPage from './pages/AnalyticsDashboardPage';

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          {/* Public Pages */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/team" element={<TeamPage />} />
          <Route path="/how-it-works" element={<HowItWorksPage />} />
          <Route path="/features" element={<FeaturesPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/admin/login" element={<AdminLoginPage />} />
          <Route path="/admin/register" element={<AdminRegisterPage />} />

          {/* Student Pages */}
          <Route path="/dashboard" element={<ProtectedRoute><UserDashboard /></ProtectedRoute>} />
          <Route path="/report-lost" element={<ProtectedRoute><ReportLostPage /></ProtectedRoute>} />
          <Route path="/report-found" element={<ProtectedRoute><ReportFoundPage /></ProtectedRoute>} />
          <Route path="/detective-center" element={<ProtectedRoute><AgentActivityMonitorPage /></ProtectedRoute>} />
          <Route path="/agents" element={<ProtectedRoute><AgentActivityMonitorPage /></ProtectedRoute>} />
          <Route path="/matches" element={<ProtectedRoute><MatchResultsPage /></ProtectedRoute>} />
          <Route path="/my-reports" element={<ProtectedRoute><MyReportsPage /></ProtectedRoute>} />
          <Route path="/verification" element={<ProtectedRoute><VerificationHubPage /></ProtectedRoute>} />
          <Route path="/verification/:matchId" element={<ProtectedRoute><OwnershipVerificationPage /></ProtectedRoute>} />
          <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
          <Route path="/recovery" element={<ProtectedRoute><RecoveryTrackingPage /></ProtectedRoute>} />
          <Route path="/recoveries" element={<ProtectedRoute><RecoveryTrackingPage /></ProtectedRoute>} />
          <Route path="/profile" element={<ProtectedRoute><UserProfilePage /></ProtectedRoute>} />

          {/* Admin Pages */}
          <Route path="/admin" element={<AdminProtectedRoute><Navigate to="/admin/dashboard" replace /></AdminProtectedRoute>} />
          <Route path="/admin/dashboard" element={<AdminProtectedRoute><AdminDashboardPage /></AdminProtectedRoute>} />
          <Route path="/admin/students" element={<AdminProtectedRoute><ManageUsersPage /></AdminProtectedRoute>} />
          <Route path="/admin/users" element={<AdminProtectedRoute><ManageUsersPage /></AdminProtectedRoute>} />
          <Route path="/admin/lost-reports" element={<AdminProtectedRoute><ManageReportsPage defaultTab="lost" /></AdminProtectedRoute>} />
          <Route path="/admin/found-reports" element={<AdminProtectedRoute><ManageReportsPage defaultTab="found" /></AdminProtectedRoute>} />
          <Route path="/admin/reports" element={<AdminProtectedRoute><ManageReportsPage defaultTab="lost" /></AdminProtectedRoute>} />
          <Route path="/admin/matches" element={<AdminProtectedRoute><AdminMatchesPage /></AdminProtectedRoute>} />
          <Route path="/admin/verifications" element={<AdminProtectedRoute><AdminVerificationsPage /></AdminProtectedRoute>} />
          <Route path="/admin/recovery" element={<AdminProtectedRoute><AdminRecoveryPage /></AdminProtectedRoute>} />
          <Route path="/admin/agents" element={<AdminProtectedRoute><AgentActivityMonitorPage /></AdminProtectedRoute>} />
          <Route path="/admin/analytics" element={<AdminProtectedRoute><AnalyticsDashboardPage /></AdminProtectedRoute>} />
          <Route path="/admin/settings" element={<AdminProtectedRoute><AdminSettingsPage /></AdminProtectedRoute>} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ThemeProvider>
  );
}

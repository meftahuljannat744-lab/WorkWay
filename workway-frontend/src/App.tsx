import type React from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { GuestOnly, RequireAuth } from "./components/layout/Guards";
import SetupProfilePage from "./pages/profile/SetupProfilePage";
import CvAssistantPage from "./pages/cv/CvAssistantPage";
import DashboardPage from "./pages/dashboard/DashboardPage";
import MyProfilePage from "./pages/profile/MyProfilePage";
import AdminLearningPage from "./pages/admin/AdminLearningPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import AdminJobsPage from "./pages/admin/AdminJobsPage";
import AdminJobFormPage from "./pages/admin/AdminJobFormPage";
import AdminCategoriesPage from "./pages/admin/AdminCategoriesPage";
import ApplicationsPage from "./pages/applications/ApplicationsPage";
import FindJobsPage from "./pages/jobs/FindJobsPage";
import JobDetailsPage from "./pages/jobs/JobDetailsPage";
import NotificationsPage from "./pages/notifications/NotificationsPage";
import SavedJobsPage from "./pages/jobs/SavedJobsPage";
import { ChooseCareerPage, QuizPage, RoadmapPage } from "./pages/learning/LearningPages";
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage, VerifyEmailPage } from "./pages/auth/AuthPages";

const guest = (el: React.ReactElement) => <GuestOnly>{el}</GuestOnly>;
const user = (el: React.ReactElement) => <RequireAuth role="USER">{el}</RequireAuth>;
const admin = (el: React.ReactElement) => <RequireAuth role="ADMIN">{el}</RequireAuth>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="/login" element={guest(<LoginPage />)} />
      <Route path="/signup" element={guest(<SignupPage />)} />
      <Route path="/verify-email" element={<VerifyEmailPage />} />
      <Route path="/forgot-password" element={guest(<ForgotPasswordPage />)} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/setup-profile" element={<RequireAuth role="USER"><SetupProfilePage /></RequireAuth>} />
      <Route path="/cv-assistant" element={<RequireAuth role="USER"><CvAssistantPage /></RequireAuth>} />
      <Route path="/learning" element={<RequireAuth role="USER"><RoadmapPage /></RequireAuth>} />
      <Route path="/learning/choose" element={<RequireAuth role="USER"><ChooseCareerPage /></RequireAuth>} />
      <Route path="/learning/units/:unitId/quiz" element={<RequireAuth role="USER"><QuizPage /></RequireAuth>} />
      <Route path="/dashboard" element={user(<DashboardPage />)} />
      <Route path="/jobs" element={user(<FindJobsPage />)} />
      <Route path="/jobs/:jobId" element={user(<JobDetailsPage />)} />
      <Route path="/saved-jobs" element={user(<SavedJobsPage />)} />
      <Route path="/applications" element={user(<ApplicationsPage />)} />
      <Route path="/notifications" element={user(<NotificationsPage />)} />
      <Route path="/profile" element={user(<MyProfilePage />)} />

      <Route path="/admin" element={admin(<AdminDashboardPage />)} />
      <Route path="/admin/users" element={admin(<AdminUsersPage />)} />
      <Route path="/admin/jobs" element={admin(<AdminJobsPage />)} />
      <Route path="/admin/jobs/new" element={admin(<AdminJobFormPage />)} />
      <Route path="/admin/jobs/:jobId/edit" element={admin(<AdminJobFormPage />)} />
      <Route path="/admin/categories" element={admin(<AdminCategoriesPage />)} />
      <Route path="/admin/learning" element={admin(<AdminLearningPage />)} />

      <Route path="*" element={<RequireAuth><Navigate to="/dashboard" replace /></RequireAuth>} />
    </Routes>
  );
}

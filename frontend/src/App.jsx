import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { ProfileDataProvider } from './contexts/ProfileDataContext'
import ProtectedRoute from './components/auth/routing/ProtectedRoute'
import AppShell from './components/layout/AppShell'
import ErrorBoundary from './components/common/ErrorBoundary'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import SignupPage from './pages/SignupPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import ResetPasswordPage from './pages/ResetPasswordPage'
import ConfirmEmailPage from './pages/ConfirmEmailPage'
import AccountPage from './pages/AccountPage'
import DashboardPage from './pages/DashboardPage'
import BuildProfilePage from './pages/BuildProfilePage'
import JobAnalyzerPage from './pages/JobAnalyzerPage'
import CareerPlannerPage from './pages/CareerPlannerPage'
import InterviewPrepPage from './pages/InterviewPrepPage'
import ProfilePage from './pages/ProfilePage'
import ResumePage from './pages/ResumePage'
import ProjectsPage from './pages/ProjectsPage'
import GitHubPage from './pages/GitHubPage'
import LeetCodePage from './pages/LeetCodePage'
import IdentityPage from './pages/IdentityPage'
import JobIntelligencePage from './pages/JobIntelligencePage'
import TailoredResumePage from './pages/TailoredResumePage'
import InterviewKitPage from './pages/InterviewKitPage'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ProfileDataProvider>
            <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/confirm-email" element={<ConfirmEmailPage />} />
              <Route path="/build-profile" element={<ProtectedRoute><BuildProfilePage /></ProtectedRoute>} />
              <Route element={<ProtectedRoute><AppShell /></ProtectedRoute>}>
                <Route path="/home" element={<DashboardPage />} />
                <Route path="/account" element={<AccountPage />} />
                <Route path="/jobs" element={<JobAnalyzerPage />} />
                <Route path="/career-planner" element={<CareerPlannerPage />} />
                <Route path="/interview" element={<InterviewPrepPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/resume" element={<ResumePage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/github" element={<GitHubPage />} />
                <Route path="/leetcode" element={<LeetCodePage />} />
                <Route path="/identity" element={<IdentityPage />} />
                <Route path="/job-intelligence" element={<JobIntelligencePage />} />
                <Route path="/tailored-resume" element={<TailoredResumePage />} />
                <Route path="/interview-kit" element={<InterviewKitPage />} />
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </BrowserRouter>
          </ProfileDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default App
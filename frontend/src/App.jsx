import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { ProfileDataProvider } from './contexts/ProfileDataContext'
import { ToastProvider } from './contexts/ToastContext'
import ProtectedRoute from './components/auth/routing/ProtectedRoute'
import AppShell from './components/layout/AppShell'
import ErrorBoundary from './components/common/ErrorBoundary'
import Loading from './components/common/Loading'
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import NotFoundPage from './pages/NotFoundPage'

// Fetched when first opened, so the first visit doesn't carry every page.
const SignupPage = lazy(() => import('./pages/SignupPage'))
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'))
const ResetPasswordPage = lazy(() => import('./pages/ResetPasswordPage'))
const ConfirmEmailPage = lazy(() => import('./pages/ConfirmEmailPage'))
const AccountPage = lazy(() => import('./pages/AccountPage'))
const DashboardPage = lazy(() => import('./pages/DashboardPage'))
const BuildProfilePage = lazy(() => import('./pages/BuildProfilePage'))
const MatchPage = lazy(() => import('./pages/MatchPage'))
const CareerPlannerPage = lazy(() => import('./pages/CareerPlannerPage'))
const InterviewPrepPage = lazy(() => import('./pages/InterviewPrepPage'))
const ProfilePage = lazy(() => import('./pages/ProfilePage'))
const ResumePage = lazy(() => import('./pages/ResumePage'))
const ProjectsPage = lazy(() => import('./pages/ProjectsPage'))
const GitHubPage = lazy(() => import('./pages/GitHubPage'))
const LeetCodePage = lazy(() => import('./pages/LeetCodePage'))
const IdentityPage = lazy(() => import('./pages/IdentityPage'))
const JobsPage = lazy(() => import('./pages/JobsPage'))
const JobLayout = lazy(() => import('./components/layout/JobLayout'))
const JobOverviewPage = lazy(() => import('./pages/JobOverviewPage'))
const TailoredResumePage = lazy(() => import('./pages/TailoredResumePage'))
const InterviewKitPage = lazy(() => import('./pages/InterviewKitPage'))

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <AuthProvider>
          <ProfileDataProvider>
            <BrowserRouter>
            <ToastProvider>
            <Suspense fallback={<Loading />}>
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
                <Route path="/career-planner" element={<CareerPlannerPage />} />
                <Route path="/interview" element={<InterviewPrepPage />} />
                <Route path="/profile" element={<ProfilePage />} />
                <Route path="/resume" element={<ResumePage />} />
                <Route path="/projects" element={<ProjectsPage />} />
                <Route path="/github" element={<GitHubPage />} />
                <Route path="/leetcode" element={<LeetCodePage />} />
                <Route path="/identity" element={<IdentityPage />} />
                <Route path="/job-intelligence" element={<JobsPage />} />
                <Route element={<JobLayout />}>
                  <Route path="/job" element={<JobOverviewPage />} />
                  <Route path="/jobs" element={<MatchPage />} />
                  <Route path="/tailored-resume" element={<TailoredResumePage />} />
                  <Route path="/interview-kit" element={<InterviewKitPage />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            </Suspense>
            </ToastProvider>
            </BrowserRouter>
          </ProfileDataProvider>
        </AuthProvider>
      </ThemeProvider>
    </ErrorBoundary>
  )
}

export default App
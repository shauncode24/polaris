import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { ThemeProvider } from './contexts/ThemeContext'
import { AuthProvider } from './contexts/AuthContext'
import { ProfileDataProvider } from './contexts/ProfileDataContext'
import { PolarisIdentityProvider } from './contexts/PolarisIdentityContext'
import ProtectedRoute from './components/auth/routing/ProtectedRoute'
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

function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <ProfileDataProvider>
          <PolarisIdentityProvider>
            <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />
              <Route path="/confirm-email" element={<ConfirmEmailPage />} />
              <Route path="/build-profile" element={<ProtectedRoute><BuildProfilePage /></ProtectedRoute>} />
              <Route path="/home" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
              <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
              <Route path="/jobs" element={<ProtectedRoute><JobAnalyzerPage /></ProtectedRoute>} />
              <Route path="/career-planner" element={<ProtectedRoute><CareerPlannerPage /></ProtectedRoute>} />
              <Route path="/interview" element={<ProtectedRoute><InterviewPrepPage /></ProtectedRoute>} />
              <Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} />
              <Route path="/resume" element={<ProtectedRoute><ResumePage /></ProtectedRoute>} />
              <Route path="/projects" element={<ProtectedRoute><ProjectsPage /></ProtectedRoute>} />
              <Route path="/github" element={<ProtectedRoute><GitHubPage /></ProtectedRoute>} />
              <Route path="/leetcode" element={<ProtectedRoute><LeetCodePage /></ProtectedRoute>} />
              <Route path="/identity" element={<ProtectedRoute><IdentityPage /></ProtectedRoute>} />
              <Route path="/job-intelligence" element={<ProtectedRoute><JobIntelligencePage /></ProtectedRoute>} />
              <Route path="/tailored-resume" element={<ProtectedRoute><TailoredResumePage /></ProtectedRoute>} />
              <Route path="/interview-kit" element={<ProtectedRoute><InterviewKitPage /></ProtectedRoute>} />
            </Routes>
          </BrowserRouter>
          </PolarisIdentityProvider>
        </ProfileDataProvider>
      </AuthProvider>
    </ThemeProvider>
  )
}

export default App
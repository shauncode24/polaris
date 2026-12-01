import { Link, useLocation, useNavigate } from 'react-router-dom'
import Button from '../components/common/Button'
import StatusScreen from '../components/common/StatusScreen'
import AppShell from '../components/layout/AppShell'
import { useAuth } from '../contexts/AuthContext'

function NotFound({ inFrame }) {
  const navigate = useNavigate()
  // The first page opened in this tab has nowhere to go back to.
  const canGoBack = useLocation().key !== 'default'

  return (
    <StatusScreen
      inFrame={inFrame}
      title="Page not found"
      text="The page you are looking for does not exist or has moved."
    >
      <Button as={Link} to={inFrame ? '/home' : '/'}>Go to Home</Button>
      {canGoBack && <Button type="button" variant="outline" onClick={() => navigate(-1)}>Go back</Button>}
    </StatusScreen>
  )
}

// Any address the app doesn't have. Signed-in users keep the navigation.
function NotFoundPage() {
  const { token, loading } = useAuth()
  if (loading) return <StatusScreen busy title="Loading Polaris…" />
  if (!token) return <NotFound />
  return <AppShell><NotFound inFrame /></AppShell>
}

export default NotFoundPage

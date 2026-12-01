import { Navigate } from 'react-router-dom'
import { useAuth } from '../../../contexts/AuthContext'
import Button from '../../common/Button'
import StatusScreen from '../../common/StatusScreen'

function ProtectedRoute({ children }) {
  const { token, loading, unreachable, retry } = useAuth()

  if (loading) return <StatusScreen busy title="Loading Polaris…" />
  if (!token && unreachable) {
    // Not the sign-in page: the user may well still be signed in.
    return (
      <StatusScreen
        role="alert"
        title="Couldn't check your sign-in"
        text="The server may be unavailable for a moment."
      >
        <Button type="button" onClick={retry}>Try again</Button>
      </StatusScreen>
    )
  }
  if (!token) return <Navigate to="/login" replace />

  return children
}

export default ProtectedRoute

// The current Engineering Identity, shared by the signed-in pages, so that they
// fetch it once and a refresh on one page reaches the others.
//
// PolarisIdentityProvider offers it through usePolarisIdentity().
//
//   - Fetches when a token is available, and again when it changes (sign-in and
//     sign-out).
//   - refresh() rebuilds it (POST /identity/refresh) and updates every reader.
//   - Doesn't poll: the identity changes only on the user's own actions.
//   - Cleared at sign-out, so nothing carries into another session.

import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import { useAuth } from './AuthContext'
import { getEngineeringIdentity, refreshEngineeringIdentity } from '../api/identity'

const PolarisIdentityContext = createContext(null)

export function PolarisIdentityProvider({ children }) {
  const { token, user } = useAuth()

  const [identity, setIdentity] = useState(null)
  // null = first load not yet attempted; true = loading; false = done
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  // Fetch the latest identity from the server (read-only, no LLM).
  const fetchIdentity = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const data = await getEngineeringIdentity(token)
      setIdentity(data) // null when 404 (no identity generated yet)
    } catch (err) {
      console.error('[PolarisIdentity] Failed to load identity:', err)
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [token])

  // Trigger the LLM rebuild (POST /identity/refresh), then update state.
  // Called by IdentityPage after a user-initiated refresh so all consumers
  // immediately see the new snapshot.
  const refresh = useCallback(async () => {
    if (!token) return
    setLoading(true)
    setError(null)
    try {
      const data = await refreshEngineeringIdentity(token)
      setIdentity(data)
      return data
    } catch (err) {
      console.error('[PolarisIdentity] Refresh failed:', err)
      setError(err)
      throw err
    } finally {
      setLoading(false)
    }
  }, [token])

  // Fetch on first mount and whenever the auth token changes.
  useEffect(() => {
    fetchIdentity()
  }, [fetchIdentity])

  // Clear identity immediately on logout to prevent cross-session bleed.
  useEffect(() => {
    if (!user) {
      setIdentity(null)
      setError(null)
    }
  }, [user])

  return (
    <PolarisIdentityContext.Provider
      value={{
        identity,   // EngineeringIdentityReport | null
        loading,    // boolean — true during any in-flight fetch
        error,      // Error | null
        refetch: fetchIdentity,  // re-fetch without LLM rebuild
        refresh,    // trigger POST /identity/refresh + update state
      }}
    >
      {children}
    </PolarisIdentityContext.Provider>
  )
}

export function usePolarisIdentity() {
  const ctx = useContext(PolarisIdentityContext)
  if (!ctx) {
    throw new Error('usePolarisIdentity must be used inside <PolarisIdentityProvider>')
  }
  return ctx
}

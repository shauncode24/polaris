import { useCallback, useEffect, useState } from 'react'
import { getProfileData, reviewEvidenceItem, setSkillVisibility } from '../api/profile'
import { confirmProjectLink, unlinkProject } from '../api/projects'
import { useAuth } from '../contexts/AuthContext'

// The evidence record as the server holds it: what Polaris knows about the user
// and where each item came from, with the changes a user can make to it.
export function useEvidence() {
  const { token } = useAuth()
  const [evidence, setEvidence] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')

  const refresh = useCallback(async () => {
    try {
      setEvidence(await getProfileData(token))
      setLoadError('')
    } catch (err) {
      setLoadError(err.message || 'Could not load your profile.')
    }
  }, [token])

  const load = useCallback(() => {
    setLoading(true)
    setLoadError('')
    refresh().finally(() => setLoading(false))
  }, [refresh])

  useEffect(() => { load() }, [load])

  // Confirm / edit / hide one item, then swap in the server's version.
  async function review(kind, id, action, fields) {
    const updated = await reviewEvidenceItem(token, kind, id, action, fields)
    setEvidence((current) => ({
      ...current,
      [kind]: current[kind].map((item) => (item.id === id ? updated : item)),
    }))
  }

  async function setSkillHidden(skill, hidden) {
    await setSkillVisibility(token, skill, hidden)
    await refresh() // hiding or restoring changes confidence readings, so reload them
  }

  async function linkProject(projectId, repoName) {
    await confirmProjectLink(token, projectId, repoName)
    await refresh()
  }

  async function dismissLink(projectId) {
    await unlinkProject(token, projectId)
    await refresh()
  }

  return { evidence, loading, loadError, load, refresh, review, setSkillHidden, linkProject, dismissLink }
}

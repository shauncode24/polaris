import { useCallback } from 'react'
import { getProjectsInsights, listProjects } from '../../api/projects'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import Button from '../common/Button'
import Loading from '../common/Loading'
import LoadError from '../common/LoadError'
import ProjectDetailModal from '../projects/ProjectDetailModal'

// The Projects page's drawer, for one project of the profile.
function ProjectDetails({ projectId, onClose, onChanged }) {
  const { token } = useAuth()
  const load = useCallback(async () => {
    const [overview, insights] = await Promise.all([
      listProjects(token),
      getProjectsInsights(token).catch(() => null), // only for its suggestions
    ])
    const project = overview.projects.find((item) => item.id === projectId)
    if (!project) throw new Error('This project is no longer on your profile.')
    return { project, recommendations: insights?.recommendations }
  }, [token, projectId])
  const details = useLoad(load)

  // Until the drawer can open, a small box in the corner says why.
  if (!details.data) {
    return (
      <div className="prof-waiting">
        {details.error ? (
          <>
            <LoadError compact what="the project's details" reason={details.error} onRetry={details.reload} />
            <Button type="button" variant="ghost" size="sm" onClick={onClose}>Close</Button>
          </>
        ) : (
          <Loading compact what="the project's details" />
        )}
      </div>
    )
  }
  return (
    <ProjectDetailModal
      project={details.data.project}
      recommendations={details.data.recommendations}
      onClose={onClose}
      onLinkConfirmed={onChanged}
    />
  )
}

export default ProjectDetails

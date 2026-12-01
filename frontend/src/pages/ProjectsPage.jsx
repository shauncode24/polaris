import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { listProjects, getProjectsInsights, getGoalAwareRanking } from '../api/projects'
import CollapsibleSection from '../components/common/CollapsibleSection'
import ProjectsHeader from '../components/projects/ProjectsHeader'
import ProjectsStatsGrid from '../components/projects/ProjectsStatsGrid'
import ProjectGallery from '../components/projects/ProjectGallery'
import AIRecommendationsPanel from '../components/projects/AIRecommendationsPanel'
import RecentMilestonesPanel from '../components/projects/RecentMilestonesPanel'
import EvidenceCoveragePanel from '../components/projects/EvidenceCoveragePanel'
import PortfolioNarrativePanel from '../components/projects/PortfolioNarrativePanel'
import ProjectDetailModal from '../components/projects/ProjectDetailModal'
import PageHeader from '../components/common/PageHeader'
import ErrorMessage from '../components/common/ErrorMessage'
import Loading from '../components/common/Loading'
import LoadError from '../components/common/LoadError'
import './ProjectsPage.css'

function ProjectsPage() {
  const { token } = useAuth()
  const navigate = useNavigate()

  const [overview, setOverview] = useState(null)
  const [insights, setInsights] = useState(null)
  const [leadProjectId, setLeadProjectId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [analyzing, setAnalyzing] = useState(false)
  const [error, setError] = useState('')
  const [detailProject, setDetailProject] = useState(null)

  const loadAll = useCallback(async () => {
    setError('')
    try {
      const [overviewData, insightsData, rankingData] = await Promise.all([
        listProjects(token),
        getProjectsInsights(token),
        getGoalAwareRanking(token).catch(() => null),
      ])
      setOverview(overviewData)
      setInsights(insightsData)
      setLeadProjectId(rankingData?.ranked?.[0]?.project_id || null)
    } catch (err) {
      setError(err.message || 'Could not load your projects.')
    }
  }, [token])

  const firstLoad = useCallback(() => {
    setLoading(true)
    loadAll().finally(() => setLoading(false))
  }, [loadAll])

  useEffect(() => { firstLoad() }, [firstLoad])

  async function handleAnalyzeAll() {
    setAnalyzing(true)
    try {
      await loadAll()
    } finally {
      setAnalyzing(false)
    }
  }

  function handleOpenProject(project) {
    if (project.repo_url) {
      window.open(project.repo_url, '_blank', 'noopener,noreferrer')
    } else {
      navigate('/profile')
    }
  }

  if (!overview) {
    return (
      <div className="page">
        <PageHeader
          title="Projects"
          crumbs={[{ label: 'Profile' }]}
          description="What proves your hands-on engineering capability?"
        />
        {loading || !error
          ? <Loading what="your projects" />
          : <LoadError what="your projects" reason={error} onRetry={firstLoad} />}
      </div>
    )
  }

  const projects = overview?.projects || []
  const interviewReadyCount = projects.filter(
    (p) => p.tier === 'Flagship Project' || p.tier === 'Career Project'
  ).length

  return (
    <>
      <div className="page">
        <PageHeader
          title="Projects"
          crumbs={[{ label: 'Profile' }]}
          description="What proves your hands-on engineering capability?"
        />

        <ProjectsHeader
          onAnalyzeAll={handleAnalyzeAll}
          analyzing={analyzing}
          projectCount={projects.length}
          interviewReadyCount={interviewReadyCount}
        />

        <ErrorMessage onRetry={handleAnalyzeAll}>{error && `Couldn't refresh your projects. ${error}`}</ErrorMessage>

        <ProjectsStatsGrid stats={overview?.stats} />

        {/* Executive summary of the whole portfolio comes first —
            collapsed after the first visit is a later enhancement;
            for now it opens expanded since it's the most useful read. */}
        <PortfolioNarrativePanel />

        <section className="projects-page__section">
          <h2 className="projects-page__section-title">Engineering Portfolio</h2>
          <p className="projects-page__section-lead">
            One row per project — the recommended lead project is flagged inline.
          </p>
          <ProjectGallery
            projects={projects}
            leadProjectId={leadProjectId}
            onOpenProject={handleOpenProject}
            onAddProject={() => navigate('/profile')}
            onViewDetails={setDetailProject}
          />
        </section>

        {insights?.recommendations?.length > 0 && (
          <AIRecommendationsPanel recommendations={insights.recommendations} />
        )}

        <EvidenceCoveragePanel
          coverage={insights?.source_coverage}
          interviewReadyCount={interviewReadyCount}
        />

        <CollapsibleSection title="Recent Activity" dense defaultOpen={false}>
          <RecentMilestonesPanel milestones={insights?.milestones} />
        </CollapsibleSection>
      </div>

      {detailProject && (
        <ProjectDetailModal
          project={detailProject}
          recommendations={insights?.recommendations}
          onClose={() => setDetailProject(null)}
          onLinkConfirmed={loadAll}
        />
)}
    </>
  )
}

export default ProjectsPage
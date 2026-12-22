import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { getGoalAwareRanking, getProjectsInsights, listProjects } from '../api/projects'
import EmptyState from '../components/common/EmptyState'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import Tabs from '../components/common/Tabs'
import PortfolioSummary from '../components/projects/PortfolioSummary'
import ProjectList from '../components/projects/ProjectList'
import ProjectPage from '../components/projects/ProjectPage'
import { isInterviewReady } from '../components/projects/projectText'
import Suggestions from '../components/projects/Suggestions'
import { useAuth } from '../contexts/AuthContext'
import { useTab } from '../hooks/useTab'
import './ProjectsPage.css'

const TABS = [['projects', 'Projects'], ['improve', 'What to improve'], ['summary', 'Summary']]

function Figures({ stats, projects }) {
  const figures = [
    [stats.total, stats.total === 1 ? 'project' : 'projects'],
    [projects.filter(isInterviewReady).length, 'interview ready'],
    [projects.filter((project) => project.matched_repo_name).length, 'with a repository'],
    [stats.technologies, 'technologies'],
  ]
  return <ul className="sec-figures">{figures.map(([value, label]) => <li key={label}><strong>{value}</strong><span>{label}</span></li>)}</ul>
}

// The list, or with `?project=` one project from it.
function ProjectsPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const tab = useTab(TABS)
  const [params] = useSearchParams()
  const wanted = params.get('project')
  const [data, setData] = useState(null) // { overview, insights, ranked }
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setError('')
    try {
      const [overview, insights, ranking] = await Promise.all([
        listProjects(token),
        getProjectsInsights(token),
        getGoalAwareRanking(token).catch(() => null), // only the order
      ])
      setData({ overview, insights, ranked: ranking?.ranked ?? [] })
    } catch (err) {
      setError(err.message)
    }
  }, [token])
  useEffect(() => { load() }, [load])

  const projects = data?.overview.projects ?? []
  const project = wanted && projects.find((item) => item.id === wanted)
  if (project) {
    return (
      <ProjectPage
        key={project.id}
        project={project}
        reasons={data.ranked.find((item) => item.project_id === project.id)?.reasons}
        suggestions={data.insights.recommendations.filter((item) => item.project_id === project.id)}
        onChanged={load}
      />
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Projects"
        crumbs={[{ label: 'Profile' }]}
        description="What proves your hands-on engineering ability."
        secondary={[
          { label: 'Edit on My profile', onClick: () => navigate('/profile') },
          { label: 'Sync GitHub', onClick: () => navigate('/github') },
        ]}
      />
      {!data ? (
        error ? <LoadError what="your projects" reason={error} onRetry={load} /> : <Loading what="your projects" />
      ) : (
        <>
          <ErrorMessage onRetry={load}>{error && `Couldn't refresh your projects. ${error}`}</ErrorMessage>
          {wanted && <ErrorMessage>That project is no longer on your profile. These are the ones that are.</ErrorMessage>}
          {projects.length === 0 ? (
            <EmptyState
              title="No projects yet"
              message="Projects come from your resume and your GitHub repositories."
              ctaLabel="Add a source"
              ctaTo="/build-profile?step=sources"
            />
          ) : (
            <>
              <Figures stats={data.overview.stats} projects={projects} />
              <Tabs label="Projects sections" tabs={TABS} />
              {tab === 'projects' && <ProjectList projects={projects} ranked={data.ranked.map((item) => item.project_id)} />}
              {tab === 'improve' && <Suggestions items={data.insights.recommendations} linked />}
              {tab === 'summary' && <PortfolioSummary milestones={data.insights.milestones} />}
            </>
          )}
        </>
      )}
    </div>
  )
}

export default ProjectsPage

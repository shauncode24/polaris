import { useCallback } from 'react'
import { Link } from 'react-router-dom'
import { getGoalAwareRanking, listProjects } from '../../api/projects'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import Panel, { Loaded } from './Panel'

// The wording the Projects page uses.
const CLAIMS = {
  high: ['warning', 'Unsupported claims'],
  medium: ['warning', 'Claim mismatch'],
  undersold: ['neutral', 'Undersold'],
}

function TopProjectsCard() {
  const { token } = useAuth()
  // In the order the Projects page recommends; as listed if that can't be read.
  const load = useCallback(async () => {
    const [overview, ranking] = await Promise.all([
      listProjects(token),
      getGoalAwareRanking(token).catch(() => null),
    ])
    const order = (ranking?.ranked || []).map((item) => item.project_id)
    const place = (project) => (order.includes(project.id) ? order.indexOf(project.id) : order.length)
    return [...overview.projects].sort((a, b) => place(a) - place(b)).slice(0, 3)
  }, [token])
  const projects = useLoad(load)

  return (
    <Panel title="Top projects" to="/projects" linkLabel="All projects">
      <Loaded what="your projects" state={projects}>
        {(list) => (list.length === 0 ? (
          <EmptyState compact message="No projects yet. Upload a resume or connect GitHub." ctaLabel="Add a source" ctaTo="/build-profile?step=sources" />
        ) : (
          <ul className="home-rows">
            {list.map((project) => {
              const claim = CLAIMS[project.claim_risk]
              return (
                <li key={project.id}>
                  <Link className="home-row" to="/projects">
                    <span className="home-row__text">
                      <strong className="home-row__project">{project.name}</strong>
                      <span className="home-note">{project.stack.slice(0, 4).join(', ')}</span>
                    </span>
                    {claim && <Chip tone={claim[0]}>{claim[1]}</Chip>}
                  </Link>
                </li>
              )
            })}
          </ul>
        ))}
      </Loaded>
    </Panel>
  )
}

export default TopProjectsCard

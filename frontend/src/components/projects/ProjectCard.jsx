import { Link } from 'react-router-dom'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import Card from '../common/Card'
import Chip from '../common/Chip'
import { healthOf, MODES, projectLink, TIERS } from './projectText'

const TAGS = 6

// The whole card opens the project: the link in its heading covers it.
function ProjectCard({ project, lead }) {
  const health = healthOf(project)
  const { stack } = project
  const facts = [
    TIERS[project.tier] ?? project.tier,
    `Rated ${project.rating} of 5`,
    project.matched_repo_name && `Updated ${formatRelativeTime(project.updated_at)}`,
    MODES[project.collaboration_mode],
  ]
  return (
    <Card as="li" className="project-card">
      <div className="sec__head">
        <h3><Link to={projectLink(project.id)}>{project.name}</Link></h3>
        <span className="project-card__chips">
          {lead && <Chip tone="success">Lead with this</Chip>}
          {health && <Chip tone={health[0]}>{health[1]}</Chip>}
        </span>
      </div>
      {project.tagline && <p>{project.tagline}</p>}
      {stack.length > 0 && (
        <ul className="sec-tags">
          {stack.slice(0, TAGS).map((name) => <li key={name}>{name}</li>)}
          {stack.length > TAGS && <li>{stack.length - TAGS} more</li>}
        </ul>
      )}
      <p className="sec-note">{facts.filter(Boolean).join(' · ')}</p>
      {!project.matched_repo_name && <p className="sec-note sec-warning">Unverified: no repository connected</p>}
    </Card>
  )
}

export default ProjectCard

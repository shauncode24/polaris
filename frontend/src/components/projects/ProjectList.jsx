import { useState } from 'react'
import EmptyState from '../common/EmptyState'
import Field from '../common/Field'
import ProjectCard from './ProjectCard'

const KINDS = {
  all: ['All', () => true],
  featured: ['Featured', (project) => project.is_featured],
  ongoing: ['Ongoing', (project) => project.status === 'ongoing'],
  quiet: ['Not active', (project) => project.status === 'completed'],
  unverified: ['No repository', (project) => !project.matched_repo_name],
}

// `ranked` is the ids, best to lead with first.
function ProjectList({ projects, ranked }) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')

  const words = query.trim().toLowerCase()
  const place = (project) => (ranked.includes(project.id) ? ranked.indexOf(project.id) : ranked.length)
  const shown = projects
    .filter(KINDS[kind][1])
    .filter((project) => [project.name, project.description, ...project.stack, ...project.engineering_tags]
      .some((text) => text?.toLowerCase().includes(words)))
    .sort((a, b) => place(a) - place(b))

  return (
    <>
      <div className="project-filters">
        <Field label="Search">
          <input type="search" placeholder="Name or technology" value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <div className="choices" role="group" aria-label="Show">
          {Object.entries(KINDS).map(([value, [label]]) => (
            <button key={value} type="button" aria-pressed={kind === value} onClick={() => setKind(value)}>{label}</button>
          ))}
        </div>
      </div>
      {shown.length === 0
        ? <EmptyState compact message="No projects match." ctaLabel="Show all" onCta={() => { setQuery(''); setKind('all') }} />
        : (
          <ul className="project-list">
            {shown.map((project) => <ProjectCard key={project.id} project={project} lead={project.id === ranked[0] && projects.length > 1} />)}
          </ul>
        )}
    </>
  )
}

export default ProjectList

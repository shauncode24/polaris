import { Link } from 'react-router-dom'
import { newestFirst } from './newestFirst'

function Figure({ label, value, note, to }) {
  return (
    <li>
      <Link className="home-figure" to={to}>
        <span className="home-note">{label}</span>
        <strong>{value}</strong>
        <span className="home-note">{note}</span>
      </Link>
    </li>
  )
}

function SummaryFigures({ evidence, jobs }) {
  const visible = (items) => items.filter((item) => !item.is_hidden)
  const skills = visible(evidence.skills)
  const level = (label) => skills.filter((skill) => skill.label === label).length
  const projects = visible(evidence.projects)
  const linked = projects.filter((project) => project.repo).length
  const education = visible(evidence.education).length
  const latest = newestFirst(jobs).find((job) => job.overall_match_percentage != null)

  return (
    <ul className="home-figures">
      <Figure
        label="Skills"
        value={skills.length}
        note={`${level('high')} high · ${level('medium')} medium · ${level('low')} low`}
        to="/profile"
      />
      <Figure label="Projects" value={projects.length} note={`${linked} linked to GitHub`} to="/projects" />
      <Figure
        label="Experience"
        value={visible(evidence.experiences).length}
        note={`${education} education ${education === 1 ? 'entry' : 'entries'}`}
        to="/profile"
      />
      <Figure
        label="Latest job match"
        value={latest ? `${Math.round(latest.overall_match_percentage)}%` : '—'}
        note={latest ? latest.role || 'Untitled role' : 'No match yet'}
        to={latest ? `/jobs?jobId=${latest.id}` : '/jobs'}
      />
    </ul>
  )
}

export default SummaryFigures

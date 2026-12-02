import { useCallback, useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import Card from '../common/Card'
import EmptyState from '../common/EmptyState'
import { skillName } from '../common/skillName'
import EntrySection from './EntrySection'
import PendingLinks from './PendingLinks'
import ProjectDetails from './ProjectDetails'
import { searchable, SECTIONS } from './sections'
import SkillsSection from './SkillsSection'
import { skillSources } from './skillSources'

const STATUSES = [['all', 'All'], ['review', 'To review'], ['confirmed', 'Confirmed'], ['hidden', 'Hidden']]
const SOURCES = [
  ['all', 'All sources'], ['resume', 'Resume'], ['github', 'GitHub'],
  ['linkedin', 'LinkedIn'], ['leetcode', 'LeetCode'],
]

const unreviewed = (item) => !item.is_hidden && item.review_state === 'auto'

function hasStatus(item, status) {
  if (status === 'all') return true
  if (status === 'hidden') return item.is_hidden
  if (status === 'review') return unreviewed(item)
  return !item.is_hidden && item.review_state !== 'auto'
}

// The profile record, narrowed by a search, a status and a source.
// `actions` are useEvidence's.
function EvidenceTab({ evidence, actions }) {
  const { user } = useAuth()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('all')
  const [source, setSource] = useState('all')
  const [openProject, setOpenProject] = useState(null)
  const closeProject = useCallback(() => setOpenProject(null), [])

  const text = query.trim().toLowerCase()
  const filtering = Boolean(text) || status !== 'all' || source !== 'all'
  const fromSource = (sources) => source === 'all' || sources.includes(source)

  const sections = SECTIONS.map((section) => ({
    section,
    items: evidence[section.kind]
      .filter((item) => hasStatus(item, status) && fromSource(item.sources) && searchable(item).includes(text))
      .sort((a, b) => Number(a.is_hidden) - Number(b.is_hidden)),
  }))

  // A suggested match is something to check, between the resume and GitHub.
  const links = ['all', 'review'].includes(status) && ['all', 'resume', 'github'].includes(source)
    ? evidence.pending_repo_links.filter((link) => (
      `${link.project_name} ${link.candidate_repo}`.toLowerCase().includes(text)
    ))
    : []

  // Skills can only be hidden or restored, so the other statuses leave them out.
  const named = (skill) => `${skill.skill} ${skillName(skill.skill)}`.toLowerCase().includes(text)
  const skills = status === 'all'
    ? evidence.skills
      .filter((skill) => !skill.is_hidden && named(skill))
      .map((skill) => ({ ...skill, from: skillSources(skill, evidence) }))
      .filter((skill) => fromSource(skill.from))
    : []
  // A hidden skill's sources aren't given.
  const hiddenSkills = ['all', 'hidden'].includes(status) && source === 'all'
    ? evidence.skills.filter((skill) => skill.is_hidden && named(skill))
    : []
  const showSkills = !filtering || skills.length > 0 || hiddenSkills.length > 0

  const shown = sections.filter(({ section, items }) => (
    !filtering || items.length > 0 || (section.kind === 'projects' && links.length > 0)
  ))
  const toCheck = SECTIONS.flatMap((section) => evidence[section.kind]).filter(unreviewed).length
    + evidence.pending_repo_links.length

  function clear() {
    setQuery('')
    setStatus('all')
    setSource('all')
  }

  return (
    <>
      <div className="prof-filters">
        <label className="prof-field prof-field--search">
          Search evidence
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search skills, projects, roles" />
        </label>
        <label className="prof-field">
          Source
          <select value={source} onChange={(event) => setSource(event.target.value)}>
            {SOURCES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <div className="prof-statuses" role="group" aria-label="Show">
          {STATUSES.map(([value, label]) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>
              {status === value && <span aria-hidden="true">✓</span>}
              {label}
            </button>
          ))}
        </div>
      </div>

      <p className="prof-note" role="status">
        {toCheck === 0 ? 'Nothing left to check.' : `${toCheck} item${toCheck === 1 ? '' : 's'} to check.`}
      </p>

      {!filtering && (
        <Card as="section" className="prof-card">
          <h2>Basic info</h2>
          <div>
            <p className="prof-name">{[user?.first_name, user?.last_name].filter(Boolean).join(' ')}</p>
            <p className="prof-note">{user?.email}</p>
          </div>
        </Card>
      )}

      {shown.map(({ section, items }) => (
        <EntrySection
          key={section.kind}
          section={section}
          items={items}
          onReview={actions.review}
          onOpen={section.kind === 'projects' ? setOpenProject : undefined}
        >
          {section.kind === 'projects' && links.length > 0 && (
            <PendingLinks links={links} onLink={actions.linkProject} onDismiss={actions.dismissLink} />
          )}
        </EntrySection>
      ))}

      {showSkills && (
        <SkillsSection
          skills={skills}
          hidden={hiddenSkills}
          showHidden={status === 'hidden'}
          onSetHidden={actions.setSkillHidden}
        />
      )}

      {filtering && shown.length === 0 && !showSkills && (
        <EmptyState compact message="Nothing matches." ctaLabel="Clear filters" onCta={clear} />
      )}

      {openProject && (
        <ProjectDetails key={openProject} projectId={openProject} onClose={closeProject} onChanged={actions.refresh} />
      )}
    </>
  )
}

export default EvidenceTab

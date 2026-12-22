import { useState } from 'react'
import Card from '../common/Card'
import Chip from '../common/Chip'
import Field from '../common/Field'
import Meter from '../common/Meter'
import { skillName } from '../common/skillName'
import { SourceBadges } from '../profile/evidence/ReviewControls'
import { NEEDS, SEVERITY } from './jobText'

const STATUS = { have: ['success', 'Have'], partial: ['neutral', 'Partial'], missing: ['warning', 'Missing'] }


// Every requirement in one list: what matters most to work on comes first.
function rowsFrom(report, needs) {
  const order = report.priority_order
  const rank = (skill) => (order.includes(skill) ? order.indexOf(skill) : order.length)
  return [
    ...[...report.missing].sort((a, b) => rank(a.skill) - rank(b.skill)).map((row) => ({ ...row, status: 'missing' })),
    ...[...report.partial].sort((a, b) => rank(a.skill) - rank(b.skill)).map((row) => ({ ...row, status: 'partial' })),
    ...[...report.have].sort((a, b) => b.confidence - a.confidence).map((row) => ({ ...row, status: 'have' })),
  ].map((row) => ({
    ...row,
    need: needs[row.skill],
    priority: order.includes(row.skill) ? order.indexOf(row.skill) + 1 : null,
  }))
}

function Evidence({ row }) {
  if (row.supporting.length === 0) return null
  return (
    <div>
      <p className="job-note">{row.status === 'missing' ? 'Weak evidence so far' : 'Supported by'}</p>
      <ul className="match-evidence">
        {row.supporting.map((item) => (
          <li key={`${item.kind}-${item.item_id}-${item.title}`}>
            <div className="match-evidence__head">
              {item.url ? <a href={item.url} target="_blank" rel="noopener noreferrer">{item.title}</a> : <strong>{item.title}</strong>}
              <SourceBadges sources={[item.source]} />
            </div>
            {item.detail && <p>{item.detail}</p>}
          </li>
        ))}
      </ul>
    </div>
  )
}

function Row({ row }) {
  const [tone, label] = STATUS[row.status]
  const facts = [
    row.need && NEEDS[row.need],
    row.severity && `${SEVERITY[row.severity]} gap`,
    row.priority && `Priority ${row.priority}`,
    row.confidence != null && `${Math.round(row.confidence * 100)}% confidence`,
    row.estimated_weeks > 0 && `About ${row.estimated_weeks} week${row.estimated_weeks === 1 ? '' : 's'}`,
  ].filter(Boolean)
  return (
    <li>
      <details>
        <summary>
          <Chip tone={tone}>{label}</Chip>
          <span className="match-list__name">{skillName(row.skill)}</span>
          <span className="job-note">{facts.join(' · ')}</span>
        </summary>
        <div className="match-detail">
          {row.explanation && <p>{row.explanation}</p>}
          {row.reason && row.reason !== row.explanation && <p>{row.reason}</p>}
          <Evidence row={row} />
          {row.confidence_flags?.map((flag) => <p key={flag} className="match-warning">! {flag}</p>)}
        </div>
      </details>
    </li>
  )
}

function MatchSkills({ report, needs }) {
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('all')
  const [need, setNeed] = useState('all')

  const rows = rowsFrom(report, needs)
  const words = search.trim().toLowerCase()
  const shown = rows.filter((row) => (
    (status === 'all' || row.status === status)
    && (need === 'all' || row.need === need)
    && skillName(row.skill).toLowerCase().includes(words)
  ))
  const count = (value) => rows.filter((row) => row.status === value).length

  return (
    <Card as="section" className="job-card">
      <h2>Skills</h2>
      <div className="choices" role="group" aria-label="Status">
        {[['all', `All (${rows.length})`], ...Object.entries(STATUS).map(([value, [, label]]) => [value, `${label} (${count(value)})`])]
          .map(([value, label]) => (
            <button key={value} type="button" aria-pressed={status === value} onClick={() => setStatus(value)}>{label}</button>
          ))}
      </div>
      <div className="field-row">
        <Field label="Search"><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} /></Field>
        <Field label="How the job asks for it">
          <select value={need} onChange={(event) => setNeed(event.target.value)}>
            <option value="all">Any</option>
            {Object.entries(NEEDS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </Field>
      </div>
      {shown.length === 0
        ? <p className="job-note">{rows.length === 0 ? 'No skills were found in this description.' : 'No skills match this filter.'}</p>
        : <ul className="match-list">{shown.map((row) => <Row key={row.skill} row={row} />)}</ul>}
    </Card>
  )
}

export function MatchCategories({ categories, report }) {
  if (categories.length === 0) return null
  const shows = (skill) => [...report.have, ...report.partial].some((row) => row.skill === skill)
  return (
    <Card as="section" className="job-card">
      <h2>By category</h2>
      <ul className="match-list">
        {categories.map((category) => {
          const percent = Math.round(category.score * 100)
          const missing = category.missing_skills.filter((skill) => !shows(skill))
          return (
            <li key={category.category}>
              <div className="match-list__plain">
                <span className="match-list__name">{category.category}</span>
                <span className="job-note">
                  {category.matched_skills} matched{missing.length > 0 && ` · Missing ${missing.map(skillName).join(', ')}`}
                </span>
                <div className="match-bar"><Meter value={percent} label={`${category.category} match`} /></div>
                <span>{percent}%</span>
              </div>
            </li>
          )
        })}
      </ul>
    </Card>
  )
}

export default MatchSkills

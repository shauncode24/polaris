import { useState } from 'react'
import Field from '../common/Field'
import Section from '../common/Section'
import RepositoryRow from './RepositoryRow'

const KINDS = {
  all: ['All', () => true],
  own: ['Your own', (repo) => !repo.is_fork && !repo.archived],
  fork: ['Forks', (repo) => repo.is_fork],
  archived: ['Archived', (repo) => repo.archived],
  private: ['Private', (repo) => repo.private],
}
const score = (repo) => repo.project_score?.overall ?? 0
const ORDERS = {
  score: ['Highest score', (a, b) => score(b) - score(a)],
  updated: ['Last updated', (a, b) => new Date(b.pushed_at || 0) - new Date(a.pushed_at || 0)],
  name: ['Name', (a, b) => a.name.localeCompare(b.name)],
}
const options = (choices) => Object.entries(choices).map(([value, [label]]) => <option key={value} value={value}>{label}</option>)

function RepositoriesTab({ repositories, owner }) {
  const [query, setQuery] = useState('')
  const [kind, setKind] = useState('all')
  const [order, setOrder] = useState('score')

  const words = query.trim().toLowerCase()
  const shown = repositories
    .filter(KINDS[kind][1])
    .filter((repo) => [repo.name, repo.description, ...(repo.languages ?? []), ...(repo.topics ?? [])]
      .some((text) => text?.toLowerCase().includes(words)))
    .sort(ORDERS[order][1])

  return (
    <Section title="Repositories">
      <div className="field-row">
        <Field label="Search">
          <input type="search" placeholder="Name, language or topic" value={query} onChange={(event) => setQuery(event.target.value)} />
        </Field>
        <Field label="Show"><select value={kind} onChange={(event) => setKind(event.target.value)}>{options(KINDS)}</select></Field>
        <Field label="Order"><select value={order} onChange={(event) => setOrder(event.target.value)}>{options(ORDERS)}</select></Field>
      </div>
      <p className="sec-note" role="status">
        {shown.length === 0 ? 'No repositories match.' : `${shown.length} of ${repositories.length} shown`}
      </p>
      <ul className="sec-rows">{shown.map((repo) => <RepositoryRow key={repo.name} repo={repo} owner={owner} />)}</ul>
    </Section>
  )
}

export default RepositoriesTab

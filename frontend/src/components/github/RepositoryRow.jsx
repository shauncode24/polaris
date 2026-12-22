import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import ItemList from '../common/ItemList'
import { formatRelativeTime } from '../../utils/formatRelativeTime'
import { ARCHITECTURE } from './repoText'
import ScoreParts from './ScoreParts'

const TIERS = { flagship: 'Flagship', career: 'Career project', experiment: 'Experiment' }
const MODES = { collaborative: 'Collaborative', mixed: 'Partly collaborative', solo: 'Solo' }

function RepositoryRow({ repo, owner }) {
  const { breakdown, overall = 0 } = repo.project_score ?? {}
  // Someone else's work: its architecture and pull requests say nothing about you.
  const notYours = repo.is_fork && repo.is_meaningful_fork_contribution === false
  const messages = repo.commit_hygiene
  const pulls = repo.collaboration
  const facts = [
    repo.private ? 'Private' : 'Public',
    `Updated ${formatRelativeTime(repo.pushed_at)}`,
    !notYours && MODES[pulls?.mode],
    !notYours && ARCHITECTURE[repo.architecture_assessment?.depth_label],
  ]
  return (
    <ExpandRow
      title={repo.name}
      facts={facts.filter(Boolean).join(' · ')}
      end={(
        <>
          {TIERS[repo.tier] && <Chip tone={repo.tier === 'flagship' ? 'success' : 'neutral'}>{TIERS[repo.tier]}</Chip>}
          {repo.archived && <Chip>Archived</Chip>}
          {repo.is_fork && <Chip>{notYours ? 'Fork, no commits of yours' : 'Fork you added to'}</Chip>}
          <strong aria-label={`Score ${overall} of 100`}>{overall}</strong>
        </>
      )}
    >
      {repo.description && <p>{repo.description}</p>}
      {repo.headline && <p className="sec-note">{repo.headline}</p>}
      {breakdown && (
        <ScoreParts
          of={repo.name}
          parts={[
            ['Activity', breakdown.activity, 25], ['Engineering', breakdown.engineering, 30],
            ['Maintenance', breakdown.maintenance, 20], ['Documentation', breakdown.documentation, 15],
            ['Commits', breakdown.commit_hygiene, 5], ['Collaboration', breakdown.collaboration, 5],
          ]}
        />
      )}
      {!notYours && <ItemList title="Architecture" items={repo.architecture_assessment?.observations} />}
      {messages?.sample_size > 0 && (
        <p>
          Commit messages: {messages.conventional_pct}% use a conventional prefix, {messages.generic_pct}% are generic,
          {' '}{Math.round(messages.avg_length)} characters on average.
          {messages.burst_detected && ' Many commits arrived in one short burst.'}
        </p>
      )}
      {pulls?.pr_count > 0 && (
        <p>{pulls.pr_count} pull request{pulls.pr_count === 1 ? '' : 's'}, {pulls.reviewed_pr_count} reviewed by someone else.</p>
      )}
      <ItemList title="Languages and topics" items={[...new Set([...(repo.languages ?? []), ...(repo.topics ?? [])])]} tags />
      {owner && (
        <p>
          <a className="sec-link" href={`https://github.com/${owner}/${repo.name}`} target="_blank" rel="noopener noreferrer">
            Open<span className="visually-hidden"> {repo.name}</span> on GitHub
          </a>
        </p>
      )}
    </ExpandRow>
  )
}

export default RepositoryRow

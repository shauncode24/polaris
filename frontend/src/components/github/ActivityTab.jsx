import ExpandRow from '../common/ExpandRow'
import Meter from '../common/Meter'
import Section from '../common/Section'
import { formatRelativeTime } from '../../utils/formatRelativeTime'

function ActivityTab({ repositories }) {
  const active = repositories.filter((repo) => repo.commits_last_30_days > 0)
    .sort((a, b) => b.commits_last_30_days - a.commits_last_30_days)
  const updated = repositories.filter((repo) => repo.pushed_at)
    .sort((a, b) => new Date(b.pushed_at) - new Date(a.pushed_at)).slice(0, 10)
  return (
    <div className="sec-columns">
      <Section title="Commits in the last 30 days">
        {active.length === 0 && <p>None in the repositories you synced.</p>}
        <ul className="sec-rows">
          {active.map(({ name, commits_last_30_days: commits }) => (
            <ExpandRow
              key={name}
              title={name}
              end={<><Meter value={(100 * commits) / active[0].commits_last_30_days} label={`${name}: commits, against your busiest repository`} /><span>{commits}</span></>}
            />
          ))}
        </ul>
      </Section>
      <Section title="Last updated">
        <ul className="sec-rows">
          {updated.map((repo) => <ExpandRow key={repo.name} title={repo.name} facts={formatRelativeTime(repo.pushed_at)} />)}
        </ul>
      </Section>
    </div>
  )
}

export default ActivityTab

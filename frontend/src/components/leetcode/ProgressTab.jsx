import ItemList from '../common/ItemList'
import Meter from '../common/Meter'
import Section from '../common/Section'
import { skillName } from '../common/skillName'

const TRENDS = { improving: 'Going up', flat: 'Steady', declining: 'Going down' }
const EVENTS = { 'leetcode sync': 'LeetCode sync', 'leetcode manual submission': 'Counts entered', 'github sync': 'GitHub sync' }

const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })

function Fact({ label, value }) {
  return value == null || value === false ? null : <div><dt>{label}</dt><dd>{value}</dd></div>
}

function Balance({ quadrant, history }) {
  if (!quadrant) {
    return (
      <Section title="Problem solving and building">
        <p>Sync both LeetCode and GitHub to compare how much you solve with how much you build.</p>
      </Section>
    )
  }
  return (
    <Section title={`Problem solving and building: ${quadrant.quadrant_label}`}>
      <p>{quadrant.description}</p>
      <div className="sec-group">
        <p>LeetCode {quadrant.leetcode_score} of 100</p><Meter value={quadrant.leetcode_score} label="LeetCode score" />
        <p>GitHub {quadrant.github_score} of 100</p><Meter value={quadrant.github_score} label="GitHub score" tone="success" />
      </div>
      {history.length > 1 && (
        <details className="sec-why">
          <summary>Past scores</summary>
          <table className="lc-history">
            <thead><tr><th scope="col">Date</th><th scope="col">After</th><th scope="col">LeetCode</th><th scope="col">GitHub</th></tr></thead>
            <tbody>
              {history.map((point) => (
                <tr key={point.computed_at}>
                  <td>{day(point.computed_at)}</td><td>{EVENTS[point.source_event] ?? point.source_event}</td>
                  <td>{point.leetcode_score}</td><td>{point.github_score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}
    </Section>
  )
}

function Changes({ insights }) {
  const { progress, skill_evidence_detail: evidence, plan_adherence: advice = [] } = insights
  const changes = [
    progress?.new_problems > 0 && `${progress.new_problems} more problem${progress.new_problems === 1 ? '' : 's'} solved`,
    ...(progress?.mastery_changes ?? []).map((change) => `${change.topic}: from ${change.from.toLowerCase()} to ${change.to.toLowerCase()}`),
    ...(evidence?.new ?? []).map((skill) => `New evidence for ${skillName(skill)}`),
  ].filter(Boolean)
  return (
    <Section title="Since your last sync">
      {changes.length === 0 ? <p>Nothing changed.</p> : <ItemList items={changes} />}
      <ItemList
        title="The coach's last advice"
        items={advice.map((item) => (item.status === 'followed'
          ? `${item.topic}: ${item.new_problems_since_recommendation} solved since`
          : `${item.topic}: not practised yet`))}
      />
    </Section>
  )
}

function ProgressTab({ summary, insights, quadrant, history, firstSync }) {
  const habits = insights.practice_habits ?? {}
  const trajectory = insights.contest_trajectory ?? {}
  return (
    <>
      <Section title="Habits">
        <dl className="sec-facts">
          <Fact label="Current streak" value={`${Math.max(0, summary.current_streak ?? 0)} days`} />
          <Fact label="Longest streak" value={`${summary.longest_streak ?? 0} days`} />
          <Fact label="Longest gap" value={summary.longest_gap_days != null && `${summary.longest_gap_days} days`} />
          <Fact label="Problems on an active day" value={habits.average_session_length} />
          <Fact label="Mostly solves" value={habits.preferred_difficulty !== 'None' && habits.preferred_difficulty} />
          <Fact label="Contests" value={summary.attended_contests_count ?? 0} />
          <Fact label="Contest rating is" value={TRENDS[trajectory.trend]} />
        </dl>
        {insights.difficulty_insight && <p>{insights.difficulty_insight}</p>}
      </Section>
      {firstSync
        ? <Section title="Since your last sync"><p>This is your first sync. Changes appear after the next one.</p></Section>
        : <Changes insights={insights} />}
      <Balance quadrant={quadrant} history={history} />
    </>
  )
}

export default ProgressTab

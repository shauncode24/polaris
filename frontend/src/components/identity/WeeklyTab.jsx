import { useCallback, useState } from 'react'
import { getWeeklyBrief, refreshWeeklyBrief } from '../../api/identity'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import { formatDate } from '../../utils/formatDate'
import AiChip from '../common/AiChip'
import Button from '../common/Button'
import EmptyState from '../common/EmptyState'
import ErrorMessage from '../common/ErrorMessage'
import ItemList from '../common/ItemList'
import LoadError from '../common/LoadError'
import Loading from '../common/Loading'
import Section from '../common/Section'
import { skillName } from '../common/skillName'
import Working from '../common/Working'
import { signed } from './identityText'

const skillChange = (item) => `${skillName(item.skill)} ${signed(Math.round(item.delta * 100))}%`

function Changes({ facts }) {
  const figures = [
    [facts.resume_score_delta, 'resume score'],
    [facts.github_commits_delta, 'commits'],
    [facts.github_new_repos || null, 'repositories'],
    [facts.leetcode_solved_delta, 'problems solved'],
  ].filter(([value]) => value != null)
  const trends = [['Documentation', facts.github_documentation_trend], ['Testing', facts.github_testing_trend]]
    .filter(([, trend]) => trend)
    .map(([name, trend]) => `${name} is ${trend.toLowerCase()}`)
  return (
    <Section title="In numbers" note={`Compared with ${formatDate(facts.previous_generated_at)}.`}>
      {figures.length > 0 && (
        <ul className="sec-figures">
          {figures.map(([value, label]) => <li key={label}><strong>{signed(value)}</strong><span>{label}</span></li>)}
        </ul>
      )}
      <ItemList title="On GitHub" items={trends} />
      <ItemList title="New technologies" items={facts.github_new_technologies} tags />
      <ItemList title="Skills with more evidence" items={facts.skills_strengthened.map(skillChange)} tags />
      <ItemList title="Skills with less evidence" items={facts.skills_weakened.map(skillChange)} tags />
      <ItemList title="Goals" items={facts.goals_progress.map((goal) => `${goal.title}: ${Math.round(goal.status_pct ?? 0)}% done`)} />
    </Section>
  )
}

function WeeklyTab() {
  const { token } = useAuth()
  const saved = useLoad(useCallback(() => getWeeklyBrief(token).then((brief) => ({ brief })), [token]))
  const [fresh, setFresh] = useState(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')
  const brief = fresh ?? saved.data?.brief

  async function write() {
    setRunning(true)
    setError('')
    try {
      setFresh(await refreshWeeklyBrief(token))
    } catch (err) {
      setError(err.message)
    } finally {
      setRunning(false)
    }
  }

  if (saved.error) return <LoadError what="your weekly brief" reason={saved.error} onRetry={saved.reload} />
  if (!saved.data) return <Loading what="your weekly brief" />
  return (
    <>
      {running && <Working title="Writing your weekly brief" />}
      <ErrorMessage onRetry={write}>{error}</ErrorMessage>
      {!brief && !running && (
        <EmptyState
          title="No weekly brief yet"
          message="It compares your profile now with at least a week ago: what changed, and what would help most next."
          ctaLabel="Write my brief"
          onCta={write}
        />
      )}
      {brief && (
        <>
          <Section title={brief.narrative.headline || 'Your week'} side={brief.facts.previous_generated_at && <AiChip degraded={brief.analysis_degraded} />} note={brief.generated_at && `Written ${formatDate(brief.generated_at)}`}>
            <ItemList title="What changed" items={brief.narrative.whats_changed} />
            {brief.narrative.biggest_leverage_move && (
              <div className="sec-group"><h3>What to do next</h3><p>{brief.narrative.biggest_leverage_move}</p></div>
            )}
            <div><Button type="button" variant="outline" size="sm" onClick={write} disabled={running}>Write it again</Button></div>
          </Section>
          {brief.facts.previous_generated_at && <Changes facts={brief.facts} />}
        </>
      )}
    </>
  )
}

export default WeeklyTab

import { useToast } from '../../contexts/ToastContext'
import { formatDate } from '../../utils/formatDate'
import Button from '../common/Button'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import ErrorMessage from '../common/ErrorMessage'
import ItemList from '../common/ItemList'
import Section from '../common/Section'
import Working from '../common/Working'
import { withoutIds } from './resumeText'
import './ReviewTab.css'

function Rewrite({ bullet }) {
  const toast = useToast()
  async function copy() {
    try {
      await navigator.clipboard.writeText(bullet.rewrite)
      toast({ title: 'Copied.' })
    } catch {
      toast({ title: "Couldn't copy.", detail: 'Select the text and copy it instead.', tone: 'error' })
    }
  }
  return (
    <li className="rewrite">
      <h3>{bullet.source_label}</h3>
      <dl>
        <div><dt>Before</dt><dd>{bullet.original}</dd></div>
        <div className="rewrite__after"><dt>After</dt><dd>{bullet.rewrite}</dd></div>
      </dl>
      {bullet.flags?.length > 0 && (
        <div className="rewrite__check">
          <Chip tone="warning">Check before using</Chip>
          <ul className="sec-bullets">{bullet.flags.map((flag) => <li key={flag}>{flag}</li>)}</ul>
        </div>
      )}
      <div className="sec-actions">
        <Button type="button" variant="outline" size="sm" onClick={copy}>Copy</Button>
        {bullet.rewrite_rationale && <details className="sec-why"><summary>Why</summary><p>{withoutIds(bullet.rewrite_rationale)}</p></details>}
      </div>
    </li>
  )
}

function Review({ review, running, onRun }) {
  const { stats } = review
  const rewrites = (review.bullet_reviews ?? []).filter((bullet) => bullet.rewrite)
  return (
    <>
      <Section
        title="AI review"
        note={`Last run ${formatDate(review.created_at)}.`}
        side={review.analysis_degraded
          ? <Chip tone="warning">Simplified: the AI didn&apos;t answer</Chip>
          : <Chip tone="ai">Written by AI</Chip>}
      >
        <p>{withoutIds(review.summary)}</p>
        {stats && (
          <dl className="sec-facts">
            <div><dt>Lines read</dt><dd>{stats.total_bullets}</dd></div>
            <div><dt>Could be better</dt><dd>{stats.flagged_bullets}</dd></div>
            <div><dt>Without a number</dt><dd>{stats.missing_metric_count}</dd></div>
            <div><dt>Weak opening verb</dt><dd>{stats.weak_verb_count ?? 0}</dd></div>
            <div><dt>Passive voice</dt><dd>{stats.passive_voice_count ?? 0}</dd></div>
          </dl>
        )}
        <ItemList title="Strengths" items={review.strengths.map(withoutIds)} />
        <ItemList title="Fix first" items={review.top_priority_fixes.map(withoutIds)} ordered />
        <div><Button variant="outline" size="sm" onClick={onRun} disabled={running}>Run again</Button></div>
      </Section>
      {rewrites.length > 0 && (
        <Section title="Suggested rewrites" note="Copy the ones that are true, and change what isn't.">
          <ul className="sec-rows">{rewrites.map((bullet) => <Rewrite key={bullet.bullet_id} bullet={bullet} />)}</ul>
        </Section>
      )}
    </>
  )
}

function ReviewTab({ review, running, error, onRun }) {
  return (
    <>
      {running && <Working title="Reviewing your resume" />}
      <ErrorMessage onRetry={onRun}>{error}</ErrorMessage>
      {review ? <Review review={review} running={running} onRun={onRun} /> : !running && (
        <EmptyState
          title="No review yet"
          message="AI reads every line and suggests rewrites that keep to what you did."
          ctaLabel="Run AI review"
          onCta={onRun}
        />
      )}
    </>
  )
}

export default ReviewTab

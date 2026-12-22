import Button from '../common/Button'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import ErrorMessage from '../common/ErrorMessage'
import ItemList from '../common/ItemList'
import Section from '../common/Section'
import Working from '../common/Working'

const TONES = { High: 'warning' }

function Recommendations({ items }) {
  return (
    <Section title="What to practise next">
      {items.length === 0 ? <p className="sec-note">Nothing stands out. Keep solving problems.</p> : (
        <ul className="sec-rows">
          {items.map((item) => (
            <li key={item.action} className="sec-row sec-row--plain">
              <Chip tone={TONES[item.priority]}>{item.priority} priority</Chip>
              <span className="sec-row__title">{item.action}<br /><span className="sec-note">{item.reason}</span></span>
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function CoachTab({ review, recommendations, running, error, onRun }) {
  return (
    <>
      {running && <Working title="Writing your coaching" />}
      <ErrorMessage onRetry={onRun}>{error}</ErrorMessage>
      {review ? (
        <Section
          title="AI coach"
          side={review.analysis_degraded
            ? <Chip tone="warning">Simplified: the AI didn&apos;t answer</Chip>
            : <Chip tone="ai">Written by AI</Chip>}
        >
          <p>{review.interview_coach}</p>
          {review.learning_strategy && <div className="sec-group"><h3>Learning strategy</h3><p>{review.learning_strategy}</p></div>}
          <ItemList title="Focus topics" items={review.target_focus_topics} tags />
          <ItemList title="Action plan" items={review.roadmap_actions} ordered />
          <div><Button variant="outline" size="sm" onClick={onRun} disabled={running}>Run again</Button></div>
        </Section>
      ) : !running && (
        <EmptyState
          title="No coaching yet"
          message="AI compares your practice with your GitHub work and suggests what to study."
          ctaLabel="Run AI coach"
          onCta={onRun}
        />
      )}
      <Recommendations items={recommendations} />
    </>
  )
}

export default CoachTab

import Button from '../common/Button'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import ErrorMessage from '../common/ErrorMessage'
import ExpandRow from '../common/ExpandRow'
import ItemList from '../common/ItemList'
import Section from '../common/Section'
import Working from '../common/Working'

function Review({ review, running, onRun }) {
  const habits = review.engineering_habits ?? []
  const recruiter = review.recruiter_perspective ?? {}
  return (
    <>
      <Section
        title="Summary"
        side={review.analysis_degraded
          ? <Chip tone="warning">Simplified: the AI didn&apos;t answer</Chip>
          : <Chip tone="ai">Written by AI</Chip>}
      >
        <p>{review.engineering_assessment}</p>
        <ItemList title="Strengths" items={habits.filter((h) => h.is_strength).map((h) => h.observation)} />
        <ItemList title="Weaknesses" items={habits.filter((h) => !h.is_strength).map((h) => h.observation)} />
        <div><Button variant="outline" size="sm" onClick={onRun} disabled={running}>Run again</Button></div>
      </Section>
      {review.flagship_projects?.length > 0 && (
        <Section title="Projects to lead with">
          {review.flagship_projects.slice(0, 3).map((project) => (
            <div key={project.name} className="sec-group"><h3>{project.name}</h3><p>{project.reason}</p></div>
          ))}
        </Section>
      )}
      {review.role_fit?.length > 0 && (
        <Section title="Role fit" note="From your GitHub work only.">
          <ul className="sec-rows">
            {review.role_fit.map((fit) => (
              <ExpandRow key={fit.role} title={fit.role} end={<span>{fit.rating} of 5</span>}>
                {fit.rationale && <p>{fit.rationale}</p>}
              </ExpandRow>
            ))}
          </ul>
        </Section>
      )}
      {(recruiter.decision || recruiter.notices?.length > 0 || review.growth_story) && (
        <Section title="How others may read it">
          <ItemList title="A recruiter notices" items={recruiter.notices} />
          {recruiter.decision && <p>{recruiter.decision}</p>}
          {review.growth_story && <div className="sec-group"><h3>Your growth</h3><p>{review.growth_story}</p></div>}
        </Section>
      )}
      {review.resume_integration_suggestions?.length > 0 && (
        <Section title="For your resume"><ItemList items={review.resume_integration_suggestions} /></Section>
      )}
    </>
  )
}

function ReviewTab({ review, recommendations, running, error, onRun }) {
  const actions = recommendations.map((item) => item.action)
  const extra = (review?.improvement_roadmap ?? []).filter((step) => !actions.includes(step))
  return (
    <>
      {running && <Working title="Reviewing your repositories" />}
      <ErrorMessage onRetry={onRun}>{error}</ErrorMessage>
      {review ? <Review review={review} running={running} onRun={onRun} /> : !running && (
        <EmptyState
          title="No review yet"
          message="AI reads your synced repositories and says what they show, and what to improve."
          ctaLabel="Run AI review"
          onCta={onRun}
        />
      )}
      {(recommendations.length > 0 || extra.length > 0) && (
        <Section title="Next steps" note="Points show how much each step would help, most useful first.">
          <ol className="sec-rows">
            {recommendations.map((item) => (
              <ExpandRow key={item.action} title={item.action} end={<Chip tone="success">+{item.impact} points</Chip>} />
            ))}
            {extra.map((step) => <ExpandRow key={step} title={step} end={<Chip tone="ai">Suggested by AI</Chip>} />)}
          </ol>
        </Section>
      )}
    </>
  )
}

export default ReviewTab

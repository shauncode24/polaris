import { Link } from 'react-router-dom'
import { formatDate } from '../../utils/formatDate'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import ItemList from '../common/ItemList'
import Section from '../common/Section'
import ShowMore from '../common/ShowMore'
import { skillName } from '../common/skillName'
import { matchTone } from '../jobs/jobText'
import { withoutIds } from './resumeText'

const PRIORITIES = { high: ['warning', 'High priority'], medium: ['neutral', 'Medium priority'], low: ['neutral', 'Low priority'] }

function Fixes({ suggestions }) {
  return (
    <Section title="What to fix first">
      <ShowMore items={suggestions} limit={5}>
        {(shown) => (
          <ul className="sec-rows">
            {shown.map((fix) => {
              const [tone, label] = PRIORITIES[fix.priority] ?? PRIORITIES.low
              return (
                <ExpandRow key={fix.title} title={fix.title} end={<Chip tone={tone}>{label}</Chip>}>
                  <p>{fix.detail}</p>
                  {fix.impact && <p className="sec-note">{fix.impact}</p>}
                </ExpandRow>
              )
            })}
          </ul>
        )}
      </ShowMore>
    </Section>
  )
}

function Jobs({ jobs }) {
  return (
    <Section title="Your jobs" side={jobs.length > 0 && <Link className="sec-link" to="/job-intelligence">All jobs</Link>}>
      {jobs.length === 0 ? (
        <>
          <p>Compare a job with your profile, then make a resume for it from your own evidence.</p>
          <div><Button as={Link} to="/job-intelligence" variant="outline" size="sm">Go to jobs</Button></div>
        </>
      ) : (
        <>
          <p className="sec-note">Make a resume for one of these from your own evidence.</p>
          <ul className="sec-rows">
            {jobs.map((job) => (
              <ExpandRow
                key={job.id}
                title={<Link to={`/tailored-resume?jobId=${job.id}`}>{job.role}</Link>}
                facts={job.company}
                end={job.match_pct != null && <Chip tone={matchTone(job.match_pct)}>{job.match_pct}% match</Chip>}
              />
            ))}
          </ul>
        </>
      )}
    </Section>
  )
}

function Changes({ evolution }) {
  const names = (skills) => skills?.map((item) => skillName(item.skill ?? item))
  const lists = [
    ['Skills added', evolution.skills_gained], ['Skills no longer there', evolution.skills_lost],
    ['Stronger evidence', evolution.skills_strengthened], ['Weaker evidence', evolution.skills_weakened],
  ]
  return (
    <Section
      title="Since your last upload"
      note={`${formatDate(evolution.previous_snapshot_at)} to ${formatDate(evolution.current_snapshot_at)}`}
    >
      {lists.every(([, items]) => !items?.length) && <p>Your skills didn&apos;t change.</p>}
      {lists.map(([title, items]) => <ItemList key={title} title={title} items={names(items)} tags />)}
    </Section>
  )
}

function OverviewTab({ workspace, evolution }) {
  const { latest_analysis: analysis, latest_review: review, resume_vs_jobs: jobs, versions } = workspace
  const weaknesses = review?.top_priority_fixes ?? []
  return (
    <>
      {review && (
        <Section title="Summary" side={!review.analysis_degraded && <Chip tone="ai">Written by AI</Chip>}>
          <p>{withoutIds(review.summary)}</p>
          <div className="sec-columns">
            <ItemList title="Strengths" items={review.strengths.map(withoutIds)} />
            <ItemList title="Weaknesses" items={weaknesses.map(withoutIds)} />
          </div>
        </Section>
      )}
      {analysis?.suggestions?.length > 0 && <Fixes suggestions={analysis.suggestions} />}
      <Jobs jobs={jobs} />
      {evolution?.has_previous && <Changes evolution={evolution} />}
      {versions.length > 1 && (
        <Section title="Versions">
          <ul className="sec-rows">
            {versions.map((version) => (
              <ExpandRow
                key={version.id}
                title={`${version.version}: ${version.filename || 'resume'}`}
                facts={formatDate(version.created_at)}
                end={version.is_current && <Chip tone="success">Current</Chip>}
              />
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

export default OverviewTab

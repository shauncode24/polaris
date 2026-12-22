import { Link } from 'react-router-dom'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import ScoreRing from '../common/ScoreRing'
import { skillName } from '../common/skillName'
import { topGaps } from '../jobs/topGaps'
import Panel, { Loaded } from './Panel'

function Match({ report, percentage }) {
  const gaps = topGaps(report)
  return (
    <div className="home-score">
      <ScoreRing value={percentage} label="Match" />
      <div className="home-score__detail">
        <h3>Top gaps</h3>
        {gaps.length === 0 && <p className="home-note">No gaps found.</p>}
        <ul>
          {gaps.map((gap) => (
            <li key={gap.skill} className="home-line">
              <span>{skillName(gap.skill)}</span>
              <Chip tone="warning">{gap.label}</Chip>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

// `match` is the saved comparison. It is only asked for while the job list says
// there is a current one, because asking otherwise starts a new comparison.
function PrimaryJobCard({ job, match }) {
  if (!job) {
    return (
      <Panel title="Primary target job">
        <EmptyState compact message="No target job yet." ctaLabel="Add a job" ctaTo="/job-intelligence?add=1" />
      </Panel>
    )
  }
  const query = `?jobId=${job.id}`
  return (
    <Panel title={job.is_primary ? 'Primary target job' : 'Newest job'}>
      <p className="home-job-name">{[job.role || 'Untitled role', job.company].filter(Boolean).join(' · ')}</p>
      {job.overall_match_percentage == null ? (
        <p className="home-note">There is no up-to-date match for this job. Open the match to compare your profile.</p>
      ) : (
        <Loaded what="your match" state={match}>
          {(data) => <Match report={data.report} percentage={data.overall_match.percentage} />}
        </Loaded>
      )}
      <nav className="home-actions home-actions--end" aria-label="This job">
        <Link className="home-link" to={`/jobs${query}`}>Match</Link>
        <Link className="home-link" to={`/tailored-resume${query}`}>Resume</Link>
        <Link className="home-link" to={`/interview-kit${query}`}>Interview kit</Link>
      </nav>
    </Panel>
  )
}

export default PrimaryJobCard

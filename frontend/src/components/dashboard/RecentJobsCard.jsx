import { Link } from 'react-router-dom'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import { newestFirst } from './newestFirst'
import Panel from './Panel'

const startOfDay = (value) => new Date(value).setHours(0, 0, 0, 0)

function added(iso) {
  const days = Math.round((startOfDay(Date.now()) - startOfDay(iso)) / 86400000)
  if (days <= 0) return 'Added today'
  if (days === 1) return 'Added yesterday'
  if (days < 7) return `Added ${days} days ago`
  return `Added ${new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })}`
}

function RecentJobsCard({ jobs }) {
  return (
    <Panel title="Recent jobs" to="/job-intelligence" linkLabel="See all jobs">
      {jobs.length === 0 ? (
        <EmptyState compact message="No jobs added yet." ctaLabel="Add a job" ctaTo="/job-intelligence?add=1" />
      ) : (
        <ul className="home-rows">
          {newestFirst(jobs).slice(0, 3).map((job) => {
            const match = job.overall_match_percentage
            return (
              <li key={job.id}>
                <Link className="home-row" to={`/jobs?jobId=${job.id}`}>
                  <span className="home-row__text">
                    <strong>{job.role || 'Untitled role'}</strong>
                    <span className="home-note">{[job.company, added(job.created_at)].filter(Boolean).join(' · ')}</span>
                  </span>
                  {match != null && <Chip tone={match >= 75 ? 'success' : 'warning'}>{Math.round(match)}% match</Chip>}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Panel>
  )
}

export default RecentJobsCard

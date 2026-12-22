import { Link, useNavigate } from 'react-router-dom'
import Chip from '../common/Chip'
import IconButton from '../common/IconButton'
import Menu from '../common/Menu'
import { jobName, matchTone, roleOf, SENIORITY } from './jobText'

const day = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' })

function JobRow({ job, ticked, canTick, busy, onTick, onPrimary, onDelete }) {
  const navigate = useNavigate()
  const open = (path) => () => navigate(`${path}?jobId=${job.id}`)

  return (
    <li className="job-row">
      <input
        type="checkbox"
        aria-label={`Compare ${jobName(job)}`}
        checked={ticked}
        disabled={!ticked && !canTick}
        onChange={onTick}
      />
      <div className="job-row__text">
        <Link to={`/job?jobId=${job.id}`}>{roleOf(job)}</Link>
        <p>{[job.company, SENIORITY[job.seniority_level], `Added ${day(job.created_at)}`].filter(Boolean).join(' · ')}</p>
      </div>
      <div className="job-row__side">
        {job.is_primary && <Chip tone="success">Primary target</Chip>}
        {job.overall_match_percentage == null
          ? <Link className="job-link" to={`/jobs?jobId=${job.id}`}>See your match</Link>
          : (
            <Link to={`/jobs?jobId=${job.id}`} aria-label={`Your match with ${jobName(job)}`}>
              <Chip tone={matchTone(job.overall_match_percentage)}>{Math.round(job.overall_match_percentage)}% match</Chip>
            </Link>
          )}
        <IconButton
          label={job.is_primary ? `Stop targeting ${jobName(job)}` : `Make ${jobName(job)} your primary target`}
          aria-pressed={job.is_primary}
          disabled={busy}
          onClick={onPrimary}
        >
          <span aria-hidden="true">{job.is_primary ? '★' : '☆'}</span>
        </IconButton>
        <Menu
          label={`More for ${jobName(job)}`}
          actions={[
            { label: 'Tailored resume', onClick: open('/tailored-resume') },
            { label: 'Interview kit', onClick: open('/interview-kit') },
            { label: 'Plan for this job', onClick: open('/career-planner') },
            { label: 'Delete', onClick: onDelete, disabled: busy },
          ]}
        />
      </div>
    </li>
  )
}

export default JobRow

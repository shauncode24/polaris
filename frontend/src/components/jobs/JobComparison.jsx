import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { compareJobs } from '../../api/jobIntelligence'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import Card from '../common/Card'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import LoadError from '../common/LoadError'
import Loading from '../common/Loading'
import { skillName } from '../common/skillName'
import '../common/Section.css'
import { NEEDS, roleOf } from './jobText'

const STATUS = { have: ['success', 'You have it'], partial: ['neutral', 'Partly'], missing: ['warning', 'Gap'] }

// `ids` is a comma-separated list, as in the address.
function JobComparison({ ids }) {
  const { token } = useAuth()
  const { data, error, reload } = useLoad(useCallback(() => compareJobs(token, ids.split(',')), [token, ids]))
  const [onlyDifferences, setOnlyDifferences] = useState(false)
  const [onlyGaps, setOnlyGaps] = useState(false)

  if (error) return <LoadError what="this comparison" reason={error} onRetry={reload} />
  if (!data) return <Loading what="this comparison" />

  const { jobs } = data
  const skills = data.skills.filter((row) => (
    (!onlyGaps || row.status !== 'have')
    && (!onlyDifferences || new Set(jobs.map((job) => row.bands[job.id])).size > 1)
  ))

  return (
    <>
      <ul className="compare-cards">
        {jobs.map((job) => (
          <li key={job.id}>
            <Card>
              <h2><Link to={`/job?jobId=${job.id}`}>{roleOf(job)}</Link></h2>
              <p className="sec-note">{job.company || 'Company not stated'}</p>
              {job.overall_match ? (
                <>
                  <p className="compare-score">{Math.round(job.overall_match.percentage)}%</p>
                  <p className="sec-note">
                    Required {job.overall_match.required_matched} · Nice to have {job.overall_match.nice_to_have_matched}
                  </p>
                </>
              ) : <p className="sec-note">No skills were found in this description.</p>}
              {job.is_primary && <Chip tone="success">Primary target</Chip>}
            </Card>
          </li>
        ))}
      </ul>

      <div className="choices" role="group" aria-label="Show">
        <button type="button" aria-pressed={onlyDifferences} onClick={() => setOnlyDifferences(!onlyDifferences)}>Only differences</button>
        <button type="button" aria-pressed={onlyGaps} onClick={() => setOnlyGaps(!onlyGaps)}>Only gaps</button>
      </div>

      {skills.length === 0 ? <EmptyState message="No skills match this filter." /> : (
        <div className="compare-table" tabIndex={0} role="region" aria-label="Skills in each job">
          <table>
            <thead>
              <tr>
                <th scope="col">Skill</th>
                <th scope="col">You</th>
                {jobs.map((job) => (
                  <th key={job.id} scope="col">
                    <Link to={`/job?jobId=${job.id}`}>{roleOf(job)}</Link>
                    {job.company && <small>{job.company}</small>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {skills.map((row) => (
                <tr key={row.skill}>
                  <th scope="row">{skillName(row.skill)}</th>
                  <td><Chip tone={STATUS[row.status][0]}>{STATUS[row.status][1]}</Chip></td>
                  {jobs.map((job) => (
                    <td key={job.id}>
                      {row.bands[job.id]
                        ? <span className={row.bands[job.id] === 'required' ? 'compare-required' : ''}>{NEEDS[row.bands[job.id]]}</span>
                        : <span className="sec-note">Not asked for</span>}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

export default JobComparison

import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getSkillGapForJob } from '../api/skillGap'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import Chip from '../components/common/Chip'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import ScoreRing from '../components/common/ScoreRing'
import Working from '../components/common/Working'
import { skillName } from '../components/common/skillName'
import MatchSkills, { MatchCategories } from '../components/jobs/MatchSkills'
import { SEVERITY } from '../components/jobs/jobText'
import { topGaps } from '../components/jobs/topGaps'
import { useAuth } from '../contexts/AuthContext'
import './JobOverviewPage.css'
import './MatchPage.css'

function Verdicts({ title, items }) {
  if (items.length === 0) return null
  return (
    <div className="job-group">
      <h3>{title}</h3>
      <ul className="bullets">{items.map((text) => <li key={text}>{text}</li>)}</ul>
    </div>
  )
}

function MatchPage() {
  const { token } = useAuth()
  const { job, updateJob } = useOutletContext()
  const [match, setMatch] = useState(null)
  const [working, setWorking] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async (regenerate, isCurrent = () => true) => {
    setWorking(true)
    setError('')
    try {
      const data = await getSkillGapForJob(token, job.id, { regenerate })
      // The score beside the job's name now matches what is on the page.
      updateJob(job.id, { overall_match_percentage: data.overall_match.percentage })
      if (isCurrent()) setMatch(data)
    } catch (err) {
      if (isCurrent()) setError(err.message)
    } finally {
      if (isCurrent()) setWorking(false)
    }
  }, [token, job.id, updateJob])

  useEffect(() => {
    let current = true
    load(false, () => current)
    return () => { current = false }
  }, [load])

  if (!match) {
    return working
      ? <Working title="Comparing your profile with this job" />
      : <LoadError what="your match" reason={error} onRetry={() => load(false)} />
  }

  const { report, overall_match: overall, analysis } = match
  const gaps = topGaps(report)
  const details = [...report.missing, ...report.partial]

  return (
    <div className="job-over">
      {working && <Working title="Comparing your profile with this job" />}
      <ErrorMessage onRetry={() => load(true)}>{error}</ErrorMessage>

      <div className="match-top">
        <Card as="section" className="job-card">
          <div className="job-card__head">
            <h2>Overall match</h2>
            <Button size="sm" variant="outline" onClick={() => load(true)} disabled={working}>Re-analyse</Button>
          </div>
          <div className="match-score">
            <ScoreRing value={overall.percentage} label="Overall match" />
            <div>
              <p><strong>{overall.label}</strong></p>
              <p>{overall.required_matched} required and implied matched</p>
              <p>{overall.nice_to_have_matched} nice to have matched</p>
            </div>
          </div>
        </Card>
        <Card as="section" className="job-card">
          <h2>Top gaps</h2>
          {gaps.length === 0 ? <p>Your record shows every skill this job names.</p> : (
            <ul className="match-gaps">
              {gaps.map((gap) => {
                const { severity, estimated_weeks: weeks } = details.find((row) => row.skill === gap.skill)
                return (
                  <li key={gap.skill}>
                    <strong>{skillName(gap.skill)}</strong>
                    <span className="job-note">
                      {SEVERITY[severity]}{weeks > 0 && ` · About ${weeks} week${weeks === 1 ? '' : 's'}`}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </Card>
      </div>

      {(analysis.executive_summary || analysis.strengths.length > 0 || analysis.risks.length > 0) && (
        <Card as="section" className="job-card">
          <div className="job-card__head">
            <h2>Summary</h2>
            {match.analysis_degraded ? <Chip tone="warning">Simplified: the AI didn&apos;t answer</Chip> : <Chip tone="ai">Written by AI</Chip>}
          </div>
          <p>{analysis.executive_summary}</p>
          <div className="match-verdicts">
            <Verdicts title="Strengths" items={analysis.strengths} />
            <Verdicts title="Risks" items={analysis.risks} />
          </div>
          {analysis.role_focus.length > 0 && (
            <div className="job-group">
              <h3>What this job stresses</h3>
              <ul className="job-tags">{analysis.role_focus.map((focus) => <li key={focus}>{focus}</li>)}</ul>
            </div>
          )}
        </Card>
      )}

      <MatchSkills report={report} needs={needsOf(match.job_intelligence)} />
      <MatchCategories categories={match.category_breakdown} report={report} />

      <div className="match-next">
        <Button as={Link} to={`/career-planner?jobId=${job.id}`}>Plan how to close the gaps</Button>
        <Button as={Link} variant="outline" to={`/tailored-resume?jobId=${job.id}`}>Tailor your resume</Button>
        <Button as={Link} variant="outline" to={`/interview-kit?jobId=${job.id}`}>Practise interview questions</Button>
      </div>
    </div>
  )
}

// How the job asks for each skill; the strongest wording wins.
function needsOf(job) {
  const all = [...job.enriched_nice_to_have, ...job.enriched_implicit_skills, ...job.enriched_required_skills]
  return Object.fromEntries(all.map((skill) => [skill.canonical, skill.requirement_type]))
}

export default MatchPage

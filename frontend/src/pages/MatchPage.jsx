import { useCallback, useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import { getSkillGapForJob } from '../api/skillGap'
import Button from '../components/common/Button'
import Chip from '../components/common/Chip'
import ErrorMessage from '../components/common/ErrorMessage'
import ItemList from '../components/common/ItemList'
import LoadError from '../components/common/LoadError'
import ScoreRing from '../components/common/ScoreRing'
import Section from '../components/common/Section'
import Working from '../components/common/Working'
import { skillName } from '../components/common/skillName'
import MatchSkills, { MatchCategories } from '../components/jobs/MatchSkills'
import { SEVERITY } from '../components/jobs/jobText'
import { topGaps } from '../components/jobs/topGaps'
import { useAuth } from '../contexts/AuthContext'
import './MatchPage.css'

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
    <div className="sec-stack">
      {working && <Working title="Comparing your profile with this job" />}
      <ErrorMessage onRetry={() => load(true)}>{error}</ErrorMessage>

      <div className="sec-columns sec-columns--even">
        <Section
          title="Overall match"
          side={<Button size="sm" variant="outline" onClick={() => load(true)} disabled={working}>Re-analyse</Button>}
        >
          <div className="match-score">
            <ScoreRing value={overall.percentage} label="Overall match" />
            <div>
              <p><strong>{overall.label}</strong></p>
              <p>{overall.required_matched} required and implied matched</p>
              <p>{overall.nice_to_have_matched} nice to have matched</p>
            </div>
          </div>
        </Section>
        <Section title="Top gaps">
          {gaps.length === 0 ? <p>Your record shows every skill this job names.</p> : (
            <ul className="match-gaps">
              {gaps.map((gap) => {
                const { severity, estimated_weeks: weeks } = details.find((row) => row.skill === gap.skill)
                return (
                  <li key={gap.skill}>
                    <strong>{skillName(gap.skill)}</strong>
                    <span className="sec-note">
                      {SEVERITY[severity]}{weeks > 0 && ` · About ${weeks} week${weeks === 1 ? '' : 's'}`}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </Section>
      </div>

      {(analysis.executive_summary || analysis.strengths.length > 0 || analysis.risks.length > 0) && (
        <Section
          title="Summary"
          side={match.analysis_degraded ? <Chip tone="warning">Simplified: the AI didn&apos;t answer</Chip> : <Chip tone="ai">Written by AI</Chip>}
        >
          <p>{analysis.executive_summary}</p>
          <div className="sec-columns">
            <ItemList title="Strengths" items={analysis.strengths} />
            <ItemList title="Risks" items={analysis.risks} />
          </div>
          <ItemList title="What this job stresses" items={analysis.role_focus} tags />
        </Section>
      )}

      <MatchSkills report={report} needs={needsOf(match.job_intelligence)} />
      <MatchCategories categories={match.category_breakdown} report={report} />

      <div className="sec-actions">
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

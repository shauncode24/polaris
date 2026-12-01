import { useEffect, useState } from 'react'
import { analyzeJobIntelligencePdf, analyzeJobIntelligenceText, setPrimaryJob } from '../../api/jobIntelligence'
import { getSkillGapForJob } from '../../api/skillGap'
import { useAuth } from '../../contexts/AuthContext'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ErrorMessage from '../common/ErrorMessage'
import LoadError from '../common/LoadError'
import ScoreRing from '../common/ScoreRing'
import Working from '../common/Working'
import JobIntelligenceForm from '../job-intelligence/JobIntelligenceForm'
import ConfirmFirst from './ConfirmFirst'
import OnboardingFrame from './OnboardingFrame'

const SEVERITY_ORDER = { critical: 0, moderate: 1, minor: 2 }

// The three that matter most: missing skills first, then partly shown ones.
function topGaps(report) {
  const order = report.priority_order || []
  const rank = (gap) => (order.includes(gap.skill) ? order.indexOf(gap.skill) : order.length)
  const sorted = (gaps = []) => [...gaps].sort((a, b) => (
    (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3) || rank(a) - rank(b)
  ))
  return [
    ...sorted(report.missing).map((gap) => ({ skill: gap.skill, label: 'Missing' })),
    ...sorted(report.partial).map((gap) => ({ skill: gap.skill, label: 'Partial' })),
  ].slice(0, 3)
}

function Match({ job, match }) {
  const gaps = topGaps(match.report)
  return (
    <>
      <div className="onb-match__score">
        <ScoreRing value={match.overall_match.percentage} label="Match" />
        <div>
          <p><strong>{match.overall_match.label}</strong></p>
          <p className="onb-hint">{[job.role || 'Untitled role', job.company].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <div>
        <h3>Top gaps</h3>
        {gaps.length === 0 && <p className="onb-hint">No gaps found.</p>}
        {gaps.map((gap) => (
          <div key={gap.skill} className="onb-match__gap">
            <span>{gap.skill}</span>
            <Chip tone="warning">{gap.label}</Chip>
          </div>
        ))}
      </div>
    </>
  )
}

// Adding a job makes it the primary target, then shows how the profile matches.
function JobStep({ frame, setup, reload, onBack, onContinue }) {
  const { token, user } = useAuth()
  const [job, setJob] = useState(setup.job)
  const [phase, setPhase] = useState(null) // 'reading' | 'matching'
  const [error, setError] = useState('')
  const [match, setMatch] = useState(null)
  const [matchError, setMatchError] = useState('')
  const blocked = Boolean(user?.needs_email_confirmation)

  async function loadMatch(id) {
    setPhase('matching')
    setMatch(null)
    setMatchError('')
    try {
      setMatch(await getSkillGapForJob(token, id))
    } catch (err) {
      setMatchError(err.message)
    } finally {
      setPhase(null)
    }
  }

  // A job saved earlier shows its match straight away.
  useEffect(() => {
    if (job) loadMatch(job.id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function analyse({ mode, text, file, company, role }) {
    setPhase('reading')
    setError('')
    let profile
    try {
      const data = mode === 'text'
        ? await analyzeJobIntelligenceText(token, { rawText: text, company, role })
        : await analyzeJobIntelligencePdf(token, file, { company, role })
      profile = data.job_intelligence
    } catch (err) {
      setError(err.message || "Couldn't read this job description.")
      setPhase(null)
      return
    }
    try {
      await setPrimaryJob(token, profile.id, true)
    } catch (err) {
      setError(`The job is saved, but couldn't be made your primary target. ${err.message}`)
    }
    setJob({ id: profile.id, role: profile.role, company: profile.company })
    reload()
    await loadMatch(profile.id)
  }

  const busy = phase !== null

  return (
    <OnboardingFrame
      {...frame}
      notice={false}
      onBack={onBack}
      title="Add a job you want"
      lead="Paste the job description to see how well your profile matches."
      actions={job
        ? <Button type="button" onClick={onContinue} disabled={busy}>Continue</Button>
        : <Button type="button" variant="outline" onClick={onContinue} disabled={busy}>Skip for now</Button>}
    >
      <ConfirmFirst action="add a job" />
      <div className={`onb-job ${job ? 'onb-job--result' : ''}`}>
        {/* The form stays, so that what was typed survives a failure. */}
        <div className="onb-job__form">
          {phase === 'reading' && <Working title="Reading the job description" />}
          <ErrorMessage>{error}</ErrorMessage>
          <JobIntelligenceForm
            onSubmit={analyse}
            loading={busy}
            disabled={blocked}
            title={null}
            note="AI reads the text and extracts skills and requirements."
            submitLabel="Analyse match"
            workingLabel="Analysing…"
          />
        </div>
        {job && (
          <aside className="onb-match" aria-label="Your match">
            <div className="onb-card__head">
              <h2>Your match</h2>
              <Chip tone="ai">AI-analysed</Chip>
            </div>
            {phase === 'matching' && <Working title="Comparing your profile with this job" />}
            {matchError && <LoadError compact what="your match" reason={matchError} onRetry={() => loadMatch(job.id)} />}
            {match && <Match job={job} match={match} />}
          </aside>
        )}
      </div>
    </OnboardingFrame>
  )
}

export default JobStep

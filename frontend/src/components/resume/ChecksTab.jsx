import { useCallback, useState } from 'react'
import { listJobs } from '../../api/jobIntelligence'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import { formatDate } from '../../utils/formatDate'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ErrorMessage from '../common/ErrorMessage'
import ExpandRow from '../common/ExpandRow'
import Field from '../common/Field'
import ItemList from '../common/ItemList'
import Meter from '../common/Meter'
import Section from '../common/Section'
import Working from '../common/Working'
import { skillName } from '../common/skillName'
import { jobName } from '../jobs/jobText'

// The weights are those of the backend's ats_scorer_v2.
const CATEGORIES = [
  ['parsing', 'Can be read by software', 25], ['content_quality', 'Content', 25], ['completeness', 'Completeness', 20],
  ['structure', 'Structure', 15], ['keywords', 'Keywords', 10], ['professionalism', 'Professionalism', 5],
]
const SEVERITY = { high: ['warning', 'High'], medium: ['neutral', 'Medium'], low: ['neutral', 'Low'] }

function Results({ analysis }) {
  const { module_scores: scores = {}, modules = {}, warnings = [] } = analysis
  const keywords = modules.keywords ?? {}
  return (
    <>
      <Section title={`Score: ${analysis.overall_score} of 100`} side={<Chip>{analysis.grade}, {analysis.label.toLowerCase()}</Chip>}>
        <ul className="sec-rows">
          {CATEGORIES.map(([key, label, weight]) => (
            <ExpandRow
              key={key}
              title={label}
              facts={`${weight}% of the score`}
              end={<><Meter value={scores[key]} label={label} /><span>{scores[key] ?? 0}</span></>}
            />
          ))}
        </ul>
      </Section>
      <Section title="Problems found">
        {warnings.length === 0 && <p>No ATS issues found.</p>}
        <ul className="sec-rows">
          {warnings.map((warning) => {
            const [tone, label] = SEVERITY[warning.severity] ?? SEVERITY.low
            return <ExpandRow key={warning.type + warning.detail} title={warning.detail} end={<Chip tone={tone}>{label}</Chip>} />
          })}
        </ul>
      </Section>
      <Section
        title="Keywords"
        note={keywords.using_default ? 'The technologies on your profile, looked for in your resume.' : 'The skills the job asks for, looked for in your resume.'}
      >
        <ItemList title={`Found: ${keywords.matched_count ?? 0}`} items={keywords.matched?.map(skillName)} tags />
        <ItemList title={`Missing: ${keywords.missing_count ?? 0}`} items={keywords.missing?.map(skillName)} tags />
      </Section>
    </>
  )
}

function ChecksTab({ analysis, running, error, onRun }) {
  const { token } = useAuth()
  const { data: jobs } = useLoad(useCallback(() => listJobs(token), [token]))
  const [jobId, setJobId] = useState('')
  return (
    <>
      <Section
        title="ATS checks"
        note={<>These are automated rules that approximate screening software. {analysis && `Last run ${formatDate(analysis.created_at)}.`}</>}
      >
        <form className="field-row" style={{ alignItems: 'end' }} onSubmit={(event) => { event.preventDefault(); onRun(jobId || null) }}>
          {jobs?.length > 0 && (
            <Field label="Check against a job" optional>
              <select value={jobId} onChange={(event) => setJobId(event.target.value)}>
                <option value="">No job</option>
                {jobs.map((job) => <option key={job.id} value={job.id}>{jobName(job)}</option>)}
              </select>
            </Field>
          )}
          <Button type="submit" variant={analysis ? 'outline' : 'primary'} disabled={running}>{analysis ? 'Run again' : 'Run checks'}</Button>
        </form>
      </Section>
      {running && <Working title="Checking your resume" />}
      <ErrorMessage onRetry={() => onRun(jobId || null)}>{error}</ErrorMessage>
      {analysis && <Results analysis={analysis} />}
    </>
  )
}

export default ChecksTab

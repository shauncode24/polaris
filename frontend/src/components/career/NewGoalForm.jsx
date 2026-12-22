import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import Card from '../common/Card'
import ErrorMessage from '../common/ErrorMessage'
import Field from '../common/Field'
import { DateAndPriority } from './GoalList'
import './Plan.css'

function titleFor(role, company) {
  if (!role) return ''
  return company ? `Become a strong ${role} candidate at ${company}` : `Become a strong ${role} candidate`
}

// `jobs` is loaded. `jobId` and `topic` are what the page was opened with.
function NewGoalForm({ jobs, jobId, topic, busy, error, onSubmit, onCancel }) {
  const startingJob = jobs.find((job) => job.id === jobId) ?? jobs.find((job) => job.is_primary) ?? jobs[0]
  const [fromJob, setFromJob] = useState(Boolean(startingJob) && !topic)
  const [chosenId, setChosenId] = useState(startingJob?.id ?? '')
  const [role, setRole] = useState('')
  const [company, setCompany] = useState('')
  const [ownTitle, setOwnTitle] = useState(topic ? `Get better at ${topic}` : null) // null until it is typed in
  const [deadline, setDeadline] = useState('')
  const [priority, setPriority] = useState('')
  const [problem, setProblem] = useState('')

  const job = jobs.find((item) => item.id === chosenId)
  const title = ownTitle ?? (fromJob ? titleFor(job?.role, job?.company) : titleFor(role.trim(), company.trim()))

  function submit(event) {
    event.preventDefault()
    if (fromJob && !job) setProblem('Select a job, or switch to manual entry.')
    else if (!title.trim()) setProblem(role.trim() || ownTitle !== null ? 'Give this goal a title.' : 'Enter a target role.')
    else {
      setProblem('')
      onSubmit({ title: title.trim(), deadline, priority, jobIntelligenceId: fromJob ? job.id : null })
    }
  }

  return (
    <Card as="section" className="plan-card">
      <h2>New goal</h2>
      <form className="plan-form" onSubmit={submit}>
        <div className="choices" role="group" aria-label="Where the goal comes from">
          <button type="button" aria-pressed={fromJob} onClick={() => setFromJob(true)}>From a job</button>
          <button type="button" aria-pressed={!fromJob} onClick={() => setFromJob(false)}>Manual</button>
        </div>
        {fromJob ? (jobs.length > 0 ? (
          <Field label="Job" hint="The plan will focus on this job's missing skills.">
            <select value={chosenId} onChange={(event) => setChosenId(event.target.value)}>
              {jobs.map((item) => (
                <option key={item.id} value={item.id}>
                  {[item.role || 'Untitled role', item.company, item.is_primary && 'primary target'].filter(Boolean).join(' · ')}
                </option>
              ))}
            </select>
          </Field>
        ) : (
          <p className="plan-note">You have no jobs yet. <Link className="plan-link" to="/job-intelligence?add=1">Add a job</Link>, or switch to manual entry.</p>
        )) : (
          <div className="field-row">
            <Field label="Target role"><input value={role} maxLength={200} onChange={(event) => setRole(event.target.value)} /></Field>
            <Field label="Company" optional><input value={company} maxLength={200} onChange={(event) => setCompany(event.target.value)} /></Field>
          </div>
        )}
        <Field label="Title" hint="Filled in for you. Change it if you like.">
          <input value={title} maxLength={500} onChange={(event) => setOwnTitle(event.target.value)} />
        </Field>
        <DateAndPriority deadline={deadline} priority={priority} onDeadline={setDeadline} onPriority={setPriority} />
        <ErrorMessage>{problem || error}</ErrorMessage>
        <div className="plan-actions">
          <Button type="submit" disabled={busy}>{busy ? 'Working…' : 'Generate plan'}</Button>
          {onCancel && <Button type="button" variant="outline" onClick={onCancel} disabled={busy}>Cancel</Button>}
        </div>
      </form>
    </Card>
  )
}

export default NewGoalForm

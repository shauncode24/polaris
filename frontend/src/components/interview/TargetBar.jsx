import { useState } from 'react'
import Button from '../common/Button'
import Card from '../common/Card'
import { Dialog } from '../common/Dialog'
import Field from '../common/Field'
import { jobName } from '../jobs/jobText'
import { GENERAL } from './coachText'

const OTHER = 'other'
const NONE = 'none'

function TargetDialog({ target, jobs, onChange, onClose }) {
  const [choice, setChoice] = useState(target.jobId ?? (target.role || target.company ? OTHER : NONE))
  const [role, setRole] = useState(target.jobId ? '' : target.role)
  const [company, setCompany] = useState(target.jobId ? '' : target.company)

  function save(event) {
    event.preventDefault()
    const job = jobs.find((item) => item.id === choice)
    if (job) onChange({ role: job.role || '', company: job.company || '', jobId: job.id })
    else onChange(choice === OTHER ? { role: role.trim(), company: company.trim(), jobId: null } : GENERAL)
    onClose()
  }

  return (
    <Dialog title="What are you practising for?" onClose={onClose}>
      <form className="sec-stack" onSubmit={save}>
        <Field label="Target">
          <select value={choice} onChange={(event) => setChoice(event.target.value)}>
            {jobs.map((job) => <option key={job.id} value={job.id}>{jobName(job)}{job.is_primary ? ' (primary target)' : ''}</option>)}
            {target.jobId && !jobs.some((job) => job.id === target.jobId) && <option value={target.jobId}>{jobName(target)}</option>}
            <option value={OTHER}>Another role…</option>
            <option value={NONE}>General practice</option>
          </select>
        </Field>
        {choice === OTHER && (
          <div className="field-row">
            <Field label="Role"><input value={role} maxLength={255} onChange={(event) => setRole(event.target.value)} required /></Field>
            <Field label="Company" optional><input value={company} maxLength={255} onChange={(event) => setCompany(event.target.value)} /></Field>
          </div>
        )}
        <div className="dialog__actions">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit">Save</Button>
        </div>
      </form>
    </Dialog>
  )
}

// Who the answers are written for, and how ready the reader looks for it.
function TargetBar({ target, jobs, facts, onChange }) {
  const [changing, setChanging] = useState(false)
  const general = !target.role && !target.company
  const best = [...(facts?.role_fit ?? [])].sort((a, b) => b.rating - a.rating)[0]
  const readiness = target.company && facts?.company_readiness.find((item) => item.company.toLowerCase() === target.company.toLowerCase())
  const notes = [
    best?.rating > 1 && `Your best fit is ${best.role}, ${best.rating} of 5`,
    readiness && `Coding practice for ${readiness.company}: ${readiness.readiness_pct}% ready`,
  ].filter(Boolean)
  return (
    <Card as="section" className="coach-target" aria-label="Target">
      <div>
        <p className="sec-note">Practising for</p>
        <strong>{general ? 'General practice' : jobName(target)}</strong>
        {notes.length > 0 && <p className="sec-note">{notes.join(' · ')}</p>}
      </div>
      <div className="sec-actions">
        <Button type="button" variant="outline" size="sm" onClick={() => setChanging(true)}>Change</Button>
        {!general && <Button type="button" variant="outline" size="sm" onClick={() => onChange(GENERAL)}>Clear</Button>}
      </div>
      {changing && <TargetDialog target={target} jobs={jobs} onChange={onChange} onClose={() => setChanging(false)} />}
    </Card>
  )
}

export default TargetBar

import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import {
  analyzeJobIntelligencePdf, analyzeJobIntelligenceText, deleteJob, listJobs, setPrimaryJob,
} from '../api/jobIntelligence'
import Button from '../components/common/Button'
import Card from '../components/common/Card'
import { ConfirmDialog } from '../components/common/Dialog'
import EmptyState from '../components/common/EmptyState'
import ErrorMessage from '../components/common/ErrorMessage'
import Field from '../components/common/Field'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import Working from '../components/common/Working'
import JobComparison from '../components/jobs/JobComparison'
import JobForm from '../components/jobs/JobForm'
import JobRow from '../components/jobs/JobRow'
import { deleteText, jobName, roleOf } from '../components/jobs/jobText'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useLoad } from '../hooks/useLoad'
import '../components/common/Section.css'
import './JobsPage.css'

const PATH = '/job-intelligence'
const MAX_COMPARED = 4
const CRUMBS = [{ label: 'Jobs', to: PATH }]

function AddJob() {
  const { token } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [makePrimary, setMakePrimary] = useState(false)
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  async function add({ mode, text, file, company, role }) {
    setWorking(true)
    setError('')
    let id
    try {
      const added = mode === 'pdf'
        ? await analyzeJobIntelligencePdf(token, file, { company, role })
        : await analyzeJobIntelligenceText(token, { rawText: text, company, role })
      id = added.job_intelligence.id
    } catch (err) {
      setError(`Couldn't read this job description. ${err.message}`)
      setWorking(false)
      return
    }
    try {
      if (makePrimary) await setPrimaryJob(token, id, true)
      toast({ title: 'Job added.', action: { label: 'See your match', to: `/jobs?jobId=${id}` } })
    } catch (err) {
      toast({ tone: 'error', title: "The job was added, but isn't your primary target.", detail: err.message })
    }
    navigate(`/job?jobId=${id}`)
  }

  return (
    <div className="page page--narrow">
      <PageHeader title="Add a job" crumbs={CRUMBS} description="AI reads the description and lists what the job asks for." />
      {working && <Working title="Reading the job description" />}
      <ErrorMessage>{error}</ErrorMessage>
      {/* The form stays, so that what was typed survives a failure. */}
      <JobForm
        onSubmit={add}
        loading={working}
        extra={(
          <label className="job-check">
            <input type="checkbox" checked={makePrimary} onChange={(event) => setMakePrimary(event.target.checked)} />
            Make this my primary target
          </label>
        )}
      />
    </div>
  )
}

function JobList() {
  const { token } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const loaded = useLoad(useCallback(() => listJobs(token), [token]))
  const [jobs, setJobs] = useState(null)
  const [search, setSearch] = useState('')
  const [order, setOrder] = useState('date')
  const [ticked, setTicked] = useState([])
  const [busy, setBusy] = useState(false)
  const [deleting, setDeleting] = useState(null)
  useEffect(() => { if (loaded.data) setJobs(loaded.data) }, [loaded.data])

  async function changePrimary(job, primary) {
    const before = jobs.find((item) => item.is_primary)
    const show = (id) => setJobs((all) => all.map((item) => ({ ...item, is_primary: item.id === id })))
    setBusy(true)
    try {
      await setPrimaryJob(token, job.id, primary)
      show(primary ? job.id : null)
      toast({
        title: primary ? `${roleOf(job)} is now your primary target.` : 'You have no primary target now.',
        // The one before is put back, or this one is.
        action: { label: 'Undo', onClick: () => undoPrimary(primary ? before : job, primary ? job : null, show) },
      })
    } catch (err) {
      toast({ tone: 'error', title: "Couldn't change the primary target.", detail: err.message })
    } finally {
      setBusy(false)
    }
  }

  async function undoPrimary(earlier, current, show) {
    try {
      await (earlier ? setPrimaryJob(token, earlier.id, true) : setPrimaryJob(token, current.id, false))
      show(earlier?.id ?? null)
    } catch (err) {
      toast({ tone: 'error', title: "Couldn't change the primary target.", detail: err.message })
    }
  }

  async function remove(job) {
    await deleteJob(token, job.id)
    setJobs((all) => all.filter((item) => item.id !== job.id))
    setTicked((ids) => ids.filter((id) => id !== job.id))
    toast({ title: 'Job deleted.' })
  }

  const words = search.trim().toLowerCase()
  const shown = (jobs ?? [])
    .filter((job) => `${job.role ?? ''} ${job.company ?? ''}`.toLowerCase().includes(words))
    .sort((a, b) => (order === 'match'
      ? (b.overall_match_percentage ?? -1) - (a.overall_match_percentage ?? -1)
      : new Date(b.created_at) - new Date(a.created_at)))

  return (
    <div className="page">
      <PageHeader
        title="Jobs"
        crumbs={[{ label: 'Apply' }]}
        description="Your primary target is what plans and practice work toward."
        primary={<Button onClick={() => navigate(`${PATH}?add=1`)}>Add a job</Button>}
      />

      {loaded.error && <LoadError what="your jobs" reason={loaded.error} onRetry={loaded.reload} />}
      {!jobs && !loaded.error && <Loading what="your jobs" />}
      {jobs?.length === 0 && (
        <EmptyState
          title="No jobs saved yet"
          message="Add a job description to see how you match, tailor your resume and practise its interview."
          ctaLabel="Add a job"
          ctaTo={`${PATH}?add=1`}
        />
      )}

      {jobs?.length > 0 && (
        <>
          {jobs.length > 1 && (
            <div className="jobs-filters">
              <Field label="Search"><input type="search" placeholder="Role or company" value={search} onChange={(event) => setSearch(event.target.value)} /></Field>
              <Field label="Sort by">
                <select value={order} onChange={(event) => setOrder(event.target.value)}>
                  <option value="date">Newest first</option>
                  <option value="match">Best match first</option>
                </select>
              </Field>
            </div>
          )}
          {shown.length === 0 ? (
            <EmptyState message={`No jobs match “${search.trim()}”.`} ctaLabel="Clear search" onCta={() => setSearch('')} />
          ) : (
            <Card as="ul" className="job-list">
              {shown.map((job) => (
                <JobRow
                  key={job.id}
                  job={job}
                  busy={busy}
                  ticked={ticked.includes(job.id)}
                  canTick={ticked.length < MAX_COMPARED}
                  onTick={() => setTicked((ids) => (ids.includes(job.id) ? ids.filter((id) => id !== job.id) : [...ids, job.id]))}
                  onPrimary={() => changePrimary(job, !job.is_primary)}
                  onDelete={() => setDeleting(job)}
                />
              ))}
            </Card>
          )}
          {jobs.length > 1 && ticked.length === 0 && <p className="sec-note">Tick two to four jobs to compare them.</p>}
          {ticked.length > 0 && (
            <div className="jobs-selected">
              <p>{ticked.length} selected{ticked.length === 1 && '. Tick one more to compare.'}</p>
              <Button size="sm" disabled={ticked.length < 2} onClick={() => navigate(`${PATH}?compare=${ticked.join(',')}`)}>Compare</Button>
              <Button size="sm" variant="outline" onClick={() => setTicked([])}>Clear</Button>
            </div>
          )}
        </>
      )}

      {deleting && (
        <ConfirmDialog
          title={`Delete ${jobName(deleting)}?`}
          confirmLabel="Delete job"
          busyLabel="Deleting…"
          onConfirm={() => remove(deleting)}
          onClose={() => setDeleting(null)}
        >
          {deleteText}
        </ConfirmDialog>
      )}
    </div>
  )
}

// The address says which: `add`, `compare` (job ids), or neither for the list.
function JobsPage() {
  const [params] = useSearchParams()
  if (params.has('add')) return <AddJob />
  const compared = params.get('compare')
  if (compared) {
    return (
      <div className="page">
        <PageHeader title="Compare jobs" crumbs={CRUMBS} description="What each job asks for, beside what your record shows." />
        <JobComparison ids={compared} />
      </div>
    )
  }
  return <JobList />
}

export default JobsPage

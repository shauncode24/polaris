import { Fragment, Suspense, useCallback, useEffect, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { deleteJob, listJobs, setPrimaryJob } from '../../api/jobIntelligence'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { useLoad } from '../../hooks/useLoad'
import Button from '../common/Button'
import Chip from '../common/Chip'
import { ConfirmDialog } from '../common/Dialog'
import EmptyState from '../common/EmptyState'
import ErrorBoundary from '../common/ErrorBoundary'
import Field from '../common/Field'
import LoadError from '../common/LoadError'
import Loading from '../common/Loading'
import PageHeader from '../common/PageHeader'
import TabRow from '../common/TabRow'
import { deleteText, jobName, matchTone, roleOf, SENIORITY } from '../jobs/jobText'
import { JOB_TABS } from './navigation'
import './JobLayout.css'

// The frame of the pages about one job: which job, what can be done with it and
// its tabs. The job is named in the address (`jobId`), or is the first in the
// list: the primary target, else the newest. Pages get it with useOutletContext.
function JobLayout() {
  const { token } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const loaded = useLoad(useCallback(() => listJobs(token), [token]))
  const [jobs, setJobs] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  useEffect(() => { if (loaded.data) setJobs(loaded.data) }, [loaded.data])

  const wanted = params.get('jobId')
  const job = wanted ? jobs?.find((item) => item.id === wanted) : jobs?.[0]
  const crumbs = [{ label: 'Jobs', to: '/job-intelligence' }]

  const updateJob = useCallback((id, changes) => {
    setJobs((all) => all.map((item) => (item.id === id ? { ...item, ...changes } : item)))
  }, [])

  async function changePrimary(primary) {
    setSaving(true)
    try {
      await setPrimaryJob(token, job.id, primary)
      setJobs((all) => all.map((item) => ({ ...item, is_primary: primary && item.id === job.id })))
      toast({ title: primary ? `${roleOf(job)} is now your primary target.` : 'You have no primary target now.' })
    } catch (err) {
      toast({ tone: 'error', title: "Couldn't change the primary target.", detail: err.message })
    } finally {
      setSaving(false)
    }
  }

  async function remove() {
    await deleteJob(token, job.id)
    toast({ title: 'Job deleted.' })
    navigate('/job-intelligence', { replace: true })
  }

  if (!job) {
    return (
      <div className="page">
        <PageHeader title="Job" crumbs={crumbs} />
        {loaded.error ? <LoadError what="your jobs" reason={loaded.error} onRetry={loaded.reload} />
          : !jobs ? <Loading what="this job" />
            : wanted && jobs.length > 0 ? (
              <EmptyState title="Job not found" message="It may have been deleted." ctaLabel="See your jobs" ctaTo="/job-intelligence" />
            ) : (
              <EmptyState
                title="No jobs saved yet"
                message="Add a job description to see your match, tailor your resume and practise its interview."
                ctaLabel="Add a job"
                ctaTo="/job-intelligence?add=1"
              />
            )}
      </div>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title={roleOf(job)}
        crumbs={crumbs}
        description={[job.company, SENIORITY[job.seniority_level]].filter(Boolean).join(' · ')}
        primary={<Button as={Link} to={`/career-planner?jobId=${job.id}`}>Plan for this job</Button>}
        secondary={[
          {
            label: job.is_primary ? 'Stop targeting' : 'Make primary target',
            onClick: () => changePrimary(!job.is_primary),
            disabled: saving,
          },
          { label: 'Delete job', onClick: () => setDeleting(true) },
        ]}
      />

      <div className="job-bar">
        {job.is_primary && <Chip tone="success">Primary target</Chip>}
        {job.overall_match_percentage != null && (
          <Chip tone={matchTone(job.overall_match_percentage)}>{Math.round(job.overall_match_percentage)}% match</Chip>
        )}
        {jobs.length > 1 && (
          <Field label="Switch job" className="job-bar__switch">
            <select value={job.id} onChange={(event) => navigate(`${pathname}?jobId=${event.target.value}`)}>
              {jobs.map((item) => <option key={item.id} value={item.id}>{jobName(item)}</option>)}
            </select>
          </Field>
        )}
      </div>

      <TabRow
        label="Pages about this job"
        current={pathname}
        tabs={JOB_TABS.map((tab) => ({ value: tab.to, label: tab.label, to: `${tab.to}?jobId=${job.id}` }))}
      />

      <ErrorBoundary key={pathname} inFrame>
        <Suspense fallback={<Loading />}>
          {/* Another job starts clean: nothing of this one stays on screen. */}
          <Fragment key={job.id}><Outlet context={{ job, updateJob }} /></Fragment>
        </Suspense>
      </ErrorBoundary>

      {deleting && (
        <ConfirmDialog
          title={`Delete ${jobName(job)}?`}
          confirmLabel="Delete job"
          busyLabel="Deleting…"
          onConfirm={remove}
          onClose={() => setDeleting(false)}
        >
          {deleteText}
        </ConfirmDialog>
      )}
    </div>
  )
}

export default JobLayout

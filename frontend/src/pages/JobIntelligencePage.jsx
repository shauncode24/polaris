// frontend/src/pages/JobIntelligencePage.jsx
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  analyzeJobIntelligenceText,
  analyzeJobIntelligencePdf,
  listJobIntelligenceProfiles,
  getJobIntelligenceProfile,
  setPrimaryJob,
  deleteJob,
  compareJobs,
} from '../api/jobIntelligence'
import JobIntelligenceForm from '../components/job-intelligence/JobIntelligenceForm'
import JobIntelligenceResults from '../components/job-intelligence/JobIntelligenceResults'
import JobLibrary from '../components/job-intelligence/JobLibrary'
import JobComparison from '../components/job-intelligence/JobComparison'
import ErrorMessage from '../components/common/ErrorMessage'
import Loading from '../components/common/Loading'
import Working from '../components/common/Working'
import PageHeader from '../components/common/PageHeader'
import JobTabs from '../components/layout/JobTabs'
import Button from '../components/common/Button'
import './JobIntelligencePage.css'

function JobIntelligencePage() {
  const { token } = useAuth()

  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')
  const [jobsBusy, setJobsBusy] = useState(false)
  const [libraryError, setLibraryError] = useState('')
  const [comparison, setComparison] = useState(null)

  const [loading, setLoading] = useState(false)
  const [resultsLoading, setResultsLoading] = useState(false)
  const [error, setError] = useState('')
  const [results, setResults] = useState(null)

  const loadJobs = useCallback(async () => {
    setJobsLoading(true)
    setJobsError('')
    try {
      setJobs(await listJobIntelligenceProfiles(token))
    } catch (err) {
      setJobsError(err.message)
    } finally {
      setJobsLoading(false)
    }
  }, [token])

  useEffect(() => { loadJobs() }, [loadJobs])

  // One library action at a time; the list is re-read after a change.
  async function runLibraryAction(action, failure) {
    setJobsBusy(true)
    setLibraryError('')
    try {
      await action()
    } catch (err) {
      setLibraryError(`${failure} ${err.message}`)
    } finally {
      setJobsBusy(false)
    }
  }

  function handleSetPrimary(id, primary) {
    runLibraryAction(async () => {
      await setPrimaryJob(token, id, primary)
      setJobs(await listJobIntelligenceProfiles(token))
    }, "Couldn't change the primary target.")
  }

  function handleDelete(id) {
    runLibraryAction(async () => {
      await deleteJob(token, id)
      setJobs(await listJobIntelligenceProfiles(token))
    }, "Couldn't delete this job.")
  }

  function handleCompare(ids) {
    runLibraryAction(async () => {
      setComparison(await compareJobs(token, ids))
    }, "Couldn't compare these jobs.")
  }

  async function openJob(jobIntelligenceId) {
    setResultsLoading(true)
    setError('')
    setLibraryError('')
    try {
      const data = await getJobIntelligenceProfile(token, jobIntelligenceId)
      setResults(data)
    } catch (err) {
      setLibraryError(`Couldn't load this job. ${err.message}`)
    } finally {
      setResultsLoading(false)
    }
  }

  async function handleSubmit({ mode, text, file, company, role }) {
    setLoading(true)
    setError('')
    setResults(null)

    try {
      const data =
        mode === 'text'
          ? await analyzeJobIntelligenceText(token, { rawText: text, company, role })
          : await analyzeJobIntelligencePdf(token, file, { company, role })
      setResults(data)

      try {
        setJobs(await listJobIntelligenceProfiles(token))
      } catch {
        // Non-fatal — the result is already shown even if the list refresh fails.
      }
    } catch (err) {
      setError(err.message || 'Something went wrong extracting this role.')
    } finally {
      setLoading(false)
    }
  }

  function showLibrary() {
    setResults(null)
    setComparison(null)
    setError('')
    setLibraryError('')
  }

  const showingDetail = results || comparison || resultsLoading

  return (
    <div className="page">
      <PageHeader
        title="Jobs"
        description="Add the jobs you're interested in, compare how well you match them, and pick the one to prepare for."
        primary={showingDetail && <Button variant="outline" onClick={showLibrary}>Back to your jobs</Button>}
      />
      <JobTabs />

      {!showingDetail && (
        <>
          <div className="ji-page-columns">
            <JobLibrary
              items={jobs}
              loading={jobsLoading}
              loadError={jobsError}
              onRetry={loadJobs}
              error={libraryError}
              busy={jobsBusy}
              onOpen={openJob}
              onSetPrimary={handleSetPrimary}
              onDelete={handleDelete}
              onCompare={handleCompare}
            />

            {/* The form stays, so that what was typed survives a failure. */}
            <div className="ji-page-add">
              {loading && <Working title="Understanding this role" />}
              <ErrorMessage>{error}</ErrorMessage>
              <JobIntelligenceForm onSubmit={handleSubmit} loading={loading} />
            </div>
          </div>
        </>
      )}

      {showingDetail && (
        <>
          {resultsLoading ? (
            <Loading what="this role" />
          ) : comparison ? (
            <JobComparison data={comparison} />
          ) : (
            <JobIntelligenceResults data={results} />
          )}
          <ErrorMessage>{error}</ErrorMessage>
        </>
      )}
    </div>
  )
}

export default JobIntelligencePage
import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { listParsedJobs, getSkillGapForJob } from '../api/skillGap'
import SkillGapJobSelector from '../components/jobs/SkillGapJobSelector'
import SkillGapResults from '../components/jobs/SkillGapResults'
import PageHeader from '../components/common/PageHeader'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Working from '../components/common/Working'
import JobTabs from '../components/layout/JobTabs'
import './JobAnalyzerPage.css'

function JobAnalyzerPage() {
  const { token } = useAuth()

  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')
  const [searchParams, setSearchParams] = useSearchParams()
  const requested = searchParams.get('jobId')
  // The list puts the primary target first.
  const selectedId = jobs.find((job) => job.id === requested)?.id ?? jobs[0]?.id ?? null
  // So that a late reply about another job is dropped.
  const selectedRef = useRef(null)
  selectedRef.current = selectedId
  const [attempt, setAttempt] = useState(0)

  const [results, setResults] = useState(null)
  const [resultsLoading, setResultsLoading] = useState(false)
  const [error, setError] = useState('')

  const loadJobs = useCallback(async () => {
    setJobsLoading(true)
    setJobsError('')
    try {
      setJobs(await listParsedJobs(token))
    } catch (err) {
      setJobsError(err.message)
    } finally {
      setJobsLoading(false)
    }
  }, [token])

  useEffect(() => { loadJobs() }, [loadJobs])

  useEffect(() => {
    if (!selectedId) return
    let cancelled = false

    async function loadResults() {
      setResultsLoading(true)
      setResults(null)
      setError('')
      try {
        const data = await getSkillGapForJob(token, selectedId)
        if (cancelled) return
        setResults(data)
        // The score in the job picker now matches what is on the page.
        setJobs((list) => list.map((job) => (
          job.id === selectedId ? { ...job, overall_match_percentage: data.overall_match.percentage } : job
        )))
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Something went wrong analyzing this match.')
          setResults(null)
        }
      } finally {
        if (!cancelled) setResultsLoading(false)
      }
    }

    loadResults()
    return () => { cancelled = true }
  }, [selectedId, token, attempt])

  async function handleRegenerate() {
    const target = selectedId
    if (!target) return
    setResultsLoading(true)
    setError('')
    try {
      const data = await getSkillGapForJob(token, target, { regenerate: true })
      if (selectedRef.current === target) setResults(data)
    } catch (err) {
      if (selectedRef.current === target) setError(err.message)
    } finally {
      if (selectedRef.current === target) setResultsLoading(false)
    }
  }

  function handleSelect(id) {
    if (id === selectedId) return
    setSearchParams({ jobId: id }, { replace: true })
    setResults(null)
  }

  return (
    <div className="page">
      <PageHeader
        title="My match"
        crumbs={[{ label: 'Jobs', to: '/job-intelligence' }]}
        description="How well does your profile match this job, and where are the gaps?"
      />
      <JobTabs />

      {jobsError ? (
        <LoadError what="your saved jobs" reason={jobsError} onRetry={loadJobs} />
      ) : (
        <SkillGapJobSelector jobs={jobs} selectedId={selectedId} onSelect={handleSelect} loading={jobsLoading} />
      )}

      {!jobsLoading && jobs.length > 0 && !selectedId && (
        <p className="job-analyzer-loading-results">Select a role above to see your match.</p>
      )}

      {selectedId && resultsLoading && <Working title="Comparing your profile with this role" />}

      {results && <ErrorMessage onRetry={handleRegenerate}>{error}</ErrorMessage>}
      {selectedId && !results && !resultsLoading && error && (
        <LoadError what="your match" reason={error} onRetry={() => setAttempt((n) => n + 1)} />
      )}

      {selectedId && results && (
        <SkillGapResults data={results} onRegenerate={handleRegenerate} busy={resultsLoading} />
      )}
    </div>
  )
}

export default JobAnalyzerPage
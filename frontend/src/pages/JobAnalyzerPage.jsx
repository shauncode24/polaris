import { useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import { listParsedJobs, getSkillGapForJob } from '../api/skillGap'
import SkillGapJobSelector from '../components/jobs/SkillGapJobSelector'
import SkillGapResults from '../components/jobs/SkillGapResults'
import PageHeader from '../components/common/PageHeader'
import JobTabs from '../components/layout/JobTabs'
import './JobAnalyzerPage.css'

function JobAnalyzerPage() {
  const { token } = useAuth()

  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [selectedId, setSelectedId] = useState(null)

  const [results, setResults] = useState(null)
  const [resultsLoading, setResultsLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false

    async function loadJobs() {
      setJobsLoading(true)
      try {
        const items = await listParsedJobs(token)
        if (cancelled) return
        setJobs(items)
        if (items.length > 0) {
          setSelectedId(items[0].id)
        }
      } catch (err) {
        if (!cancelled) setError(err.message || 'Could not load your parsed roles.')
      } finally {
        if (!cancelled) setJobsLoading(false)
      }
    }

    loadJobs()
    return () => { cancelled = true }
  }, [token])

  useEffect(() => {
    if (!selectedId) return
    let cancelled = false

    async function loadResults() {
      setResultsLoading(true)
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
  }, [selectedId, token])

  async function handleRegenerate() {
    if (!selectedId) return
    setResultsLoading(true)
    setError('')
    try {
      const data = await getSkillGapForJob(token, selectedId, { regenerate: true })
      setResults(data)
    } catch (err) {
      setError(err.message || 'Something went wrong re-analyzing this match.')
    } finally {
      setResultsLoading(false)
    }
  }

  function handleSelect(id) {
    setSelectedId(id)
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

      <SkillGapJobSelector jobs={jobs} selectedId={selectedId} onSelect={handleSelect} loading={jobsLoading} />

      {error && <p className="job-analyzer-error">{error}</p>}

      {!jobsLoading && jobs.length > 0 && !selectedId && (
        <p className="job-analyzer-loading-results">Select a role above to see your match.</p>
      )}

      {selectedId && resultsLoading && (
        <div className="sg-loading-card">
          <span className="sg-loading-spinner" />
          <p>Comparing your Engineering Identity against this role…</p>
        </div>
      )}

      {selectedId && !resultsLoading && results && (
        <SkillGapResults data={results} onRegenerate={handleRegenerate} />
      )}
    </div>
  )
}

export default JobAnalyzerPage
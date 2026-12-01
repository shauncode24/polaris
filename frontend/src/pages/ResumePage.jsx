import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { getResumeWorkspace, uploadResume, runResumeReview, runResumeAnalysis, getResumeCoherence, getResumeEvolution } from '../api/resume'
import ResumeHeader from '../components/resume/ResumeHeader'
import ResumePdfViewer from '../components/resume/ResumePdfViewer'
import ExecutiveSummary from '../components/resume/ExecutiveSummary'
import PriorityFixes from '../components/resume/PriorityFixes'

import ResumeAnalysisPanel from '../components/resume/ResumeAnalysisPanel'
import ResumeReviewPanel from '../components/resume/ResumeReviewPanel'
import SkillsCoveragePanel from '../components/resume/SkillsCoveragePanel'
import ResumeVsJobsPanel from '../components/resume/ResumeVsJobsPanel'
import ResumeEvolution from '../components/resume/ResumeEvolution'
import ResumeCoherence from '../components/resume/ResumeCoherence'
import PageHeader from '../components/common/PageHeader'
import EmptyState from '../components/common/EmptyState'
import ErrorMessage from '../components/common/ErrorMessage'
import Loading from '../components/common/Loading'
import LoadError from '../components/common/LoadError'
import Working from '../components/common/Working'
import './ResumePage.css'

export default function ResumePage() {
  const { token } = useAuth()
  const uploadInputRef = useRef(null)

  const [workspace, setWorkspace] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploadLoading, setUploadLoading] = useState(false)
  // Where a review or analysis was started ('top' or its own panel), while it
  // runs, so that progress and errors show beside it.
  const [reviewing, setReviewing] = useState(null)
  const [analyzing, setAnalyzing] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [actionError, setActionError] = useState(null) // { place, message, retry, retryLabel? }
  const [showPreview, setShowPreview] = useState(false)

  // Evolution
  const [evolution, setEvolution] = useState(null)

  // Coherence
  const [coherence, setCoherence] = useState(null)
  const [coherenceLoading, setCoherenceLoading] = useState(false)
  const [coherenceError, setCoherenceError] = useState(null)

  async function loadWorkspace() {
    try {
      const data = await getResumeWorkspace(token)
      setWorkspace(data)
      setLoadError('')
    } catch (e) {
      setLoadError(e.message)
    } finally {
      setLoading(false)
    }
  }

  async function loadEvolution() {
    try {
      const data = await getResumeEvolution(token)
      setEvolution(data)
    } catch {
      // Evolution is non-critical — silently ignore
    }
  }

  function retryLoad() {
    setLoading(true)
    setLoadError('')
    loadWorkspace()
    loadEvolution()
  }

  useEffect(() => {
    loadWorkspace()
    loadEvolution()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token])

  async function handleUpload(file) {
    if (!file) return
    uploadInputRef.current.value = '' // so the same file can be chosen again
    setUploadLoading(true)
    setActionError(null)
    try {
      await uploadResume(file, token)
      await loadWorkspace()
      await loadEvolution()
    } catch (e) {
      setActionError({
        place: 'top',
        message: e.message,
        retry: () => uploadInputRef.current?.click(),
        retryLabel: 'Choose a file',
      })
    } finally {
      setUploadLoading(false)
    }
  }

  async function handleRunReview(place) {
    setReviewing(place)
    setActionError(null)
    try {
      await runResumeReview(token)
      await loadWorkspace()
    } catch (e) {
      setActionError({ place, message: e.message, retry: () => handleRunReview(place) })
    } finally {
      setReviewing(null)
    }
  }

  async function handleRunAnalysis(place, jobId = null) {
    setAnalyzing(place)
    setActionError(null)
    try {
      await runResumeAnalysis(token, jobId)
      await loadWorkspace()
    } catch (e) {
      setActionError({ place, message: e.message, retry: () => handleRunAnalysis(place, jobId) })
    } finally {
      setAnalyzing(null)
    }
  }

  async function handleFetchCoherence(targetRole, regenerate = false) {
    setCoherenceLoading(true)
    setCoherenceError(null)
    try {
      const data = await getResumeCoherence(token, targetRole, regenerate)
      setCoherence(data)
    } catch (e) {
      setCoherenceError(e.message)
    } finally {
      setCoherenceLoading(false)
    }
  }

  const hasResume = workspace?.has_resume
  const analysis = workspace?.latest_analysis
  const review = workspace?.latest_review
  const evidenceModule = analysis?.modules?.evidence

  function actionStatus(place) {
    return (
      <>
        {place === 'top' && uploadLoading && <Working title="Processing your resume" />}
        {reviewing === place && <Working title="Reviewing your resume" />}
        {analyzing === place && <Working title="Analysing your resume" />}
        {actionError?.place === place && (
          <ErrorMessage onRetry={actionError.retry} retryLabel={actionError.retryLabel}>
            {actionError.message}
          </ErrorMessage>
        )}
      </>
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Resume"
        crumbs={[{ label: 'Profile' }]}
        description="How are you presenting yourself to recruiters?"
      />

      {loading && <Loading what="your resume" />}

      {!loading && !workspace && <LoadError what="your resume" reason={loadError} onRetry={retryLoad} />}

      {!loading && workspace && (
        <ErrorMessage onRetry={loadWorkspace}>{loadError && `Couldn't refresh your resume. ${loadError}`}</ErrorMessage>
      )}

      {/* Empty state — no resume */}
      {!loading && workspace && !hasResume && (
        <>
          <input
            ref={uploadInputRef}
            type="file"
            accept=".pdf,.docx"
            hidden
            onChange={(e) => handleUpload(e.target.files?.[0])}
          />
          <EmptyState
            title="No resume uploaded yet"
            message="Upload your resume to unlock ATS checks, version history, skill analysis, and job matching."
            ctaLabel={uploadLoading ? 'Uploading…' : 'Upload resume'}
            onCta={() => uploadInputRef.current?.click()}
            disabled={uploadLoading}
          />
          {actionStatus('top')}
        </>
      )}

      {/* Main workspace */}
      {!loading && hasResume && (
        <div className="resume-flow">
          <ResumeHeader
            workspace={workspace}
            onUpload={handleUpload}
            uploadLoading={uploadLoading}
            onReview={() => handleRunReview('top')}
            reviewLoading={reviewing !== null}
            onAnalyze={() => handleRunAnalysis('top')}
            analyzeLoading={analyzing !== null}
            uploadInputRef={uploadInputRef}
            showPreview={showPreview}
            onTogglePreview={() => setShowPreview(!showPreview)}
          />

          {actionStatus('top')}

          {showPreview && (
            <ResumePdfViewer hasPdf={workspace.current_resume?.has_pdf} />
          )}

          {/* Tier 1 — the 15-second answer */}
          <ExecutiveSummary analysis={analysis} review={review} />

          <div id="priority-fixes">
            <PriorityFixes suggestions={analysis?.suggestions || []} />
          </div>

          {/* Tier 2 — improve & strengthen */}
          {actionStatus('review')}
          <ResumeReviewPanel
            review={review}
            onRunReview={() => handleRunReview('review')}
            reviewLoading={reviewing !== null}
          />

          <SkillsCoveragePanel
            profile_consistency={workspace.profile_consistency}
            evidence={evidenceModule}
            coverage_gaps={workspace.coverage_gaps}
          />

          <ResumeVsJobsPanel resume_vs_jobs={workspace.resume_vs_jobs} />

          <div className="resume-tailor">
            <div>
              <h2>Tailor your resume to a job</h2>
              <p>Build a resume for one of your saved jobs from your own evidence, then download it.</p>
            </div>
            <Link to="/tailored-resume" className="resume-hero__btn resume-hero__btn--primary">
              Open Tailored Resume
            </Link>
          </div>

          {/* Tier 3 — advanced / on-demand intelligence */}
          <div className="resume-advanced">
            {actionStatus('analysis')}
            <ResumeAnalysisPanel
              analysis={analysis}
              onRunAnalysis={() => handleRunAnalysis('analysis')}
              analysisLoading={analyzing !== null}
            />

            <ResumeCoherence
              onFetch={handleFetchCoherence}
              data={coherence}
              loading={coherenceLoading}
              error={coherenceError}
            />

            <ResumeEvolution evolution={evolution} />
          </div>
        </div>
      )}
    </div>
  )
}
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getResumeEvolution, getResumeWorkspace, runResumeAnalysis, runResumeReview, uploadResume } from '../api/resume'
import Button from '../components/common/Button'
import EmptyState from '../components/common/EmptyState'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import Tabs from '../components/common/Tabs'
import Working from '../components/common/Working'
import ChecksTab from '../components/resume/ChecksTab'
import OverviewTab from '../components/resume/OverviewTab'
import PdfPreview from '../components/resume/PdfPreview'
import ReviewTab from '../components/resume/ReviewTab'
import SkillsTab from '../components/resume/SkillsTab'
import StoryTab from '../components/resume/StoryTab'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useTab } from '../hooks/useTab'
import { formatDate } from '../utils/formatDate'

const TABS = [['overview', 'Overview'], ['checks', 'ATS checks'], ['review', 'AI review'], ['skills', 'Skills'], ['story', 'Story']]

function ResumePage() {
  const { token } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const tab = useTab(TABS)
  const fileRef = useRef(null)
  const [data, setData] = useState(null) // the workspace, once loaded
  const [evolution, setEvolution] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [running, setRunning] = useState({}) // which of upload, checks and review
  const [errors, setErrors] = useState({}) // by the same names
  const [preview, setPreview] = useState(false)

  const load = useCallback(async () => {
    setLoadError('')
    try {
      const [workspace, changes] = await Promise.all([
        getResumeWorkspace(token),
        getResumeEvolution(token).catch(() => null), // only an extra
      ])
      setData(workspace)
      setEvolution(changes)
    } catch (err) {
      setLoadError(err.message)
    }
  }, [token])
  useEffect(() => { load() }, [load])

  async function run(name, work) {
    setRunning((now) => ({ ...now, [name]: true }))
    setErrors((now) => ({ ...now, [name]: '' }))
    try {
      await work()
      await load()
    } catch (err) {
      setErrors((now) => ({ ...now, [name]: err.message }))
    } finally {
      setRunning((now) => ({ ...now, [name]: false }))
    }
  }

  function upload(event) {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same file can be chosen again
    if (!file) return
    run('upload', async () => {
      await uploadResume(file, token)
      setPreview(false)
      toast({ title: 'Resume saved.', detail: 'Your profile uses it from now on.' })
    })
  }
  const choose = () => fileRef.current.click()
  const check = (jobId = null) => { navigate('?tab=checks'); run('checks', () => runResumeAnalysis(token, jobId)) }
  const review = () => { navigate('?tab=review'); run('review', () => runResumeReview(token)) }

  const resume = data?.current_resume
  const actions = resume ? [
    !data.latest_analysis && { label: 'Run ATS checks', onClick: () => check(), disabled: running.checks },
    !data.latest_review && { label: 'Run AI review', onClick: review, disabled: running.review },
    { label: 'Upload new version', onClick: choose, disabled: running.upload },
  ].filter(Boolean) : []
  const [next, ...rest] = actions

  return (
    <div className="page">
      <PageHeader
        title="Resume"
        crumbs={[{ label: 'Profile' }]}
        description={resume ? `${resume.filename} · Uploaded ${formatDate(resume.created_at)}` : 'How you present yourself to recruiters.'}
        primary={next && <Button onClick={next.onClick} disabled={next.disabled}>{next.label}</Button>}
        secondary={resume?.has_pdf ? [...rest, { label: preview ? 'Hide preview' : 'Preview', onClick: () => setPreview(!preview) }] : rest}
      />
      <input ref={fileRef} type="file" accept=".pdf,.docx" hidden onChange={upload} aria-label="Resume file" />

      {running.upload && <Working title="Processing your resume" />}
      <ErrorMessage onRetry={choose} retryLabel="Choose a file">{errors.upload}</ErrorMessage>
      {data && <ErrorMessage onRetry={load}>{loadError && `Couldn't refresh your resume. ${loadError}`}</ErrorMessage>}

      {!data ? (
        loadError ? <LoadError what="your resume" reason={loadError} onRetry={load} /> : <Loading what="your resume" />
      ) : !resume ? !running.upload && (
        <EmptyState
          title="No resume uploaded yet"
          message="Upload your resume to unlock checks, reviews and job matching."
          ctaLabel="Upload resume"
          onCta={choose}
        />
      ) : (
        <>
          {preview && <PdfPreview key={resume.id} filename={resume.filename} />}
          <ul className="sec-figures">
            <li><strong>{data.latest_analysis ? `${data.latest_analysis.overall_score} of 100` : 'Not checked'}</strong><span>ATS score</span></li>
            <li><strong>{data.latest_review?.stats ? `${data.latest_review.stats.flagged_bullets} of ${data.latest_review.stats.total_bullets}` : 'Not reviewed'}</strong><span>lines that could be better</span></li>
            <li><strong>{data.profile_consistency.resume_skill_count} of {data.profile_consistency.profile_skill_count}</strong><span>profile skills on it</span></li>
            <li><strong>{data.versions.length}</strong><span>{data.versions.length === 1 ? 'version' : 'versions'}</span></li>
          </ul>
          <Tabs label="Resume sections" tabs={TABS} />
          {tab === 'overview' && <OverviewTab workspace={data} evolution={evolution} />}
          {tab === 'checks' && <ChecksTab analysis={data.latest_analysis} running={running.checks} error={errors.checks} onRun={check} />}
          {tab === 'review' && <ReviewTab review={data.latest_review} running={running.review} error={errors.review} onRun={review} />}
          {tab === 'skills' && <SkillsTab workspace={data} onRunChecks={() => check()} />}
          {tab === 'story' && <StoryTab key={resume.id} />}
        </>
      )}
    </div>
  )
}

export default ResumePage

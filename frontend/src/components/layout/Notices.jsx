import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { onWorkChange, runningWork } from '../../api/runningWork'
import { useToast } from '../../contexts/ToastContext'
import './Notices.css'

// What each kind of work is called while it runs, and once it is done.
const WORK = {
  career_plan: ['Your plan', 'is ready'],
  claim_audit: ['The claims check', 'is done'],
  github_review: ['The GitHub review', 'is ready'],
  github_sync: ['The GitHub sync', 'is done'],
  identity_refresh: ['Your engineering identity', 'is up to date'],
  interview_answer: ['The coach’s answer', 'is ready'],
  interview_correction: ['The revised answer', 'is ready'],
  interview_kit: ['The interview kit', 'is ready'],
  interview_kit_evidence: ['The interview kit', 'is up to date'],
  job_analysis: ['Reading the job', 'is done'],
  leetcode_review: ['The LeetCode review', 'is ready'],
  linkedin_import: ['The LinkedIn import', 'is done'],
  portfolio_narrative: ['Your projects summary', 'is ready'],
  practice_review: ['Feedback on your answer', 'is ready'],
  project_intelligence: ['The project explanation', 'is ready'],
  project_questions: ['The project questions', 'are ready'],
  resume_coherence: ['The resume story check', 'is ready'],
  resume_review: ['The resume review', 'is ready'],
  resume_upload: ['Reading your resume', 'is done'],
  skill_gap: ['The job match', 'is ready'],
  tailored_resume: ['The tailored resume', 'is ready'],
  weekly_brief: ['Your weekly brief', 'is ready'],
}
// Their pages say so themselves, even after the reader has left.
const SAID_BY_PAGE = ['career_plan', 'github_sync', 'job_analysis', 'resume_upload']
const [OTHER, DONE] = ['Your request', 'is done']
const pageOf = (path) => path.split('?')[0]

function useOnline() {
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => {
      window.removeEventListener('online', update)
      window.removeEventListener('offline', update)
    }
  }, [])
  return online
}

// Above every page: no connection, and work still running for another page.
// The page that started the work shows it itself.
function Notices() {
  const online = useOnline()
  const toast = useToast()
  const { pathname } = useLocation()
  const [works, setWorks] = useState(runningWork)
  const here = useRef(pathname)
  useEffect(() => { here.current = pathname }, [pathname])

  useEffect(() => onWorkChange((ended) => {
    setWorks(runningWork())
    if (!ended || pageOf(ended.path) === here.current) return
    if (ended.ok && SAID_BY_PAGE.includes(ended.kind)) return
    const [name, done] = WORK[ended.kind] ?? [OTHER, DONE]
    toast({
      title: ended.ok ? `${name} ${done}.` : `${name}: something went wrong.`,
      tone: ended.ok ? 'success' : 'error',
      action: { label: 'Open', to: ended.path },
    })
  }), [toast])

  const elsewhere = works.filter((work) => pageOf(work.path) !== pathname)
  return (
    <div className="notices" role="status">
      {!online && <p className="notice notice--warning">You&apos;re offline. What is on screen stays, but nothing can be saved until you reconnect.</p>}
      {elsewhere.map((work) => (
        <p key={work.id} className="notice">
          <span className="notice__dot" aria-hidden="true" />
          Still working: {(WORK[work.kind] ?? [OTHER])[0].replace(/^(The|Your|Reading|Feedback)/, (word) => word.toLowerCase())}.
          <Link to={work.path}>Go back to it</Link>
        </p>
      ))}
    </div>
  )
}

export default Notices

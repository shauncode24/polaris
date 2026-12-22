import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getEngineeringIdentity } from '../api/identity'
import {
  askInterviewQuestion,
  correctInterviewResponse,
  deleteInterviewSession,
  getInterviewSessionThread,
  listInterviewSessions,
} from '../api/interview'
import { listJobs } from '../api/jobIntelligence'
import Button from '../components/common/Button'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import { GENERAL } from '../components/interview/coachText'
import CompanyNotes from '../components/interview/CompanyNotes'
import Conversation from '../components/interview/Conversation'
import Sessions from '../components/interview/Sessions'
import TargetBar from '../components/interview/TargetBar'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useLoad } from '../hooks/useLoad'
import './InterviewPrepPage.css'

const reasonOf = (err) => (err.trace_id ? `${err.message} (Reference ${err.trace_id.slice(0, 8)})` : err.message)

function InterviewPrepPage() {
  const { token } = useAuth()
  const toast = useToast()
  const [params] = useSearchParams()
  const linkedJob = params.get('jobId')

  const jobs = useLoad(useCallback(() => listJobs(token), [token]))
  // Only two short notes on the target bar: not worth an error.
  const identity = useLoad(useCallback(() => getEngineeringIdentity(token).catch(() => null), [token]))

  const [chosen, setChosen] = useState(null) // the target, once picked by hand or by opening a session
  const [turns, setTurns] = useState([]) // {id, question, correction?, parentId?, running?, answer?, error?}
  const [sessionId, setSessionId] = useState(null)
  const [opening, setOpening] = useState(null) // the past session being loaded
  const [openError, setOpenError] = useState(null) // {id, message}
  const [sessions, setSessions] = useState(null)
  const [sessionsError, setSessionsError] = useState('')
  const conversation = useRef(0) // goes up when another one is shown, so late answers are dropped
  const lastTurn = useRef(0)

  // The job in the link, else the first: the primary target, if there is one.
  const first = jobs.data?.find((job) => job.id === linkedJob) ?? jobs.data?.[0]
  const target = chosen ?? (first ? { role: first.role || '', company: first.company || '', jobId: first.id } : GENERAL)
  const busy = turns.some((turn) => turn.running)

  const loadSessions = useCallback(async () => {
    setSessionsError('')
    try {
      setSessions((await listInterviewSessions(token)).filter((session) => session.session_id))
    } catch (err) {
      setSessionsError(err.message)
    }
  }, [token])
  useEffect(() => { loadSessions() }, [loadSessions])

  function show(newTurns, id) {
    conversation.current += 1
    setTurns(newTurns)
    setSessionId(id)
    setOpening(null)
    setOpenError(null)
  }

  async function run(turn) {
    const shown = conversation.current
    const update = (fields) => {
      if (conversation.current === shown) setTurns((all) => all.map((item) => (item.id === turn.id ? { ...item, running: false, ...fields } : item)))
    }
    try {
      const answer = turn.correction
        ? await correctInterviewResponse(token, { parentResponseId: turn.parentId, correction: turn.correction })
        : await askInterviewQuestion(token, { question: turn.question, target, sessionId })
      if (conversation.current === shown) setSessionId(answer.session_id)
      update({ answer })
      loadSessions()
    } catch (err) {
      update({ error: reasonOf(err) })
    }
  }

  function add(turn) {
    lastTurn.current += 1
    const next = { ...turn, id: `new-${lastTurn.current}`, running: true }
    setTurns((all) => [...all, next])
    run(next)
  }

  function retry(turn) {
    setTurns((all) => all.map((item) => (item.id === turn.id ? { ...item, running: true, error: '' } : item)))
    run(turn)
  }

  async function open(id) {
    if (id === sessionId || id === opening) return
    const shown = (conversation.current += 1)
    setOpening(id)
    setOpenError(null)
    try {
      const thread = await getInterviewSessionThread(token, id)
      if (conversation.current !== shown) return
      show(thread.map((answer) => ({ id: answer.response_id, question: answer.question, answer })), id)
      const { target_role: role, target_company: company, job_intelligence_id: jobId } = thread.at(-1)
      setChosen({ role: role || '', company: company || '', jobId: jobId || null })
    } catch (err) {
      if (conversation.current !== shown) return
      setOpening(null)
      setOpenError({ id, message: err.message })
    }
  }

  async function remove(id) {
    await deleteInterviewSession(token, id)
    setSessions((all) => all.filter((session) => session.session_id !== id))
    if (id === sessionId) show([], null)
    toast({ title: 'Session deleted.' })
  }

  return (
    <div className="page">
      <PageHeader
        title="Practice coach"
        crumbs={[{ label: 'Apply' }]}
        description="Practise an answer, then get coaching grounded in your own work."
        primary={turns.length > 0 && <Button onClick={() => show([], null)}>New session</Button>}
      />
      {!jobs.data && !jobs.error ? <Loading what="your saved jobs" /> : (
        <>
          {jobs.error && <LoadError compact what="your saved jobs" reason={jobs.error} onRetry={jobs.reload} />}
          <TargetBar target={target} jobs={jobs.data ?? []} facts={identity.data?.facts} onChange={setChosen} />
          <p className="sec-note">
            Want your own answers scored? <Link className="sec-link" to={target.jobId ? `/interview-kit?jobId=${target.jobId}` : '/job-intelligence'}>Open the interview kit</Link>
          </p>
          <div className="coach-columns">
            {opening ? <Loading what="that session" /> : openError ? (
              <LoadError what="that session" reason={openError.message} onRetry={() => open(openError.id)} />
            ) : (
              <Conversation
                turns={turns}
                busy={busy}
                onAsk={(question) => add({ question })}
                onCorrect={(answer, correction) => add({ question: answer.question, correction, parentId: answer.response_id })}
                onRetry={retry}
              />
            )}
            <div className="coach-side">
              <Sessions sessions={sessions} error={sessionsError} onRetry={loadSessions} activeId={sessionId} onOpen={open} onDelete={remove} />
              {target.company && <CompanyNotes key={target.company} company={target.company} />}
            </div>
          </div>
        </>
      )}
    </div>
  )
}

export default InterviewPrepPage

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { generateInterviewKit, getInterviewKit } from '../../api/interviewKit'
import { generateTailoredResume, getTailoredResume } from '../../api/tailoredResume'
import { useAuth } from '../../contexts/AuthContext'
import Button from '../common/Button'
import Card from '../common/Card'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import ErrorMessage from '../common/ErrorMessage'
import Loading from '../common/Loading'
import LoadError from '../common/LoadError'
import Working from '../common/Working'
import OnboardingFrame from './OnboardingFrame'

const DOCUMENTS = [
  {
    key: 'resume', title: 'Tailored resume', page: '/tailored-resume', what: 'your tailored resume',
    text: 'A resume rewritten for this role using only claims you can prove. You review every change before it is accepted.',
    action: 'Generate tailored resume', open: 'Open tailored resume',
    working: 'Choosing your evidence and writing suggestions',
    get: getTailoredResume, generate: generateTailoredResume, made: (view) => Boolean(view.resume),
  },
  {
    key: 'kit', title: 'Interview kit', page: '/interview-kit', what: 'your interview kit',
    text: 'Questions based on the job and on your own projects, with space to practise answers and get feedback.',
    action: 'Generate interview kit', open: 'Open interview kit',
    working: 'Choosing questions and matching them to your work',
    get: getInterviewKit, generate: generateInterviewKit, made: (view) => Boolean(view.kit),
  },
]

// One thing to make for the job, with its own progress and errors.
function DocumentCard({ doc, jobId }) {
  const { token } = useAuth()
  const [exists, setExists] = useState(null) // null until known
  const [loadError, setLoadError] = useState('')
  const [working, setWorking] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoadError('')
    try {
      setExists(doc.made(await doc.get(token, jobId)))
    } catch (err) {
      setLoadError(err.message)
    }
  }, [doc, token, jobId])

  useEffect(() => { load() }, [load])

  async function generate() {
    setWorking(true)
    setError('')
    try {
      await doc.generate(token, jobId)
      setExists(true)
    } catch (err) {
      setError(err.message)
    } finally {
      setWorking(false)
    }
  }

  return (
    <Card as="section" className="onb-card" aria-label={doc.title}>
      <div className="onb-card__head">
        <div className="onb-card__title">
          <h2>{doc.title}</h2>
          {exists && <Chip tone="success">Ready</Chip>}
        </div>
        <Chip tone="ai">AI-written</Chip>
      </div>
      <p className="onb-hint">{doc.text}</p>
      {working && <Working title={doc.working} />}
      <ErrorMessage onRetry={generate}>{error}</ErrorMessage>
      {loadError ? (
        <LoadError compact what={doc.what} reason={loadError} onRetry={load} />
      ) : exists === null ? (
        <Loading compact what={doc.what} />
      ) : (
        <div className="onb-actions">
          {exists
            ? <Button as={Link} to={`${doc.page}?jobId=${jobId}`}>{doc.open}</Button>
            : <Button type="button" onClick={generate} disabled={working}>{working ? 'Generating…' : doc.action}</Button>}
        </div>
      )}
    </Card>
  )
}

function FinishStep({ frame, setup, onBack, onAddJob, onHome }) {
  const { job } = setup
  const name = job && [job.role || 'Untitled role', job.company].filter(Boolean).join(' at ')

  return (
    <OnboardingFrame
      {...frame}
      onBack={onBack}
      title="You’re set up. What next?"
      lead={job
        ? `Your profile is ready and ${name} is saved${job.is_primary ? ' as your primary target' : ''}.`
        : 'Your profile is ready.'}
      actions={<Button type="button" onClick={onHome}>Go to Home</Button>}
    >
      {job ? (
        <>
          <div className="onb-documents">
            {DOCUMENTS.map((doc) => <DocumentCard key={doc.key} doc={doc} jobId={job.id} />)}
          </div>
          <div className="onb-note">You can skip this now. Both are available later from the job page.</div>
        </>
      ) : (
        <EmptyState
          title="No job added yet"
          message="Add a job to get a tailored resume and an interview kit for it."
          ctaLabel="Add a job"
          onCta={onAddJob}
        />
      )}
    </OnboardingFrame>
  )
}

export default FinishStep

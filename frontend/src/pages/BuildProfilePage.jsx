import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import Button from '../components/common/Button'
import StatusScreen from '../components/common/StatusScreen'
import FinishStep from '../components/onboarding/FinishStep'
import JobStep from '../components/onboarding/JobStep'
import ReviewStep from '../components/onboarding/ReviewStep'
import SourcesStep from '../components/onboarding/SourcesStep'
import WelcomeStep from '../components/onboarding/WelcomeStep'
import { useSetup } from '../hooks/useSetup'

const STEPS = ['welcome', 'sources', 'review', 'job', 'finish']

// Where someone without a step in the address takes up again.
function startingStep({ resume, github, leetcode, linkedin, evidence }) {
  if (!resume.has_resume) {
    return github.has_data || leetcode.has_data || linkedin.has_data ? 'sources' : 'welcome'
  }
  const reviewed = [...(evidence.experiences || []), ...(evidence.projects || []), ...(evidence.education || [])]
    .some((item) => item.is_hidden || item.review_state !== 'auto')
  return reviewed ? 'job' : 'review'
}

const to = (step) => ({ search: `?step=${step}` })

// Guided setup. The step is in the address; how far the user has got comes from
// the server.
function BuildProfilePage() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { setup, error, reload } = useSetup()
  const step = STEPS.includes(params.get('step')) ? params.get('step') : null

  if (!setup) {
    if (!error) return <StatusScreen busy title="Loading your setup…" />
    return (
      <StatusScreen role="alert" title="Couldn't load your setup" text={error}>
        <Button type="button" onClick={reload}>Try again</Button>
        <Button as={Link} to="/home" variant="outline">Go to Home</Button>
      </StatusScreen>
    )
  }

  const hasResume = setup.resume.has_resume
  if (!step) {
    // Nothing left to resume, as after signing in once set up.
    if (hasResume && setup.job) return <Navigate to="/home" replace />
    return <Navigate to={to(startingStep(setup))} replace />
  }
  // The later steps build on the resume.
  if (!hasResume && !['welcome', 'sources'].includes(step)) return <Navigate to={to('sources')} replace />

  const goTo = (next) => setParams({ step: next })
  const exit = () => navigate('/home')
  const frame = { current: step, onExit: exit, done: { sources: hasResume, review: hasResume, job: Boolean(setup.job) } }

  if (step === 'welcome') return <WelcomeStep frame={frame} onStart={() => goTo('sources')} />
  if (step === 'sources') {
    return (
      <SourcesStep
        frame={frame}
        setup={setup}
        setupError={error}
        reload={reload}
        onBack={() => goTo('welcome')}
        onContinue={() => goTo('review')}
      />
    )
  }
  if (step === 'review') return <ReviewStep frame={frame} onBack={() => goTo('sources')} onContinue={() => goTo('job')} />
  if (step === 'job') {
    return <JobStep frame={frame} setup={setup} reload={reload} onBack={() => goTo('review')} onContinue={() => goTo('finish')} />
  }
  return <FinishStep frame={frame} setup={setup} onBack={() => goTo('job')} onAddJob={() => goTo('job')} onHome={exit} />
}

export default BuildProfilePage

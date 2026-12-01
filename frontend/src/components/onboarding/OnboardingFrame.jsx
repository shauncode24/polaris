import { useEffect } from 'react'
import EmailConfirmationBanner from '../auth/EmailConfirmationBanner'
import ThemeToggle from '../auth/ThemeToggle'
import Button from '../common/Button'
import Logo from '../layout/Logo'
import './onboarding.css'

const STEPS = [
  { key: 'sources', label: 'Connect sources' },
  { key: 'review', label: 'Review profile' },
  { key: 'job', label: 'Add a job' },
  { key: 'finish', label: 'Finish' },
]

function StepMark({ mark, label, current, done }) {
  return (
    <li className={`onb__step ${current ? 'is-current' : ''} ${done ? 'is-done' : ''}`} aria-current={current ? 'step' : undefined}>
      <span className="onb__dot" aria-hidden="true">{done ? '✓' : mark}</span>
      <span className="onb__step-label">{label}</span>
      {done && <span className="visually-hidden">(done)</span>}
    </li>
  )
}

// The frame around every setup screen: the stepper, and a bar with Back, where
// the user is, and what to do next. `current` is 'welcome' or a step's key;
// `done` says which steps have what they need. `notice` is off where the screen
// itself explains the unconfirmed email.
function OnboardingFrame({
  current, done = {}, onExit, onBack, title, lead, status, actions, notice = true, children,
}) {
  const index = STEPS.findIndex((step) => step.key === current)
  const label = index < 0 ? 'Welcome' : STEPS[index].label

  useEffect(() => {
    document.title = `${label} · Polaris`
    window.scrollTo(0, 0)
    return () => { document.title = 'Polaris' }
  }, [label])

  return (
    <div className="onb">
      <header className="onb__header">
        <span className="onb__brand"><Logo />Polaris</span>
        <ol className="onb__steps" aria-label="Setup steps">
          {index < 0 && <StepMark mark="•" label="Welcome" current />}
          {STEPS.map((step, i) => (
            <StepMark
              key={step.key}
              mark={i + 1}
              label={step.label}
              current={i === index}
              done={i < index && Boolean(done[step.key])}
            />
          ))}
        </ol>
        <div className="onb__tools">
          <Button type="button" variant="ghost" size="sm" onClick={onExit}>Save and exit</Button>
          <ThemeToggle />
        </div>
      </header>

      <main className="onb__main">
        <div className="onb__content">
          <div>
            <h1 className="onb__title">{title}</h1>
            {lead && <p className="onb__lead">{lead}</p>}
          </div>
          {notice && <EmailConfirmationBanner />}
          {children}
        </div>
      </main>

      <footer className="onb__footer">
        {onBack ? <Button type="button" variant="ghost" onClick={onBack}>Back</Button> : <span />}
        <div className="onb__footer-end">
          <span className="onb__status">Step {index + 1} of {STEPS.length}{status ? ` · ${status}` : ''}</span>
          {actions}
        </div>
      </footer>
    </div>
  )
}

export default OnboardingFrame

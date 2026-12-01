import { Link } from 'react-router-dom'
import { useSetup } from '../../hooks/useSetup'
import Button from '../common/Button'
import Card from '../common/Card'
import Loading from '../common/Loading'
import LoadError from '../common/LoadError'
import { IconCheck } from '../icons/OnboardingIcons'
import './ProfileCompletionCard.css'

// `done` is null when it couldn't be checked.
function checklist({ resume, github, leetcode, job, tailored, kit }) {
  const source = (data) => (data.error ? null : data.has_data)
  const item = (label, done, step, yes, no) => ({
    label, done, step, sub: done === null ? "Couldn't check" : done ? yes : no,
  })
  return [
    item('Resume', resume.has_resume, 'sources', 'Uploaded', 'Not uploaded'),
    item('GitHub', source(github), 'sources', 'Connected', 'Optional'),
    item('LeetCode', source(leetcode), 'sources', 'Connected', 'Optional'),
    item('Job', Boolean(job), 'job', job?.role || 'Added', 'Not added'),
    item('Tailored resume', tailored, 'finish', 'Ready', 'Not made'),
    item('Interview kit', kit, 'finish', 'Ready', 'Not made'),
  ]
}

// "Finish setting up", shown on Home until everything is there.
function ProfileCompletionCard() {
  const { setup, error, reload } = useSetup({ documents: true })

  if (!setup) {
    return (
      <Card className="completion-card">
        {error
          ? <LoadError compact what="your setup progress" reason={error} onRetry={reload} />
          : <Loading compact what="your setup progress" />}
      </Card>
    )
  }

  const items = checklist(setup)
  const done = items.filter((item) => item.done).length
  if (done === items.length) return null
  const percent = Math.round((done / items.length) * 100)
  const next = items.find((item) => !item.done)

  return (
    <Card className="completion-card">
      <div className="completion-card__header">
        <div>
          <div className="completion-card__title-row">
            <h3>Finish setting up</h3>
            <span className="completion-card__pct-badge">{percent}%</span>
          </div>
          <p className="completion-card__lead">Every connected source improves how Polaris matches, plans, and prepares you.</p>
        </div>
        <Button as={Link} to={`/build-profile?step=${next.step}`} size="sm">Continue</Button>
      </div>

      <div
        className="completion-card__bar"
        role="progressbar"
        aria-label="Setup progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div className="completion-card__bar-fill" style={{ width: `${percent}%` }} />
      </div>

      <div className="completion-card__checklist">
        {items.map((item) => (
          <div className="completion-card__step" key={item.label}>
            <span className={`completion-card__step-mark ${item.done ? 'is-done' : ''}`}>
              {item.done ? <IconCheck size={12} /> : null}
            </span>
            <div>
              <span className="completion-card__step-label">{item.label}</span>
              <span className="completion-card__step-sub">{item.sub}</span>
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}

export default ProfileCompletionCard

import { useAuth } from '../../contexts/AuthContext'
import Button from '../common/Button'
import Card from '../common/Card'
import Chip from '../common/Chip'
import OnboardingFrame from './OnboardingFrame'

const PLAN = [
  { title: 'Connect sources', text: 'Upload your resume and link GitHub, LeetCode and LinkedIn.', time: 'About 3 min' },
  { title: 'Review your profile', text: 'Confirm, edit or hide what we found.', time: 'About 4 min' },
  { title: 'Add a job', text: 'Paste a job description to see your match and top gaps.', time: 'About 2 min' },
  { title: 'Finish', text: 'Generate a tailored resume and an interview kit.', time: 'About 1 min' },
]

function WelcomeStep({ frame, onStart }) {
  const { user } = useAuth()
  const name = user?.first_name

  return (
    <OnboardingFrame
      {...frame}
      title={`Welcome${name ? `, ${name}` : ''}. Let’s build your verified profile.`}
      lead="Four short steps. You can save and come back at any point, and hide anything you don’t want used."
      actions={<Button type="button" onClick={onStart}>Get started</Button>}
    >
      <ol className="onb-plan">
        {PLAN.map((step, i) => (
          <Card as="li" key={step.title} className="onb-card onb-plan__step">
            <span className="onb-plan__number" aria-hidden="true">{i + 1}</span>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
            <p>{step.time}</p>
          </Card>
        ))}
      </ol>
      <div className="onb-note">
        <Chip tone="ai">AI-assisted</Chip>
        <span>Polaris never invents claims. Every item on your profile links back to its source.</span>
      </div>
    </OnboardingFrame>
  )
}

export default WelcomeStep

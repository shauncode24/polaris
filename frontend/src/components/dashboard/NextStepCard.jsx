import { Link } from 'react-router-dom'
import Button from '../common/Button'
import Card from '../common/Card'

function NextStepCard({ step }) {
  return (
    <Card as="section" className="home-next">
      <p className="home-next__eyebrow">Your next step</p>
      <h2>{step.title}</h2>
      <p>{step.body}</p>
      <div className="home-actions">
        <Button as={Link} to={step.to}>{step.label}</Button>
      </div>
    </Card>
  )
}

export default NextStepCard

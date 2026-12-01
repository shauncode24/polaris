import { useCallback } from 'react'
import { listGoals } from '../../api/career'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import EmptyState from '../common/EmptyState'
import Panel, { Loaded } from './Panel'

// A deadline is a plain date: read as local time, so it isn't shown a day early.
const day = (date) => new Date(`${date}T00:00:00`)
  .toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

// The newest goal only: reading its plan would mean making a new one.
function GoalCard() {
  const { token } = useAuth()
  const goals = useLoad(useCallback(() => listGoals(token), [token]))

  return (
    <Panel title="Current goal" to="/career-planner" linkLabel="Goals and plan">
      <Loaded what="your goals" state={goals}>
        {([goal]) => (goal ? (
          <div>
            <p className="home-goal">{goal.title}</p>
            <p className="home-note">{goal.deadline ? `Due ${day(goal.deadline)}` : 'No deadline'}</p>
          </div>
        ) : (
          <EmptyState compact message="No goal yet." ctaLabel="Set a goal" ctaTo="/career-planner" />
        ))}
      </Loaded>
    </Panel>
  )
}

export default GoalCard

import { useCallback } from 'react'
import { listGoals } from '../../api/career'
import { useAuth } from '../../contexts/AuthContext'
import { useGoalPlan } from '../../hooks/useGoalPlan'
import { useLoad } from '../../hooks/useLoad'
import { formatDeadline, nextDay, progressOf } from '../career/planProgress'
import TaskList from '../career/TaskList'
import EmptyState from '../common/EmptyState'
import LoadError from '../common/LoadError'
import Meter from '../common/Meter'
import Panel, { Loaded } from './Panel'

// What to do next in the goal's saved plan.
function NextTasks({ goalId }) {
  const { plan, error, reload, tick } = useGoalPlan(goalId)
  if (error) return <LoadError compact what="your plan" reason={error} onRetry={reload} />
  if (plan === undefined) return null
  if (plan === null) return <p className="home-note">This goal has no plan yet.</p>

  const day = nextDay(plan)
  const { done, total, percent } = progressOf(plan)
  return (
    <>
      <Meter value={percent} label="Tasks done" />
      <p className="home-note">{done} of {total} tasks done</p>
      {day
        ? <div><h3>Day {day.day}: {day.theme}</h3><TaskList plan={plan} day={day} onTick={tick} /></div>
        : <p>Every task is done.</p>}
    </>
  )
}

// The newest goal.
function GoalCard() {
  const { token } = useAuth()
  const goals = useLoad(useCallback(() => listGoals(token), [token]))

  return (
    <Panel title="Current goal" to="/career-planner" linkLabel="Goals and plan">
      <Loaded what="your goals" state={goals}>
        {([goal]) => (goal ? (
          <>
            <div>
              <p className="home-goal">{goal.title}</p>
              <p className="home-note">{goal.deadline ? `Due ${formatDeadline(goal.deadline)}` : 'No deadline'}</p>
            </div>
            <NextTasks goalId={goal.id} />
          </>
        ) : (
          <EmptyState compact message="No goal yet." ctaLabel="Set a goal" ctaTo="/career-planner" />
        ))}
      </Loaded>
    </Panel>
  )
}

export default GoalCard

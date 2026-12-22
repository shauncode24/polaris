import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { createGoal, deleteGoal, generatePlan, listGoals, updateGoal } from '../api/career'
import { listParsedJobs } from '../api/skillGap'
import GoalList from '../components/career/GoalList'
import NewGoalForm from '../components/career/NewGoalForm'
import PlanView from '../components/career/PlanView'
import { progressOf } from '../components/career/planProgress'
import Button from '../components/common/Button'
import { ConfirmDialog } from '../components/common/Dialog'
import EmptyState from '../components/common/EmptyState'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import Working from '../components/common/Working'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useGoalPlan } from '../hooks/useGoalPlan'
import { useLoad } from '../hooks/useLoad'

const PATH = '/career-planner'

// The address says what is open: `goal` for a goal's plan, or `new`, `jobId` or
// `prefill` (a topic) for a new goal. Without any, the newest goal.
function CareerPlannerPage() {
  const { token } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()

  const loadedGoals = useLoad(useCallback(() => listGoals(token), [token]))
  const jobs = useLoad(useCallback(() => listParsedJobs(token), [token]))
  const [goals, setGoals] = useState(null)
  useEffect(() => { if (loadedGoals.data) setGoals(loadedGoals.data) }, [loadedGoals.data])

  const wantsNew = ['new', 'jobId', 'prefill'].some((name) => params.has(name))
  const adding = wantsNew || goals?.length === 0
  const goal = adding ? undefined : (goals?.find((item) => item.id === params.get('goal')) ?? goals?.[0])

  const { plan, error: planError, reload, setPlan, tick } = useGoalPlan(goal?.id)
  const [making, setMaking] = useState(null) // the goal a plan is being made for, or 'new'
  const [failure, setFailure] = useState({}) // {goalId, message}
  const [replacing, setReplacing] = useState(false)

  const changeGoal = useCallback((id, changes) => {
    setGoals((all) => all?.map((item) => (item.id === id ? { ...item, ...changes } : item)))
  }, [])

  // The list shows the same progress as the open plan.
  useEffect(() => {
    if (plan) changeGoal(plan.goal_id, { status_pct: progressOf(plan).percent })
  }, [plan, changeGoal])

  async function makePlan(goalId) {
    setMaking(goalId)
    setFailure({})
    try {
      setPlan(await generatePlan(token, goalId))
      toast({ title: 'Plan ready.', action: { label: 'Open', to: `${PATH}?goal=${goalId}` } })
    } catch (err) {
      setFailure({ goalId, message: `Couldn't build the plan. ${err.message}` })
    } finally {
      setMaking(null)
    }
  }

  async function addGoal(values) {
    setMaking('new')
    setFailure({})
    let created
    try {
      created = await createGoal(token, values)
    } catch (err) {
      setFailure({ goalId: 'new', message: `Couldn't save the goal. ${err.message}` })
      setMaking(null)
      return
    }
    setGoals((all) => [created, ...(all ?? [])])
    navigate(`${PATH}?goal=${created.id}`)
    await makePlan(created.id)
  }

  async function saveGoal(id, changes) {
    changeGoal(id, await updateGoal(token, id, changes))
    toast({ title: 'Goal saved.' })
  }

  async function removeGoal(id) {
    await deleteGoal(token, id)
    setGoals((all) => all.filter((item) => item.id !== id))
    if (id === goal?.id) navigate(PATH, { replace: true })
    toast({ title: 'Goal deleted.' })
  }

  function renderPlan() {
    if (making === goal.id) return <Working title="Building your plan" />
    if (planError) return <LoadError what="this plan" reason={planError} onRetry={reload} />
    if (plan === undefined) return <Loading what="your plan" />
    if (plan === null) {
      return (
        <EmptyState
          title={goal.title}
          message="This goal has no plan yet."
          ctaLabel="Generate plan"
          onCta={() => makePlan(goal.id)}
          disabled={Boolean(making)}
        />
      )
    }
    return (
      <PlanView
        goal={goal}
        plan={plan}
        busy={Boolean(making)}
        onTick={tick}
        onRegenerate={() => (plan.done_tasks.length > 0 ? setReplacing(true) : makePlan(goal.id))}
      />
    )
  }

  return (
    <div className="page">
      <PageHeader
        title="Goals and plan"
        crumbs={[{ label: 'Grow' }]}
        description="Turn your skill gaps into a day-by-day plan."
        primary={goal && <Button onClick={() => navigate(`${PATH}?new=1`)}>New goal</Button>}
      />

      {loadedGoals.error && <LoadError what="your goals" reason={loadedGoals.error} onRetry={loadedGoals.reload} />}
      {!goals && !loadedGoals.error && <Loading what="your goals" />}

      {goals && (
        <div className={goals.length > 0 ? 'goals' : ''}>
          <div>
            {adding ? (
              jobs.error ? <LoadError what="your jobs" reason={jobs.error} onRetry={jobs.reload} />
                : !jobs.data ? <Loading what="your jobs" />
                  : (
                    <NewGoalForm
                      jobs={jobs.data}
                      jobId={params.get('jobId')}
                      topic={params.get('prefill')}
                      busy={Boolean(making)}
                      error={failure.goalId === 'new' ? failure.message : ''}
                      onSubmit={addGoal}
                      onCancel={goals.length > 0 ? () => navigate(PATH) : undefined}
                    />
                  )
            ) : (
              <>
                {failure.goalId === goal.id && (
                  <ErrorMessage onRetry={() => makePlan(goal.id)}>{failure.message}</ErrorMessage>
                )}
                {renderPlan()}
              </>
            )}
          </div>
          {goals.length > 0 && (
            <div><GoalList goals={goals} currentId={goal?.id} onUpdate={saveGoal} onDelete={removeGoal} /></div>
          )}
        </div>
      )}

      {replacing && (
        <ConfirmDialog
          title="Make a new plan?"
          confirmLabel="Make a new plan"
          onConfirm={() => { makePlan(goal.id) }}
          onClose={() => setReplacing(false)}
        >
          It replaces this one, and the tasks you ticked are cleared.
        </ConfirmDialog>
      )}
    </div>
  )
}

export default CareerPlannerPage

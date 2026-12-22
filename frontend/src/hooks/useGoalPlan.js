import { useCallback, useEffect, useState } from 'react'
import { getPlan, markPlanTask } from '../api/career'
import { withTask } from '../components/career/planProgress'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'

// A goal's saved plan and its ticks. `plan` is undefined until it is known and
// null when the goal has none. Nothing here makes a plan.
export function useGoalPlan(goalId) {
  const { token } = useAuth()
  const toast = useToast()
  const [state, setState] = useState({})
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!goalId) return undefined
    let cancelled = false
    getPlan(token, goalId)
      .then((plan) => { if (!cancelled) setState({ goalId, plan }) })
      .catch((err) => { if (!cancelled) setState({ goalId, error: err.message }) })
    return () => { cancelled = true }
  }, [token, goalId, attempt])

  // Shown at once, and taken back if it couldn't be saved.
  const tick = useCallback(async (planId, day, task, done) => {
    const show = (value) => setState((s) => (
      s.plan?.plan_id === planId ? { ...s, plan: withTask(s.plan, day, task, value) } : s
    ))
    show(done)
    try {
      await markPlanTask(token, goalId, { planId, day, task, done })
    } catch (err) {
      show(!done)
      toast({ tone: 'error', title: "That change couldn't be saved.", detail: err.message })
    }
  }, [token, goalId, toast])

  const current = state.goalId === goalId ? state : {}
  return {
    plan: current.plan,
    error: current.error ?? '',
    reload: () => { setState({}); setAttempt((n) => n + 1) },
    setPlan: (plan) => setState({ goalId: plan.goal_id, plan }),
    tick,
  }
}

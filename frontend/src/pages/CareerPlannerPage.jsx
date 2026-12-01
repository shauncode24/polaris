// frontend/src/pages/CareerPlannerPage.jsx
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { listParsedJobs } from '../api/skillGap'
import { createGoal, listGoals, updateGoal, deleteGoal, generatePlan } from '../api/career'
import GoalSetupPanel from '../components/career/GoalSetupPanel'
import PlanSummaryCard from '../components/career/PlanSummaryCard'
import DailyPlanTimeline from '../components/career/DailyPlanTimeline'
import MilestoneCheckins from '../components/career/MilestoneCheckins'
import TopicSignalsPanel from '../components/career/TopicSignalsPanel'
import GoalManagementPanel from '../components/career/GoalManagementPanel'
import PageHeader from '../components/common/PageHeader'
import Button from '../components/common/Button'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Working from '../components/common/Working'
import './CareerPlannerPage.css'

function CareerPlannerPage() {
  const { token } = useAuth()
  const [searchParams] = useSearchParams()
  const preselectedJobId = searchParams.get('jobId')
  const prefilledTopic = searchParams.get('prefill')

  const [jobs, setJobs] = useState([])
  const [jobsLoading, setJobsLoading] = useState(true)
  const [goals, setGoals] = useState([])
  const [goalsLoading, setGoalsLoading] = useState(true)
  const [jobsError, setJobsError] = useState('')
  const [goalsError, setGoalsError] = useState('')
  const [jobsAttempt, setJobsAttempt] = useState(0)
  const [goalsAttempt, setGoalsAttempt] = useState(0)

  const [view, setView] = useState('setup') // 'setup' | 'plan'
  const [currentGoal, setCurrentGoal] = useState(null)
  const [plan, setPlan] = useState(null)
  const [generating, setGenerating] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    setJobsLoading(true)
    setJobsError('')
    listParsedJobs(token)
      .then((items) => { if (!cancelled) setJobs(items) })
      .catch((err) => { if (!cancelled) setJobsError(err.message) })
      .finally(() => { if (!cancelled) setJobsLoading(false) })
    return () => { cancelled = true }
  }, [token, jobsAttempt])

  useEffect(() => {
    let cancelled = false
    setGoalsLoading(true)
    setGoalsError('')
    listGoals(token)
      .then(async (items) => {
        if (cancelled) return
        setGoals(items)
        // Auto-load the most recent goal's plan on first load, unless the
        // person arrived here specifically to build a roadmap for a job.
        if (items.length > 0 && !preselectedJobId) {
          await loadPlanForGoal(items[0])
        } else {
          setView('setup')
        }
      })
      .catch((err) => { if (!cancelled) setGoalsError(err.message) })
      .finally(() => { if (!cancelled) setGoalsLoading(false) })
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, goalsAttempt])

  const loadPlanForGoal = useCallback(async (goal) => {
    setGenerating(true)
    setError('')
    try {
      const planResponse = await generatePlan(token, goal.id)
      setCurrentGoal(goal)
      setPlan(planResponse)
      setView('plan')
    } catch (err) {
      setError(err.message || 'Could not load the roadmap for this goal.')
    } finally {
      setGenerating(false)
    }
  }, [token])

  async function handleCreateAndGenerate({ title, deadline, priority, jobIntelligenceId }) {
    setGenerating(true)
    setError('')
    try {
      const goal = await createGoal(token, { title, deadline, priority, jobIntelligenceId })
      const nextGoals = [goal, ...goals]
      setGoals(nextGoals)
      await loadPlanForGoal(goal)
    } catch (err) {
      setError(err.message || 'Could not generate a roadmap for this goal.')
      setGenerating(false)
    }
  }

  async function handleGenerateExisting(goalId) {
    const goal = goals.find((g) => g.id === goalId)
    if (!goal) return
    await loadPlanForGoal(goal)
  }

  function handleRegenerate() {
    if (currentGoal) loadPlanForGoal(currentGoal)
  }

  async function handleUpdateGoal(goalId, payload) {
    const updated = await updateGoal(token, goalId, payload)
    setGoals((prev) => prev.map((g) => (g.id === goalId ? updated : g)))
    if (currentGoal?.id === goalId) setCurrentGoal(updated)
  }

  async function handleDeleteGoal(goalId) {
    await deleteGoal(token, goalId)
    setGoals((prev) => prev.filter((g) => g.id !== goalId))
    if (currentGoal?.id === goalId) {
      setCurrentGoal(null)
      setPlan(null)
      setView('setup')
    }
  }

  return (
    <div className="page page--narrow">
      <PageHeader
        title="Goals and plan"
        crumbs={[{ label: 'Grow' }]}
        description="Turn your skill gaps into a structured, day-by-day roadmap."
        primary={view === 'plan' && <Button onClick={() => setView('setup')}>New goal</Button>}
      />

      {jobsError && (
        <LoadError compact what="your saved jobs" reason={jobsError} onRetry={() => setJobsAttempt((n) => n + 1)} />
      )}
      {goalsError && (
        <LoadError compact what="your goals" reason={goalsError} onRetry={() => setGoalsAttempt((n) => n + 1)} />
      )}

      {view === 'setup' || !currentGoal ? (
        <>
          <GoalSetupPanel
            jobs={jobs}
            jobsLoading={jobsLoading}
            goals={goals}
            goalsLoading={goalsLoading}
            preselectedJobId={preselectedJobId}
            prefilledTopic={prefilledTopic}
            onCreateAndGenerate={handleCreateAndGenerate}
            onGenerateExisting={handleGenerateExisting}
            busy={generating}
          />

          {generating && <Working title="Building your roadmap" />}
          <ErrorMessage>{error}</ErrorMessage>
        </>
      ) : (
        <>
          {generating && <Working title="Building your roadmap" />}
          <ErrorMessage>{error}</ErrorMessage>
          {plan && (
            <>
              <PlanSummaryCard goal={currentGoal} plan={plan} onRegenerate={handleRegenerate} busy={generating} />
              <DailyPlanTimeline dailyPlan={plan.daily_plan} />
              <MilestoneCheckins checkIns={plan.check_ins} daysAvailable={plan.days_available} />
              <TopicSignalsPanel topicSignals={plan.topic_signals} />
            </>
          )}
        </>
      )}

      {!goalsLoading && !goalsError && (
        <GoalManagementPanel
          goals={goals}
          activeGoalId={currentGoal?.id}
          onViewPlan={(goalId) => handleGenerateExisting(goalId)}
          onUpdateGoal={handleUpdateGoal}
          onDeleteGoal={handleDeleteGoal}
          onNewGoal={() => setView('setup')}
        />
      )}
    </div>
  )
}

export default CareerPlannerPage
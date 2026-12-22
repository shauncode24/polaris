import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import Card from '../common/Card'
import Chip from '../common/Chip'
import Meter from '../common/Meter'
import { skillName } from '../common/skillName'
import DayDetails from './DayDetails'
import { dateOfDay, doneIn, formatDeadline, nextDay, progressOf } from './planProgress'
import './Plan.css'

const COVERAGE = [
  ['Strong', ['strong'], 'success'],
  ['Partial', ['partial'], 'neutral'],
  ['Weak or missing', ['weak', 'none'], 'warning'],
  ['Unclear', ['unknown'], 'neutral'],
]

const listOf = (names) => new Intl.ListFormat('en-GB').format(names)

// One sentence on what the plan is built around.
function aim(plan) {
  const missing = plan.target_job?.missing_skills ?? []
  if (missing.length > 0) return `Built around what this job asks for and your record doesn't show yet: ${listOf(missing.slice(0, 4).map(skillName))}.`
  const weak = plan.topic_signals.filter((topic) => ['weak', 'none'].includes(topic.coverage))
  if (weak.length > 0) return `Built around the topics your record shows least: ${listOf(weak.slice(0, 4).map((topic) => topic.topic))}.`
  return 'Built from your profile and this goal.'
}

function Day({ plan, day, onTick }) {
  const [open, setOpen] = useState(false)
  const done = doneIn(plan, day)
  const finished = done === day.tasks.length
  return (
    <li className="plan-day">
      <button type="button" className="plan-day__head" aria-expanded={open} onClick={() => setOpen(!open)}>
        <span className="plan-day__number">Day {day.day}<small>{dateOfDay(plan, day.day)}</small></span>
        <span className="plan-day__theme">{day.theme}{day.day_type && <small>{skillName(day.day_type)}</small>}</span>
        {day.tasks.length > 0 && (finished
          ? <Chip tone="success">Done</Chip>
          : <span className="plan-note">{done} of {day.tasks.length} done</span>)}
        <span className="plan-day__arrow" aria-hidden="true">{open ? '−' : '+'}</span>
      </button>
      {open && <DayDetails plan={plan} day={day} onTick={onTick} showReason />}
    </li>
  )
}

function WhereYouStand({ topics }) {
  const groups = COVERAGE
    .map(([label, coverages, tone]) => ({ label, tone, topics: topics.filter((t) => coverages.includes(t.coverage)) }))
    .filter((group) => group.topics.length > 0)
  if (groups.length === 0) return null
  return (
    <Card as="section" className="plan-card">
      <h2>Where you stand</h2>
      <p className="plan-note">How well your record covers the topics this goal needs.</p>
      <dl className="plan-stand">
        {groups.map((group) => (
          <div key={group.label}>
            <dt><Chip tone={group.tone}>{group.label}</Chip></dt>
            <dd>
              {group.topics.map((topic) => (
                topic.reasons?.length ? (
                  <details key={topic.topic}>
                    <summary>{topic.topic}</summary>
                    <ul>{topic.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
                  </details>
                ) : <span key={topic.topic}>{topic.topic}</span>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  )
}

function PlanView({ goal, plan, busy, onTick, onRegenerate }) {
  const next = nextDay(plan)
  const { done, total, percent } = progressOf(plan)
  const practice = goal.job_intelligence_id ? `/interview-kit?jobId=${goal.job_intelligence_id}` : '/interview'

  return (
    <>
      <Card as="section" className="plan-card">
        <div className="plan-card__head">
          <h2>{goal.title}</h2>
          {goal.priority && <Chip>{goal.priority} priority</Chip>}
        </div>
        <p className="plan-note">
          {plan.days_available} day{plan.days_available === 1 ? '' : 's'}
          {goal.deadline && ` · Due ${formatDeadline(goal.deadline)}`}
        </p>
        <p>{aim(plan)}</p>
        <Meter value={percent} label="Tasks done" tone={done === total ? 'success' : 'accent'} />
        <p className="plan-note">{done} of {total} tasks done</p>
        {plan.degraded && <Chip tone="warning">Partly simplified: the AI couldn&apos;t plan every day</Chip>}
        <div className="plan-actions">
          <Button as={Link} to={practice}>Practise for this</Button>
          <Button type="button" variant="outline" onClick={onRegenerate} disabled={busy}>Make a new plan</Button>
        </div>
      </Card>

      <Card as="section" className="plan-card plan-card--next">
        {next ? (
          <>
            <p className="plan-note">Next to do · Day {next.day}</p>
            <h2>{next.theme}</h2>
            <DayDetails plan={plan} day={next} onTick={onTick} />
          </>
        ) : (
          <>
            <h2>Every task is done</h2>
            <p>Practise the interview, or make a new plan to keep going.</p>
          </>
        )}
      </Card>

      <Card as="section" className="plan-card">
        <h2>All days</h2>
        <ul>
          {plan.daily_plan.map((day) => (
            <Day key={`${plan.plan_id}-${day.day}`} plan={plan} day={day} onTick={onTick} />
          ))}
        </ul>
      </Card>

      {plan.check_ins.length > 0 && (
        <Card as="section" className="plan-card">
          <h2>Check-ins</h2>
          <ul className="plan-checkins">{plan.check_ins.map((text) => <li key={text}>{text}</li>)}</ul>
        </Card>
      )}

      <WhereYouStand topics={plan.topic_signals} />
    </>
  )
}

export default PlanView

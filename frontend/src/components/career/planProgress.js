// What is done in a saved plan. `done_tasks` holds [day, place in its tasks].

export const isDone = (plan, day, task) => plan.done_tasks.some(([d, t]) => d === day && t === task)

export const doneIn = (plan, day) => day.tasks.filter((_, place) => isDone(plan, day.day, place)).length

// The first day that still has something to do; none once the plan is finished.
export const nextDay = (plan) => plan.daily_plan.find((day) => doneIn(plan, day) < day.tasks.length)

export function progressOf(plan) {
  const total = plan.daily_plan.reduce((sum, day) => sum + day.tasks.length, 0)
  const done = plan.daily_plan.reduce((sum, day) => sum + doneIn(plan, day), 0)
  return { done, total, percent: total ? (100 * done) / total : 0 }
}

export function withTask(plan, day, task, done) {
  const others = plan.done_tasks.filter(([d, t]) => d !== day || t !== task)
  return { ...plan, done_tasks: done ? [...others, [day, task]] : others }
}

// The plan's days count from the day it was made.
export function dateOfDay(plan, day) {
  const date = new Date(plan.generated_at)
  date.setDate(date.getDate() + day - 1)
  return date.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })
}

// A deadline is a plain date: read as local time, so it isn't shown a day early.
export const formatDeadline = (date) => new Date(`${date}T00:00:00`)
  .toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })

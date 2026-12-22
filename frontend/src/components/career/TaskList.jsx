import { isDone } from './planProgress'
import './Plan.css'

// One day's tasks, each with a tick that is saved.
function TaskList({ plan, day, onTick }) {
  return (
    <ul className="plan-tasks">
      {day.tasks.map((task, place) => {
        const done = isDone(plan, day.day, place)
        return (
          <li key={place}>
            <label className={done ? 'plan-tasks__done' : ''}>
              <input type="checkbox" checked={done} onChange={() => onTick(plan.plan_id, day.day, place, !done)} />
              <span>{task}</span>
            </label>
          </li>
        )
      })}
    </ul>
  )
}

export default TaskList

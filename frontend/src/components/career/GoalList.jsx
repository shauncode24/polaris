import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import Card from '../common/Card'
import { ConfirmDialog, Dialog } from '../common/Dialog'
import ErrorMessage from '../common/ErrorMessage'
import Field from '../common/Field'
import Meter from '../common/Meter'
import { formatDeadline } from './planProgress'
import './Plan.css'

const PRIORITIES = ['High', 'Medium', 'Low']

export function DateAndPriority({ deadline, priority, onDeadline, onPriority }) {
  return (
    <div className="field-row">
      <Field label="Target date" optional>
        <input type="date" value={deadline} onChange={(event) => onDeadline(event.target.value)} />
      </Field>
      <Field label="Priority" optional>
        <select value={priority} onChange={(event) => onPriority(event.target.value)}>
          <option value="">None</option>
          {PRIORITIES.map((name) => <option key={name}>{name}</option>)}
        </select>
      </Field>
    </div>
  )
}

function EditGoal({ goal, onSave, onClose }) {
  const [title, setTitle] = useState(goal.title)
  const [deadline, setDeadline] = useState(goal.deadline ?? '')
  const [priority, setPriority] = useState(goal.priority ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    if (!title.trim()) { setError('Give this goal a title.'); return }
    setSaving(true)
    setError('')
    try {
      await onSave({ title: title.trim(), deadline, priority })
      onClose()
    } catch (err) {
      setError(`Couldn't save the goal. ${err.message}`)
      setSaving(false)
    }
  }

  return (
    <Dialog title="Edit goal" onClose={onClose}>
      <form className="plan-form" onSubmit={save}>
        <Field label="Title"><input value={title} maxLength={500} onChange={(event) => setTitle(event.target.value)} /></Field>
        <DateAndPriority deadline={deadline} priority={priority} onDeadline={setDeadline} onPriority={setPriority} />
        <p className="plan-note">A new date changes the number of days once you make a new plan.</p>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="dialog__actions">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

function GoalList({ goals, currentId, onUpdate, onDelete }) {
  const [editing, setEditing] = useState(null)
  const [deleting, setDeleting] = useState(null)

  return (
    <Card as="section" className="plan-card">
      <h2>Your goals</h2>
      <ul className="goal-list">
        {goals.map((goal) => {
          const percent = Math.round(goal.status_pct)
          return (
            <li key={goal.id} className={goal.id === currentId ? 'goal-list__current' : ''}>
              <Link to={`/career-planner?goal=${goal.id}`} aria-current={goal.id === currentId ? 'true' : undefined}>
                {goal.title}
              </Link>
              <p className="plan-note">
                {[goal.deadline && `Due ${formatDeadline(goal.deadline)}`, goal.priority && `${goal.priority} priority`, `${percent}% done`]
                  .filter(Boolean).join(' · ')}
              </p>
              <Meter value={percent} label={`${goal.title}: tasks done`} />
              <div>
                <Button variant="ghost" size="sm" aria-label={`Edit ${goal.title}`} onClick={() => setEditing(goal)}>Edit</Button>
                <Button variant="ghost" size="sm" aria-label={`Delete ${goal.title}`} onClick={() => setDeleting(goal)}>Delete</Button>
              </div>
            </li>
          )
        })}
      </ul>
      {editing && <EditGoal goal={editing} onSave={(changes) => onUpdate(editing.id, changes)} onClose={() => setEditing(null)} />}
      {deleting && (
        <ConfirmDialog
          title="Delete this goal?"
          confirmLabel="Delete goal"
          busyLabel="Deleting…"
          onConfirm={() => onDelete(deleting.id)}
          onClose={() => setDeleting(null)}
        >
          “{deleting.title}” and its plan are removed. This can&apos;t be undone.
        </ConfirmDialog>
      )}
    </Card>
  )
}

export default GoalList

import { useState } from 'react'
import Button from '../common/Button'
import { Dialog } from '../common/Dialog'
import ErrorMessage from '../common/ErrorMessage'
import Field from '../common/Field'

function parse(text) {
  const counts = {}
  for (const line of text.split('\n').filter((l) => l.trim())) {
    const [, tag, count] = /^\s*([a-z0-9-]+)\s*:\s*(\d+)\s*$/i.exec(line) ?? []
    if (!tag) throw new Error(`Couldn't read "${line.trim()}". Use tag-slug: count.`)
    counts[tag.toLowerCase()] = Number(count)
  }
  if (Object.keys(counts).length === 0) throw new Error('Add at least one line, such as dynamic-programming: 42.')
  return counts
}

// For when LeetCode can't be reached, or the profile is private.
function ManualEntryDialog({ onClose, onSubmit }) {
  const [text, setText] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function save(event) {
    event.preventDefault()
    setError('')
    let counts
    try { counts = parse(text) } catch (err) { setError(err.message); return }
    setSaving(true)
    try {
      await onSubmit(counts)
      onClose()
    } catch (err) {
      setError(`Couldn't save your counts. ${err.message}`)
      setSaving(false)
    }
  }

  return (
    <Dialog title="Enter counts manually" onClose={onClose}>
      <form className="sec-stack" onSubmit={save}>
        <Field label="Problems solved for each LeetCode tag" hint="One per line: the tag as in LeetCode's address, a colon, and the number.">
          <textarea rows={7} placeholder={'dynamic-programming: 42\narray: 88'} value={text} onChange={(event) => setText(event.target.value)} />
        </Field>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="dialog__actions">
          <Button type="button" variant="outline" onClick={onClose}>Cancel</Button>
          <Button type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save counts'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

export default ManualEntryDialog

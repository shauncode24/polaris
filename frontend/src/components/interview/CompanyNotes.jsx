import { useCallback, useState } from 'react'
import { createCompanyNote, deleteCompanyNote, editCompanyNote, listCompanyNotes } from '../../api/companyNotes'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import { formatDate } from '../../utils/formatDate'
import Button from '../common/Button'
import { ConfirmDialog } from '../common/Dialog'
import ErrorMessage from '../common/ErrorMessage'
import Field from '../common/Field'
import LoadError from '../common/LoadError'
import Loading from '../common/Loading'
import Section from '../common/Section'

function NoteForm({ label, initial = '', onSave, onClose }) {
  const [text, setText] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function save(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSave(text.trim())
      onClose()
    } catch (err) {
      setError(`Couldn't save your note. ${err.message}`)
      setBusy(false)
    }
  }

  return (
    <form className="sec-group" onSubmit={save}>
      <Field label={label}>
        <textarea rows={4} value={text} onChange={(event) => setText(event.target.value)} autoFocus required />
      </Field>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="sec-actions">
        <Button type="submit" size="sm" disabled={busy || !text.trim()}>{busy ? 'Saving…' : 'Save note'}</Button>
        <Button type="button" variant="outline" size="sm" onClick={onClose} disabled={busy}>Cancel</Button>
      </div>
    </form>
  )
}

// What the reader knows about the target company. The coach reads these too.
function CompanyNotes({ company }) {
  const { token } = useAuth()
  const { data: notes, error, reload } = useLoad(useCallback(() => listCompanyNotes(token, company), [token, company]))
  const [editing, setEditing] = useState(null) // a note's id, or 'new'
  const [deleting, setDeleting] = useState(null)
  const close = () => setEditing(null)

  return (
    <Section
      title={`Notes on ${company}`}
      side={editing !== 'new' && <Button type="button" variant="outline" size="sm" onClick={() => setEditing('new')}>Add</Button>}
    >
      {editing === 'new' && (
        <NoteForm
          label="Anything useful about the company or its interviews"
          onSave={(text) => createCompanyNote(token, { company, content: text }).then(reload)}
          onClose={close}
        />
      )}
      {error && <LoadError compact what="your notes" reason={error} onRetry={reload} />}
      {!notes && !error && <Loading compact what="your notes" />}
      {notes?.length === 0 && editing !== 'new' && <p className="sec-note">None yet. The coach uses what you add here.</p>}
      {notes?.map((note) => (editing === note.id ? (
        <NoteForm key={note.id} label="Edit note" initial={note.pasted_content} onSave={(text) => editCompanyNote(token, note.id, text).then(reload)} onClose={close} />
      ) : (
        <div key={note.id} className="sec-group coach-note">
          <p>{note.pasted_content}</p>
          <div className="sec-actions">
            <span className="sec-note">{formatDate(note.created_at)}</span>
            <Button type="button" variant="outline" size="sm" onClick={() => setEditing(note.id)}>Edit</Button>
            <Button type="button" variant="outline" size="sm" onClick={() => setDeleting(note.id)}>Delete</Button>
          </div>
        </div>
      )))}
      {deleting && (
        <ConfirmDialog
          title="Delete this note?"
          confirmLabel="Delete note"
          busyLabel="Deleting…"
          onConfirm={() => deleteCompanyNote(token, deleting).then(reload)}
          onClose={() => setDeleting(null)}
        >
          The coach will no longer use it. This can&apos;t be undone.
        </ConfirmDialog>
      )}
    </Section>
  )
}

export default CompanyNotes

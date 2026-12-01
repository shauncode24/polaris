// frontend/src/components/interview/CompanyNotesPanel.jsx
import { useState } from 'react'
import EmptyState from '../common/EmptyState'
import ErrorMessage from '../common/ErrorMessage'
import Loading from '../common/Loading'
import LoadError from '../common/LoadError'
import './CompanyNotesPanel.css'

function formatWhen(iso) {
  const date = new Date(iso)
  const today = new Date()
  if (date.toDateString() === today.toDateString()) return 'Today'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function CompanyNotesPanel({ company, notes, loading, loadError, onRetry, onAdd }) {
  const [showForm, setShowForm] = useState(false)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')

  async function handleSave() {
    if (!text.trim() || !company) return
    setSaving(true)
    setSaveError('')
    try {
      await onAdd(text.trim())
      setText('')
      setShowForm(false)
    } catch (err) {
      setSaveError(`Couldn't save your note. ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="company-notes">
      <div className="company-notes__header">
        <div>
          <h3>Company notes</h3>
          <p className="company-notes__lead">Context that sharpens coaching</p>
        </div>
        <button
          type="button"
          className="company-notes__add-btn"
          onClick={() => setShowForm((v) => !v)}
          disabled={!company}
          title={company ? 'Add a note' : 'Set a target company first'}
        >
          +
        </button>
      </div>

      {showForm && (
        <div className="company-notes__form">
          <textarea
            rows={3}
            placeholder={`Paste anything useful about ${company}…`}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <ErrorMessage>{saveError}</ErrorMessage>
          <div className="company-notes__form-actions">
            <button type="button" className="company-notes__cancel" onClick={() => setShowForm(false)}>Cancel</button>
            <button type="button" className="company-notes__save" disabled={!text.trim() || saving} onClick={handleSave}>
              {saving ? 'Saving…' : 'Save note'}
            </button>
          </div>
        </div>
      )}

      {!company ? (
        <p className="company-notes__empty">Set a target company to attach notes here.</p>
      ) : loading ? (
        <Loading compact what="your notes" />
      ) : loadError ? (
        <LoadError compact what="your notes" reason={loadError} onRetry={onRetry} />
      ) : notes.length === 0 ? (
        <EmptyState compact message={`No notes yet for ${company}.`} />
      ) : (
        <div className="company-notes__list">
          {notes.map((n) => (
            <div key={n.id} className="company-notes__card">
              <div className="company-notes__card-header">
                <span className="company-notes__card-title">{n.company}</span>
                <span className="company-notes__card-date">{formatWhen(n.created_at)}</span>
              </div>
              <p className="company-notes__card-body">{n.pasted_content}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default CompanyNotesPanel
import { useState } from 'react'
import Button from '../../common/Button'
import Chip from '../../common/Chip'
import ErrorMessage from '../../common/ErrorMessage'
import { IconBriefcase, IconCode, IconDocument, IconFlag, IconGithub } from '../../icons/Icons'
import './EvidenceReview.css'

const SOURCES = {
  resume: ['Resume', IconDocument],
  github: ['GitHub', IconGithub],
  linkedin: ['LinkedIn', IconBriefcase],
  leetcode: ['LeetCode', IconCode],
  certificate: ['Certificate', IconFlag],
}

// Where an item came from. Every item in the evidence record shows this.
export function SourceBadges({ sources = [] }) {
  return (
    <span className="evr__sources">
      {sources.map((source) => {
        const [label, Icon] = SOURCES[source] || [source, IconDocument]
        return (
          <span key={source} className="evr__source">
            <span aria-hidden="true"><Icon size={12} /></span>
            {label}
          </span>
        )
      })}
    </span>
  )
}

export function ReviewBadge({ item }) {
  if (item.is_hidden) return <Chip>Hidden</Chip>
  if (item.review_state === 'auto') return <Chip tone="warning">Needs review</Chip>
  return <Chip tone="success">{item.review_state === 'edited' ? 'Edited by you' : 'Confirmed'}</Chip>
}

// Confirm / Edit / Hide (or Restore) for one item.
export function ReviewActions({ item, busy, onConfirm, onEdit, onHide, onRestore }) {
  if (item.is_hidden) {
    return (
      <div className="evr__actions">
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onRestore}>Restore</Button>
      </div>
    )
  }
  return (
    <div className="evr__actions">
      {item.review_state === 'auto' && (
        <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onConfirm}>Confirm</Button>
      )}
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={onEdit}>Edit</Button>
      <Button type="button" variant="ghost" size="sm" disabled={busy} onClick={onHide}>Hide</Button>
    </div>
  )
}

// Items the user hid: kept out of everything else, listed here so they can be restored.
export function HiddenItems({ label, items, nameOf, busyId, onRestore }) {
  const [open, setOpen] = useState(false)
  if (!items.length) return null
  return (
    <div className="evr__hidden-section">
      <button type="button" className="evr__hidden-toggle" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {items.length} hidden {label}{items.length === 1 ? '' : 's'} {open ? '▲' : '▾'}
      </button>
      {open && (
        <div className="evr__hidden-list">
          {items.map((item) => (
            <div key={item.id || nameOf(item)} className="evr__hidden-row">
              <span>{nameOf(item)}</span>
              <Button type="button" variant="outline" size="sm" disabled={busyId === (item.id || nameOf(item))}
                onClick={() => onRestore(item)}>Restore</Button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

// fields: [{ name, label, kind: 'text' | 'year' | 'textarea' | 'comma' | 'lines' }]
// 'comma' / 'lines' edit a list as comma-separated text / one entry per line.
function toText(kind, value) {
  if (kind === 'comma') return (value || []).join(', ')
  if (kind === 'lines') return (value || []).join('\n')
  return value ?? ''
}

function fromText(kind, text) {
  if (kind === 'comma') return text.split(',').map((v) => v.trim()).filter(Boolean)
  if (kind === 'lines') return text.split('\n').map((v) => v.trim()).filter(Boolean)
  return text
}

export function EditForm({ fields, initial, saving, error, onSave, onCancel }) {
  const [values, setValues] = useState(() =>
    Object.fromEntries(fields.map((f) => [f.name, toText(f.kind, initial[f.name])]))
  )

  function submit(event) {
    event.preventDefault()
    onSave(Object.fromEntries(fields.map((f) => [f.name, fromText(f.kind, values[f.name])])))
  }

  return (
    <form className="evr__form" onSubmit={submit}>
      {fields.map((f) => {
        const Control = f.kind === 'textarea' || f.kind === 'lines' ? 'textarea' : 'input'
        return (
          <label key={f.name} className="evr__field">
            <span>{f.label}</span>
            <Control
              rows={Control === 'textarea' ? (f.kind === 'lines' ? 5 : 3) : undefined}
              inputMode={f.kind === 'year' ? 'numeric' : undefined}
              maxLength={f.kind === 'year' ? 4 : undefined}
              value={values[f.name]}
              onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}
              disabled={saving}
            />
          </label>
        )
      })}
      <ErrorMessage>{error}</ErrorMessage>
      <div className="evr__actions">
        <Button type="submit" size="sm" disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        <Button type="button" variant="outline" size="sm" disabled={saving} onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}

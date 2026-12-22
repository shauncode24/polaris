import { useEffect, useId, useRef, useState } from 'react'
import Button from './Button'
import ErrorMessage from './ErrorMessage'
import './Dialog.css'

// A modal window: focus stays inside and returns to its opener on close. Shown
// for as long as it is rendered; `onClose` must stop rendering it.
export function Dialog({ title, onClose, children, wide = false }) {
  const ref = useRef(null)
  const openerRef = useRef(null)
  const titleId = useId()
  useEffect(() => {
    openerRef.current ??= document.activeElement
    if (!ref.current.open) ref.current.showModal()
    return () => openerRef.current.focus() // removing the dialog doesn't do this
  }, [])

  return (
    // A click on the dialog itself, not on its contents, is a click outside.
    <dialog
      ref={ref}
      className={`dialog ${wide ? 'dialog--wide' : ''}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onClick={(event) => { if (event.target === ref.current) ref.current.close() }}
    >
      <div className="dialog__body">
        <h2 id={titleId}>{title}</h2>
        {children}
      </div>
    </dialog>
  )
}

// Asks before something is lost. `onConfirm` may return a promise: the window
// stays until it is done, and says why if it fails.
export function ConfirmDialog({ title, children, confirmLabel, busyLabel, onConfirm, onClose }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function confirm() {
    setBusy(true)
    setError('')
    try {
      await onConfirm()
      onClose()
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Dialog title={title} onClose={onClose}>
      <p>{children}</p>
      <ErrorMessage>{error}</ErrorMessage>
      <div className="dialog__actions">
        <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
        <Button type="button" variant="danger" onClick={confirm} disabled={busy}>{busy ? busyLabel : confirmLabel}</Button>
      </div>
    </Dialog>
  )
}

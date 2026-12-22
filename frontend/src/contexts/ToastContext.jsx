import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import IconButton from '../components/common/IconButton'
import './Toast.css'

const ToastContext = createContext(null)

const CLOSES_AFTER_MS = 5000
const AT_MOST = 3
const MARKS = { success: '✓', info: 'i', error: '!' }

function Toast({ toast, onClose }) {
  const { tone, title, detail, action } = toast
  const [held, setHeld] = useState(false) // while it is hovered or focused
  const close = useCallback(() => onClose(toast.id), [onClose, toast.id])

  useEffect(() => {
    if (held || tone === 'error') return undefined // errors stay until closed
    const timer = setTimeout(close, CLOSES_AFTER_MS)
    return () => clearTimeout(timer)
  }, [held, tone, close])

  return (
    <li
      className={`toast toast--${tone}`}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <span className="toast__mark" aria-hidden="true">{MARKS[tone]}</span>
      <div className="toast__text">
        <p>{title}</p>
        {detail && <p className="toast__detail">{detail}</p>}
      </div>
      {action?.to && <Link className="toast__action" to={action.to} onClick={close}>{action.label}</Link>}
      {action?.onClick && (
        <button type="button" className="toast__action" onClick={() => { close(); action.onClick() }}>{action.label}</button>
      )}
      <IconButton label="Close message" onClick={close}>×</IconButton>
    </li>
  )
}

// Short messages about something that happened away from where the person is
// looking. An error that belongs to a form or a section is shown there instead.
export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const lastId = useRef(0)

  // {title, detail?, tone?: 'success' | 'info' | 'error', action?: {label, to | onClick}}
  const show = useCallback((toast) => {
    lastId.current += 1
    const next = { tone: 'success', ...toast, id: lastId.current }
    // The same message twice is one message.
    setToasts((shown) => [...shown.filter((t) => t.title !== next.title), next].slice(-AT_MOST))
  }, [])
  const close = useCallback((id) => setToasts((shown) => shown.filter((t) => t.id !== id)), [])

  return (
    <ToastContext.Provider value={show}>
      {children}
      {/* Always there, so screen readers announce what is added to it. */}
      <ul className="toasts" aria-live="polite" aria-label="Messages">
        {toasts.map((toast) => <Toast key={toast.id} toast={toast} onClose={close} />)}
      </ul>
    </ToastContext.Provider>
  )
}

export const useToast = () => useContext(ToastContext)

import { useCallback, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import useDismiss from '../common/useDismiss'

function AccountMenu({ onNavigate }) {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, close, ref)

  const name = [user?.first_name, user?.last_name].filter(Boolean).join(' ') || 'Your account'
  const initials = ((user?.first_name?.[0] || '') + (user?.last_name?.[0] || '')).toUpperCase() || '?'

  return (
    <div className="account" ref={ref}>
      <button
        type="button"
        className="account__button"
        aria-expanded={open}
        title={name}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="visually-hidden">Account menu for {name}</span>
        <span className="account__avatar" aria-hidden="true">{initials}</span>
        <span className="account__who">
          <strong>{name}</strong>
          <small>{user?.email}</small>
        </span>
        <svg className="account__chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 15l6-6 6 6" />
        </svg>
      </button>
      {open && (
        <div className="account__menu">
          <p className="account__details">
            <strong>{name}</strong>
            <small>{user?.email}</small>
          </p>
          <Link to="/account" onClick={() => { close(); onNavigate() }}>Settings</Link>
          <button type="button" onClick={logout}>Log out</button>
        </div>
      )}
    </div>
  )
}

export default AccountMenu

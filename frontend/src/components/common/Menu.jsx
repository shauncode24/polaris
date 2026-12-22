import { useCallback, useRef, useState } from 'react'
import useDismiss from './useDismiss'
import './Menu.css'

// Less used actions behind a "…" button. `actions` is [{label, onClick, disabled?}].
function Menu({ label, actions }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, close, ref)

  return (
    <div className="menu" ref={ref}>
      <button type="button" className="icon-btn" aria-label={label} title={label} aria-expanded={open} onClick={() => setOpen(!open)}>
        <span aria-hidden="true">&hellip;</span>
      </button>
      {open && (
        <div className="menu__panel">
          {actions.map((action) => (
            <button key={action.label} type="button" disabled={action.disabled} onClick={() => { close(); action.onClick() }}>
              {action.label}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

export default Menu

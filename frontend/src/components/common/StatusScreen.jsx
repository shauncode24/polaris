import { useEffect } from 'react'
import Logo from '../layout/Logo'
import './StatusScreen.css'

// A whole screen with one thing to say: loading, a missing page, a crash.
// `inFrame` is for use beside the navigation, which already shows the name.
function StatusScreen({ title, text, inFrame = false, busy = false, role, children }) {
  useEffect(() => {
    document.title = busy ? 'Polaris' : `${title} · Polaris`
    return () => { document.title = 'Polaris' }
  }, [title, busy])

  return (
    <div className={`status-screen ${inFrame ? 'status-screen--framed' : ''}`} role={role}>
      <div className="status-screen__body">
        {!inFrame && <p className="status-screen__brand"><Logo />Polaris</p>}
        {busy ? (
          <>
            <span className="status-screen__spinner" aria-hidden="true" />
            <p role="status">{title}</p>
          </>
        ) : (
          <>
            <h1 className="status-screen__title">{title}</h1>
            {text && <p className="status-screen__text">{text}</p>}
          </>
        )}
        {children && <div className="status-screen__actions">{children}</div>}
      </div>
    </div>
  )
}

export default StatusScreen

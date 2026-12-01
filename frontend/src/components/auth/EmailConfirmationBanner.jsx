import { useState } from 'react'
import { useEmailConfirmation } from './useEmailConfirmation'
import './EmailConfirmationBanner.css'

// Whose notice was hidden: it stays hidden from page to page until a reload.
let hiddenFor = null

// Shown on every signed-in page while AI features wait for a confirmed address.
function EmailConfirmationBanner() {
  const { waiting, user, message, busy, resend, checkAgain } = useEmailConfirmation()
  const [hidden, setHidden] = useState(() => hiddenFor === user?.id)

  if (!waiting || hidden) return null

  function hide() {
    hiddenFor = user.id
    setHidden(true)
  }

  return (
    <aside className="email-banner" aria-label="Email confirmation">
      <p className="email-banner__text">
        <strong>Confirm your email to use AI features.</strong>{' '}
        We sent a link to {user.email}.
      </p>
      <p className="email-banner__message" role="status">{message}</p>
      <div className="email-banner__actions">
        <button type="button" onClick={resend} disabled={busy}>Send it again</button>
        <button type="button" onClick={checkAgain} disabled={busy}>I&apos;ve confirmed it</button>
        <button type="button" onClick={hide}>Hide</button>
      </div>
    </aside>
  )
}

export default EmailConfirmationBanner

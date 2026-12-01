import { useEmailConfirmation } from '../auth/useEmailConfirmation'
import Button from '../common/Button'

// Says why something is switched off for an unconfirmed address, and offers the
// way out. `action` completes "Confirm your email to …". Nothing once confirmed.
function ConfirmFirst({ action }) {
  const { waiting, user, message, busy, resend, checkAgain } = useEmailConfirmation()
  if (!waiting) return null

  return (
    <div className="onb-confirm">
      <p><strong>Confirm your email to {action}.</strong> We sent a link to {user.email}.</p>
      <p role="status">{message}</p>
      <div className="onb-actions">
        <Button type="button" variant="outline" size="sm" onClick={resend} disabled={busy}>Send it again</Button>
        <Button type="button" variant="outline" size="sm" onClick={checkAgain} disabled={busy}>I&apos;ve confirmed it</Button>
      </div>
    </div>
  )
}

export default ConfirmFirst

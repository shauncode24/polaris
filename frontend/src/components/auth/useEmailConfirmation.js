import { useEffect, useState } from 'react'
import { resendConfirmation } from '../../api/auth'
import { useAuth } from '../../contexts/AuthContext'

// For a notice that AI features wait for a confirmed address: whether they do,
// and the two things the user can do about it.
export function useEmailConfirmation() {
  const { token, user, refreshUser } = useAuth()
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const waiting = Boolean(user?.needs_email_confirmation)

  // The link is usually opened elsewhere: look again on coming back.
  useEffect(() => {
    if (!waiting) return undefined
    const check = () => refreshUser().catch(() => {})
    window.addEventListener('focus', check)
    return () => window.removeEventListener('focus', check)
  }, [waiting, refreshUser])

  async function run(action) {
    setBusy(true)
    setMessage('')
    try {
      await action()
    } catch (err) {
      setMessage(err.message)
    } finally {
      setBusy(false)
    }
  }

  const resend = () => run(async () => {
    const { detail } = await resendConfirmation(token)
    setMessage(detail)
    await refreshUser() // it may have been confirmed already
  })

  const checkAgain = () => run(async () => {
    const session = await refreshUser()
    if (session?.user.needs_email_confirmation) {
      setMessage("It isn't confirmed yet. Open the link in the email.")
    }
  })

  return { waiting, user, message, busy, resend, checkAgain }
}

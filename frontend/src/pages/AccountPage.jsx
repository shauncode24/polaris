import { useState } from 'react'
import { deleteAccount, downloadMyData } from '../api/account'
import FormField from '../components/auth/FormField'
import PasswordField from '../components/auth/PasswordField'
import Sidebar from '../components/layout/Sidebar'
import TopBar from '../components/layout/TopBar'
import { useAuth } from '../contexts/AuthContext'
import { forgetProfileData } from '../contexts/ProfileDataContext'
import './AccountPage.css'

function DownloadCard() {
  const { token } = useAuth()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleDownload() {
    setBusy(true)
    setError('')
    try {
      await downloadMyData(token)
    } catch (err) {
      setError(err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="account-card" aria-labelledby="account-download">
      <h2 id="account-download">Download your data</h2>
      <p>
        A .zip file with what Polaris holds about you: your records as <code>data.json</code> and
        the PDF resumes you uploaded. Passwords and access tokens are left out.
      </p>
      {error && <p className="account-error" role="alert">{error}</p>}
      <button type="button" className="account-button" onClick={handleDownload} disabled={busy}>
        {busy ? 'Preparing…' : 'Download my data'}
      </button>
    </section>
  )
}

function DeleteCard() {
  const { token, user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const withPassword = user?.has_password

  function close() {
    setOpen(false)
    setTyped('')
    setError('')
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const userId = user.id
    try {
      await deleteAccount(token, withPassword ? { password: typed } : { email: typed })
    } catch (err) {
      setError(err.message)
      setBusy(false)
      return
    }
    await logout()
    forgetProfileData(userId)
    // A fresh page, so that nothing of the account is left in memory.
    window.location.replace('/login?account=deleted')
  }

  return (
    <section className="account-card account-card--danger" aria-labelledby="account-delete">
      <h2 id="account-delete">Delete your account</h2>
      <p>
        This removes your account and everything in it: uploaded resumes, profile, synced GitHub and
        LeetCode data and the stored GitHub token, saved jobs, tailored resumes, interview kits,
        practice answers and plans. <strong>It can&apos;t be undone.</strong>
      </p>
      {!open ? (
        <button type="button" className="account-button account-button--danger" onClick={() => setOpen(true)}>
          Delete my account…
        </button>
      ) : (
        <form className="account-confirm" onSubmit={handleSubmit}>
          {withPassword ? (
            <PasswordField
              label="Enter your password to confirm"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="current-password"
              required
            />
          ) : (
            <FormField
              label={`Type ${user?.email} to confirm`}
              type="email"
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              autoComplete="off"
              required
            />
          )}
          {error && <p className="account-error" role="alert">{error}</p>}
          <div className="account-confirm__actions">
            <button type="submit" className="account-button account-button--danger" disabled={busy || !typed}>
              {busy ? 'Deleting…' : 'Permanently delete'}
            </button>
            <button type="button" className="account-button" onClick={close} disabled={busy}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

function AccountPage() {
  const { user } = useAuth()

  return (
    <div className="account-layout">
      <Sidebar />
      <div className="account-main">
        <TopBar section="Account" page="Settings" hideSearch hideNotifications />
        <div className="account-content">
          <div>
            <h1 className="account-title">Your account</h1>
            <p className="account-hint">Signed in as {user?.email}</p>
          </div>
          <DownloadCard />
          <DeleteCard />
        </div>
      </div>
    </div>
  )
}

export default AccountPage

import { useCallback, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteAccount, downloadMyData, getAiUsage } from '../api/account'
import { forgotPassword } from '../api/auth'
import FormField from '../components/auth/FormField'
import PasswordField from '../components/auth/PasswordField'
import { useEmailConfirmation } from '../components/auth/useEmailConfirmation'
import Button from '../components/common/Button'
import Chip from '../components/common/Chip'
import { Dialog } from '../components/common/Dialog'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import Meter from '../components/common/Meter'
import PageHeader from '../components/common/PageHeader'
import Section from '../components/common/Section'
import { useAuth } from '../contexts/AuthContext'
import { forgetProfileData } from '../contexts/ProfileDataContext'
import { useTheme } from '../contexts/ThemeContext'
import { useLoad } from '../hooks/useLoad'
import '../components/common/Field.css' // .choices
import './AccountPage.css'

const THEMES = [['light', 'Light'], ['dark', 'Dark'], ['system', 'Same as this device']]

function DetailsCard() {
  const { user } = useAuth()
  const { waiting, message, busy, resend } = useEmailConfirmation()
  const [password, setPassword] = useState({ busy: false, note: '', error: '' })

  async function changePassword() {
    setPassword({ busy: true, note: '', error: '' })
    try {
      const { detail } = await forgotPassword(user.email)
      setPassword({ busy: false, note: detail, error: '' })
    } catch (err) {
      setPassword({ busy: false, note: '', error: err.message })
    }
  }

  return (
    <Section title="Details">
      <dl className="sec-facts">
        <div><dt>Name</dt><dd>{[user.first_name, user.last_name].filter(Boolean).join(' ') || 'Not given'}</dd></div>
        <div className="account-email">
          <dt>Email</dt>
          <dd>{user.email} {waiting && <Chip tone="warning">Not confirmed</Chip>}</dd>
        </div>
        <div><dt>Sign-in</dt><dd>{user.has_password ? 'Email and password' : 'Google'}</dd></div>
      </dl>
      <div className="sec-actions">
        {waiting && <Button type="button" variant="outline" size="sm" onClick={resend} disabled={busy}>Send the confirmation link again</Button>}
        {user.has_password && (
          <Button type="button" variant="outline" size="sm" onClick={changePassword} disabled={password.busy}>
            {password.busy ? 'Sending…' : 'Change password'}
          </Button>
        )}
      </div>
      <p className="sec-note" role="status">{message || password.note || (user.has_password && "To change your password, we'll email you a link.")}</p>
      <ErrorMessage>{password.error}</ErrorMessage>
    </Section>
  )
}

function SourcesCard() {
  const { user } = useAuth()
  return (
    <Section title="Connected accounts">
      <ul className="sec-rows">
        {[['GitHub', user.github_username, 'github'], ['LeetCode', user.leetcode_username, 'leetcode']].map(([name, username, key]) => (
          <li key={key} className="sec-row sec-row--plain">
            <span className="sec-row__title">{name}</span>
            <span className="sec-note">{username ? `@${username}` : 'Not connected'}</span>
            <Link className="sec-link" to={{ pathname: '/profile', search: '?tab=sources', hash: `#source-${key}` }}>
              {username ? 'Manage' : 'Connect'} <span className="visually-hidden">{name}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Section>
  )
}

function AiUseCard() {
  const { token } = useAuth()
  const { data, error, reload } = useLoad(useCallback(() => getAiUsage(token), [token]))
  return (
    <Section title="AI use">
      {error && <LoadError compact what="today's AI use" reason={error} onRetry={reload} />}
      {!data && !error && <Loading compact what="today's AI use" />}
      {data && data.limit === null && <p>{data.used} AI requests used today. There is no daily limit.</p>}
      {data?.limit && (
        <>
          <p>{data.used.toLocaleString()} of {data.limit.toLocaleString()} AI requests used today. Resets at midnight UTC.</p>
          <Meter value={(data.used / data.limit) * 100} label="AI requests used today" tone={data.used >= data.limit ? 'warning' : 'accent'} />
          <p className="sec-note">One action can take several requests: an interview answer takes about three.</p>
        </>
      )}
    </Section>
  )
}

function AppearanceCard() {
  const { choice, chooseTheme } = useTheme()
  return (
    <Section title="Appearance">
      <div className="choices" role="group" aria-label="Appearance">
        {THEMES.map(([value, label]) => (
          <button key={value} type="button" aria-pressed={choice === value} onClick={() => chooseTheme(value)}>{label}</button>
        ))}
      </div>
    </Section>
  )
}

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
    <Section title="Download your data">
      <p>A .zip file with your records and uploaded resumes. Passwords and access tokens are left out.</p>
      <ErrorMessage>{error}</ErrorMessage>
      <div><Button type="button" variant="outline" onClick={handleDownload} disabled={busy}>{busy ? 'Preparing…' : 'Download my data'}</Button></div>
    </Section>
  )
}

function DeleteDialog({ onClose }) {
  const { token, user, logout } = useAuth()
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const withPassword = user?.has_password

  async function handleSubmit(event) {
    event.preventDefault()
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
    <Dialog title="Delete your account?" onClose={onClose}>
      <form className="account-form" onSubmit={handleSubmit}>
        <p>
          This removes uploaded resumes, your profile, synced GitHub and LeetCode data and the stored GitHub token,
          saved jobs, tailored resumes, interview kits, practice answers and plans. <strong>It can&apos;t be undone.</strong>
        </p>
        {withPassword ? (
          <PasswordField
            label="Enter your password to confirm"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="current-password"
            required
          />
        ) : (
          <FormField
            label={`Type ${user?.email} to confirm`}
            type="email"
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            autoComplete="off"
            required
          />
        )}
        <ErrorMessage>{error}</ErrorMessage>
        <div className="dialog__actions">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" variant="danger" disabled={busy || !typed}>{busy ? 'Deleting…' : 'Permanently delete'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

function AccountPage() {
  const { user } = useAuth()
  const [deleting, setDeleting] = useState(false)

  return (
    <div className="page page--narrow">
      <PageHeader title="Account settings" description={`Signed in as ${user?.email}`} />
      <DetailsCard />
      <SourcesCard />
      <AiUseCard />
      <AppearanceCard />
      <DownloadCard />
      <Section title="Delete your account" className="account-danger">
        <p>This removes your account and everything in it. It can&apos;t be undone.</p>
        <div><Button type="button" variant="danger" onClick={() => setDeleting(true)}>Delete my account…</Button></div>
      </Section>
      {deleting && <DeleteDialog onClose={() => setDeleting(false)} />}
    </div>
  )
}

export default AccountPage

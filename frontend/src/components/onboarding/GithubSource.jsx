import { useState } from 'react'
import { Link } from 'react-router-dom'
import { syncGithub } from '../../api/profile'
import { useAuth } from '../../contexts/AuthContext'
import { useProfileData } from '../../contexts/ProfileDataContext'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import LoadError from '../common/LoadError'
import Working from '../common/Working'
import { count } from './count'
import SourceCard from './SourceCard'
import { syncedAt } from './syncedAt'

const TOKEN_HELP = 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens'

function Connected({ github, manage, onSync, onChange }) {
  const repositories = github.repositories || []
  const languages = github.summary?.languages_detected || []
  const top = [...repositories].sort((a, b) => (b.project_score?.overall || 0) - (a.project_score?.overall || 0))[0]

  return (
    <>
      <p className="onb-file__name">@{github.username}</p>
      <p className="onb-hint">
        {count(github.summary?.repos_synced ?? repositories.length, 'repository', 'repositories')} · {count(languages.length, 'language')}
        {top ? ` · top project: ${top.name}` : ''}
      </p>
      {manage && github.synced_at && <p className="onb-hint">Last synced {syncedAt(github.synced_at)}</p>}
      <ul className="onb-chips" aria-label="Languages">
        {languages.slice(0, 4).map((item) => <li key={item.language} className="onb-tag">{item.language}</li>)}
      </ul>
      {manage ? (
        <div className="onb-actions">
          <Button type="button" variant="outline" size="sm" onClick={onSync}>Sync now</Button>
          <Button as={Link} to="/github" variant="ghost" size="sm">Open GitHub page</Button>
          <Button type="button" variant="ghost" size="sm" onClick={onChange}>Change account or token</Button>
        </div>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={onChange}>Use a different account</Button>
      )}
    </>
  )
}

// `manage` is for My profile, where a connected source can be synced again.
function GithubSource({ github, reload, onBusy, manage = false }) {
  const { token, user } = useAuth()
  const { setResult } = useProfileData()
  const [username, setUsername] = useState(user?.github_username || '')
  const [accessToken, setAccessToken] = useState('')
  const [changing, setChanging] = useState(false)
  const [syncing, setSyncing] = useState('') // the account being read
  const [error, setError] = useState('')

  // Without a token, the saved one is used.
  async function sync(name, githubToken) {
    setSyncing(name)
    onBusy?.(true)
    setError('')
    try {
      const data = await syncGithub(token, { username: name, githubToken })
      setAccessToken('')
      setResult('github', { ...data, username: name })
      await reload()
      setChanging(false)
    } catch (err) {
      setError(err.message || "GitHub sync failed. Check the username and token.")
    } finally {
      setSyncing('')
      onBusy?.(false)
    }
  }

  function connect(event) {
    event.preventDefault()
    const name = username.trim()
    if (!name) { setError('Enter your GitHub username.'); return }
    sync(name, accessToken.trim() || undefined)
  }

  const showForm = !github.has_data || changing

  return (
    <SourceCard
      title="GitHub"
      connected={github.has_data && 'Connected'}
      missing={manage ? 'Not connected' : undefined}
      hint="Repositories, languages and activity."
    >
      {github.error && <LoadError compact what="your GitHub connection" reason={github.error} onRetry={reload} />}
      {syncing ? (
        <Working title={`Syncing @${syncing}`} />
      ) : showForm ? (
        <form className="onb-form" onSubmit={connect}>
          <label className="onb-field">
            Username
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" />
          </label>
          <label className="onb-field">
            Personal access token
            <input type="password" value={accessToken} onChange={(event) => setAccessToken(event.target.value)} autoComplete="off" />
          </label>
          <p className="onb-hint">
            {changing ? 'Leave the token blank to reuse the saved one. ' : ''}
            Read-only access is enough. The token is stored encrypted.{' '}
            <a href={TOKEN_HELP} target="_blank" rel="noreferrer">How to generate a token</a>
          </p>
          <Button type="submit" variant="outline">Connect GitHub</Button>
          {changing && <Button type="button" variant="ghost" size="sm" onClick={() => { setChanging(false); setError('') }}>Cancel</Button>}
        </form>
      ) : (
        <Connected
          github={github}
          manage={manage}
          onSync={() => sync(github.username)}
          onChange={() => { setUsername(github.username || ''); setChanging(true) }}
        />
      )}
      <ErrorMessage>{error}</ErrorMessage>
    </SourceCard>
  )
}

export default GithubSource

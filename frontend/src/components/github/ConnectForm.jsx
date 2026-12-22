import { useState } from 'react'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import Field from '../common/Field'

const TOKEN_HELP = 'https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens'

// The account to read. `saved` when there already is one, whose token can be reused.
function ConnectForm({ username: current, saved, busy, error, onSubmit }) {
  const [username, setUsername] = useState(current)
  const [accessToken, setAccessToken] = useState('')
  return (
    <form
      className="sec-stack"
      onSubmit={(event) => { event.preventDefault(); onSubmit(username.trim(), accessToken.trim()) }}
    >
      <div className="field-row">
        <Field label="GitHub username">
          <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" />
        </Field>
        <Field label="Personal access token" hint={saved ? 'Leave blank to use the saved one.' : undefined}>
          <input type="password" value={accessToken} onChange={(event) => setAccessToken(event.target.value)} autoComplete="off" />
        </Field>
      </div>
      <p className="sec-note">
        Read-only access is enough. The token is stored encrypted.{' '}
        <a className="sec-link" href={TOKEN_HELP} target="_blank" rel="noopener noreferrer">How to create a token</a>
      </p>
      <ErrorMessage>{error}</ErrorMessage>
      <div><Button type="submit" disabled={busy || !username.trim()}>{busy ? 'Syncing…' : 'Connect and sync'}</Button></div>
    </form>
  )
}

export default ConnectForm

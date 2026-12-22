import { useCallback, useState } from 'react'
import { confirmProjectLink, getLinkOptions, unlinkProject } from '../../api/projects'
import { useAuth } from '../../contexts/AuthContext'
import { useToast } from '../../contexts/ToastContext'
import { useLoad } from '../../hooks/useLoad'
import Button from '../common/Button'
import { ConfirmDialog } from '../common/Dialog'
import ErrorMessage from '../common/ErrorMessage'
import Field from '../common/Field'
import LoadError from '../common/LoadError'
import Section from '../common/Section'

function ChooseRepository({ project, onChanged, onCancel }) {
  const { token } = useAuth()
  const toast = useToast()
  const options = useLoad(useCallback(() => getLinkOptions(token), [token]))
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  async function connect(event) {
    event.preventDefault()
    setSaving(true)
    setError('')
    try {
      await confirmProjectLink(token, project.id, name)
      await onChanged()
      toast({ title: `Connected to ${name}.` })
      onCancel?.()
    } catch (err) {
      setError(`Couldn't connect the repository. ${err.message}`)
    } finally {
      setSaving(false)
    }
  }

  const repositories = options.data?.repositories ?? []
  if (options.error) return <LoadError compact what="your repositories" reason={options.error} onRetry={options.reload} />
  if (options.data && repositories.length === 0) return <p>Sync GitHub first, then choose the repository here.</p>
  return (
    <form className="field-row" style={{ alignItems: 'end' }} onSubmit={connect}>
      <Field label="Repository">
        <select value={name} onChange={(event) => setName(event.target.value)}>
          <option value="">Choose one</option>
          {repositories.map((repo) => <option key={repo}>{repo}</option>)}
        </select>
      </Field>
      <div className="sec-actions">
        <Button type="submit" disabled={!name || saving}>{saving ? 'Connecting…' : 'Connect'}</Button>
        {onCancel && <Button type="button" variant="ghost" onClick={onCancel}>Cancel</Button>}
      </div>
      <ErrorMessage>{error}</ErrorMessage>
    </form>
  )
}

// The repository that proves this project. `onChanged` reads the projects again.
function RepositoryLink({ project, onChanged }) {
  const { token } = useAuth()
  const toast = useToast()
  const [changing, setChanging] = useState(false)
  const [asking, setAsking] = useState(false)
  const repo = project.matched_repo_name

  async function disconnect() {
    await unlinkProject(token, project.id)
    await onChanged()
    toast({ title: 'Repository disconnected.' })
  }

  if (!repo || changing) {
    return (
      <Section title="Repository" note="Its code is what proves the project, so your claims can be checked against it.">
        <ChooseRepository project={project} onChanged={onChanged} onCancel={changing ? () => setChanging(false) : undefined} />
      </Section>
    )
  }
  return (
    <Section title="Repository">
      <div className="sec__head">
        {project.repo_url
          ? <a className="sec-link" href={project.repo_url} target="_blank" rel="noopener noreferrer">{repo}</a>
          : <strong>{repo}</strong>}
        <div className="sec-actions">
          <Button variant="outline" size="sm" onClick={() => setChanging(true)}>Change</Button>
          <Button variant="ghost" size="sm" onClick={() => setAsking(true)}>Disconnect</Button>
        </div>
      </div>
      {asking && (
        <ConfirmDialog
          title={`Disconnect ${repo}?`}
          confirmLabel="Disconnect"
          busyLabel="Disconnecting…"
          onConfirm={disconnect}
          onClose={() => setAsking(false)}
        >
          Nothing on GitHub changes. This project will count as unverified until you connect a repository again.
        </ConfirmDialog>
      )}
    </Section>
  )
}

export default RepositoryLink

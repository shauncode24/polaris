import { useState } from 'react'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'

// Projects on a resume that may be a synced repository: the user decides.
function PendingLinks({ links, onLink, onDismiss }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function decide(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.message || 'That change could not be saved.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="prof-links">
      <p><strong>Possible GitHub matches: are these the same project?</strong></p>
      <ErrorMessage>{error}</ErrorMessage>
      {links.map((link) => (
        <div key={link.project_id} className="prof-links__row">
          <span><strong>{link.project_name}</strong> may be the repository <strong>{link.candidate_repo}</strong></span>
          <span className="prof-actions">
            <Button type="button" size="sm" disabled={busy}
              onClick={() => decide(() => onLink(link.project_id, link.candidate_repo))}>Link them</Button>
            <Button type="button" variant="outline" size="sm" disabled={busy}
              onClick={() => decide(() => onDismiss(link.project_id))}>Not the same</Button>
          </span>
        </div>
      ))}
    </div>
  )
}

export default PendingLinks

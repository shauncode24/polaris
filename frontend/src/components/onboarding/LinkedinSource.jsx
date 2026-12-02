import { useState } from 'react'
import { ingestLinkedInProfile } from '../../api/linkedin'
import { useAuth } from '../../contexts/AuthContext'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import LoadError from '../common/LoadError'
import Working from '../common/Working'
import { count } from './count'
import SourceCard from './SourceCard'

// What the import just added to the profile.
function Added({ result }) {
  const known = result.experiences_deduped > 0 ? ` (${result.experiences_deduped} already on file)` : ''
  return (
    <p className="onb-hint" role="status">
      Added {count(result.experiences_created, 'new experience')}{known},{' '}
      {count(result.education_created, 'education entry', 'education entries')} and{' '}
      {count(result.skills_processed, 'skill')} as new evidence.
    </p>
  )
}

// Pasted text is the only way in: Polaris doesn't fetch LinkedIn pages.
function LinkedinSource({ linkedin, reload, onBusy, manage = false }) {
  const { token, user } = useAuth()
  const [text, setText] = useState('')
  const [changing, setChanging] = useState(false)
  const [importing, setImporting] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const blocked = Boolean(user?.needs_email_confirmation)

  async function submit(event) {
    event.preventDefault()
    if (!text.trim()) { setError('Paste your LinkedIn profile text first.'); return }
    setImporting(true)
    onBusy?.(true)
    setError('')
    setResult(null)
    try {
      setResult(await ingestLinkedInProfile(token, text.trim()))
      setText('')
      await reload()
      setChanging(false)
    } catch (err) {
      setError(err.message || "Couldn't import your LinkedIn profile.")
    } finally {
      setImporting(false)
      onBusy?.(false)
    }
  }

  const showForm = !linkedin.has_data || changing

  return (
    <SourceCard
      title="LinkedIn"
      connected={linkedin.has_data && 'Imported'}
      missing={manage ? 'Not imported' : undefined}
      hint="Roles, education and skills. Polaris never scrapes LinkedIn: it only reads what you paste."
    >
      {linkedin.error && <LoadError compact what="your LinkedIn import" reason={linkedin.error} onRetry={reload} />}
      {importing ? (
        <Working title="Importing your LinkedIn profile" />
      ) : showForm ? (
        <form className="onb-form" onSubmit={submit}>
          <label className="onb-field">
            Profile text
            <textarea rows={4} value={text} onChange={(event) => setText(event.target.value)} />
          </label>
          <p className="onb-hint">
            Copy the Headline, About, Experience, Education and Skills sections of your profile and paste them here.
          </p>
          {blocked && <p className="onb-hint">Confirm your email to use this.</p>}
          <Button type="submit" variant="outline" disabled={blocked}>Import LinkedIn</Button>
          {changing && <Button type="button" variant="ghost" size="sm" onClick={() => { setChanging(false); setError('') }}>Cancel</Button>}
        </form>
      ) : (
        <>
          <p className="onb-hint">
            Imported on {new Date(linkedin.created_at).toLocaleDateString()}. Found{' '}
            {count(linkedin.experience_count, 'experience')},{' '}
            {count(linkedin.education_count, 'education entry', 'education entries')} and{' '}
            {count(linkedin.skills.length, 'skill')}.
          </p>
          <Button type="button" variant="outline" size="sm" onClick={() => setChanging(true)}>Import again</Button>
        </>
      )}
      {result && <Added result={result} />}
      <ErrorMessage>{error}</ErrorMessage>
    </SourceCard>
  )
}

export default LinkedinSource

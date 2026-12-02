import { useState } from 'react'
import { getLeetcodeWorkspace, submitLeetcodeManual, syncLeetcode } from '../../api/profile'
import { useAuth } from '../../contexts/AuthContext'
import { useProfileData } from '../../contexts/ProfileDataContext'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import LoadError from '../common/LoadError'
import Working from '../common/Working'
import ManualEntryModal from '../leetcode/ManualEntryModal'
import SourceCard from './SourceCard'
import { syncedAt } from './syncedAt'

// `manage` is for My profile, where a connected source can be synced again.
function LeetcodeSource({ leetcode, reload, onBusy, manage = false }) {
  const { token, user } = useAuth()
  const { setResult } = useProfileData()
  const [username, setUsername] = useState(user?.leetcode_username || '')
  const [changing, setChanging] = useState(false)
  const [manual, setManual] = useState(false)
  const [syncing, setSyncing] = useState('') // the account being read
  const [error, setError] = useState('')

  // What was just saved is read back, as other pages show it.
  async function saved() {
    const workspace = await getLeetcodeWorkspace(token)
    if (workspace.has_data) setResult('leetcode', workspace)
    await reload()
    setChanging(false)
  }

  async function sync(name) {
    setSyncing(name)
    onBusy?.(true)
    setError('')
    try {
      const data = await syncLeetcode(token, { username: name })
      if (data.status === 'degraded') {
        setError(data.reason || 'LeetCode is unavailable. Enter your counts instead.')
      } else {
        await saved()
      }
    } catch (err) {
      setError(err.message || 'LeetCode is unavailable. Enter your counts instead.')
    } finally {
      setSyncing('')
      onBusy?.(false)
    }
  }

  function connect(event) {
    event.preventDefault()
    const name = username.trim()
    if (!name) { setError('Enter your LeetCode username.'); return }
    sync(name)
  }

  // A failure is shown inside the dialog.
  async function saveCounts(tagCounts) {
    await submitLeetcodeManual(token, tagCounts)
    setError('')
    await saved()
    setManual(false)
  }

  const showForm = !leetcode.has_data || changing
  const topics = (leetcode.insights?.topic_mastery || []).filter((topic) => topic.problems > 0).slice(0, 5)

  return (
    <SourceCard
      title="LeetCode"
      connected={leetcode.has_data && 'Connected'}
      missing={manage ? 'Not connected' : undefined}
      hint="Solved problems, topics and contest rating."
    >
      {leetcode.error && <LoadError compact what="your LeetCode data" reason={leetcode.error} onRetry={reload} />}
      {syncing ? (
        <Working title={`Syncing ${syncing}`} />
      ) : showForm ? (
        <form className="onb-form" onSubmit={connect}>
          <label className="onb-field">
            Username
            <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" />
          </label>
          <p className="onb-hint">Uses your public profile. No password required.</p>
          <Button type="submit" variant="outline">Connect LeetCode</Button>
          {changing && <Button type="button" variant="ghost" size="sm" onClick={() => { setChanging(false); setError('') }}>Cancel</Button>}
        </form>
      ) : (
        <>
          {leetcode.username && <p className="onb-file__name">{leetcode.username}</p>}
          <p className="onb-hint">{leetcode.summary?.total_solved ?? 0} problems solved</p>
          {manage && leetcode.synced_at && <p className="onb-hint">Last synced {syncedAt(leetcode.synced_at)}</p>}
          <ul className="onb-chips" aria-label="Topics covered">
            {topics.map((topic) => <li key={topic.topic} className="onb-tag">{topic.topic}</li>)}
          </ul>
          <div className="onb-actions">
            {/* Counts entered by hand have no account to sync. */}
            {manage && leetcode.username && (
              <Button type="button" variant="outline" size="sm" onClick={() => sync(leetcode.username)}>Sync now</Button>
            )}
            <Button type="button" variant={manage ? 'ghost' : 'outline'} size="sm" onClick={() => setChanging(true)}>Use a different account</Button>
          </div>
        </>
      )}
      <ErrorMessage>{error}</ErrorMessage>
      {!syncing && <Button type="button" variant="ghost" size="sm" onClick={() => setManual(true)}>Enter counts manually</Button>}
      {manual && <ManualEntryModal onClose={() => setManual(false)} onSubmit={saveCounts} />}
    </SourceCard>
  )
}

export default LeetcodeSource

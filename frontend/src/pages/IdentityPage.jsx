import { useCallback, useEffect, useState } from 'react'
import { flagEngineeringIdentity, getEngineeringIdentity, refreshEngineeringIdentity } from '../api/identity'
import Button from '../components/common/Button'
import { Dialog } from '../components/common/Dialog'
import EmptyState from '../components/common/EmptyState'
import ErrorMessage from '../components/common/ErrorMessage'
import Field from '../components/common/Field'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import Tabs from '../components/common/Tabs'
import Working from '../components/common/Working'
import EvidenceTab from '../components/identity/EvidenceTab'
import HistoryTab from '../components/identity/HistoryTab'
import SummaryTab from '../components/identity/SummaryTab'
import WeeklyTab from '../components/identity/WeeklyTab'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useTab } from '../hooks/useTab'
import { formatRelativeTime } from '../utils/formatRelativeTime'

const TABS = [['summary', 'Summary'], ['evidence', 'Evidence'], ['weekly', 'Weekly brief'], ['history', 'History']]

function Figures({ facts }) {
  const figures = [
    [facts.resume_score, facts.resume_grade ? `resume score, grade ${facts.resume_grade}` : 'resume score'],
    [facts.github_summary.repos_synced, 'repositories'],
    [facts.github_summary.total_commits_last_30_days, 'commits in 30 days'],
    [facts.leetcode_summary.total_solved, 'problems solved'],
    [facts.technology_breadth.total_distinct_technologies, 'technologies'],
  ].filter(([value]) => value != null)
  if (figures.length === 0) return null
  return <ul className="sec-figures">{figures.map(([value, label]) => <li key={label}><strong>{value}</strong><span>{label}</span></li>)}</ul>
}

// Why a saved identity is wrong. It is kept, but no longer used.
function WrongDialog({ onSend, onClose }) {
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function send(event) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await onSend(reason.trim())
    } catch (err) {
      setError(err.message)
      setBusy(false)
    }
  }

  return (
    <Dialog title="This is wrong" onClose={onClose}>
      <form className="sec-stack" onSubmit={send}>
        <p>Polaris will stop using this version. It stays in your history, marked as wrong.</p>
        <Field label="What is wrong with it?">
          <textarea rows={3} maxLength={500} value={reason} onChange={(event) => setReason(event.target.value)} required />
        </Field>
        <ErrorMessage>{error}</ErrorMessage>
        <div className="dialog__actions">
          <Button type="button" variant="outline" onClick={onClose} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={busy || !reason.trim()}>{busy ? 'Saving…' : 'Mark as wrong'}</Button>
        </div>
      </form>
    </Dialog>
  )
}

function IdentityPage() {
  const { token } = useAuth()
  const toast = useToast()
  const tab = useTab(TABS)
  const [loaded, setLoaded] = useState(false)
  const [identity, setIdentity] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [refreshing, setRefreshing] = useState(false)
  const [error, setError] = useState('')
  const [flagging, setFlagging] = useState(false)

  const load = useCallback(async () => {
    setLoadError('')
    try {
      setIdentity(await getEngineeringIdentity(token))
      setLoaded(true)
    } catch (err) {
      setLoadError(err.message)
    }
  }, [token])
  useEffect(() => { load() }, [load])

  async function refresh() {
    setRefreshing(true)
    setError('')
    try {
      setIdentity(await refreshEngineeringIdentity(token))
      toast({ title: 'Engineering identity updated.' })
    } catch (err) {
      setError(err.message)
    } finally {
      setRefreshing(false)
    }
  }

  async function flag(reason) {
    setIdentity(await flagEngineeringIdentity(token, identity.id, reason))
    setFlagging(false)
    toast({ title: 'Marked as wrong.' })
  }

  return (
    <div className="page">
      <PageHeader
        title="Engineering identity"
        crumbs={[{ label: 'Grow' }]}
        description={identity
          ? `Updated ${formatRelativeTime(identity.generated_at)}`
          : 'Your resume, GitHub and LeetCode evidence, brought together.'}
        primary={identity && <Button onClick={refresh} disabled={refreshing}>{refreshing ? 'Refreshing…' : 'Refresh'}</Button>}
      />
      {refreshing && <Working title={identity ? 'Updating your engineering identity' : 'Building your engineering identity'} />}
      <ErrorMessage onRetry={refresh}>{error}</ErrorMessage>

      {!loaded ? (
        loadError
          ? <LoadError what="your engineering identity" reason={loadError} onRetry={load} />
          : <Loading what="your engineering identity" />
      ) : !identity ? !refreshing && (
        <EmptyState
          title="No engineering identity yet"
          message="It brings your resume, GitHub and LeetCode evidence into one view."
          ctaLabel="Generate identity"
          onCta={refresh}
        />
      ) : (
        <>
          {identity.is_invalidated && (
            <ErrorMessage onRetry={refresh} retryLabel="Write a new one">You marked this version as wrong, so Polaris no longer uses it. Fix the source first if you can.</ErrorMessage>
          )}
          <Figures facts={identity.facts} />
          <Tabs label="Identity sections" tabs={TABS} />
          {tab === 'summary' && <SummaryTab identity={identity} onWrong={() => setFlagging(true)} />}
          {tab === 'evidence' && <EvidenceTab identity={identity} />}
          {tab === 'weekly' && <WeeklyTab />}
          {tab === 'history' && <HistoryTab key={`${identity.id}${identity.is_invalidated}`} />}
        </>
      )}
      {flagging && <WrongDialog onSend={flag} onClose={() => setFlagging(false)} />}
    </div>
  )
}

export default IdentityPage

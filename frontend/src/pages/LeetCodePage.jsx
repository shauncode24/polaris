import { useCallback, useEffect, useState } from 'react'
import { getLeetcodeWorkspace, runLeetcodePortfolioReview, submitLeetcodeManual, syncLeetcode } from '../api/profile'
import Button from '../components/common/Button'
import ErrorMessage from '../components/common/ErrorMessage'
import Field from '../components/common/Field'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import Section from '../components/common/Section'
import Tabs from '../components/common/Tabs'
import Working from '../components/common/Working'
import CoachTab from '../components/leetcode/CoachTab'
import ManualEntryDialog from '../components/leetcode/ManualEntryDialog'
import ProgressTab from '../components/leetcode/ProgressTab'
import ReadinessTab from '../components/leetcode/ReadinessTab'
import TopicsTab from '../components/leetcode/TopicsTab'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import { useTab } from '../hooks/useTab'
import { formatRelativeTime } from '../utils/formatRelativeTime'
import './LeetCodePage.css'

const TABS = [['coach', 'Coach'], ['topics', 'Topics'], ['readiness', 'Readiness'], ['progress', 'Progress']]

function Connect({ busy, onSync, onManual }) {
  const [username, setUsername] = useState('')
  return (
    <Section title="Connect LeetCode" note="Your solved problems show which interview topics you have practised.">
      <form className="sync-form" onSubmit={(event) => { event.preventDefault(); onSync(username.trim()) }}>
        <Field label="LeetCode username">
          <input value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="off" />
        </Field>
        <Button type="submit" disabled={busy || !username.trim()}>{busy ? 'Syncing…' : 'Sync now'}</Button>
      </form>
      <div><Button variant="ghost" size="sm" onClick={onManual}>Enter counts manually</Button></div>
    </Section>
  )
}

function Figures({ summary }) {
  const figures = [
    [summary.total_solved ?? 0, 'solved'], [summary.active_days_last_30 ?? 0, 'active days of 30'],
    [summary.easy ?? 0, 'easy'], [summary.medium ?? 0, 'medium'], [summary.hard ?? 0, 'hard'],
    [summary.contest_rating == null ? 'Unrated' : Math.round(summary.contest_rating), 'contest rating'],
  ]
  return (
    <ul className="sec-figures">
      {figures.map(([value, label]) => <li key={label}><strong>{value}</strong><span>{label}</span></li>)}
    </ul>
  )
}

function LeetCodePage() {
  const { token, user } = useAuth()
  const toast = useToast()
  const tab = useTab(TABS)
  const [data, setData] = useState(null) // the workspace, once loaded
  const [loadError, setLoadError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [entering, setEntering] = useState(false)
  const [coaching, setCoaching] = useState(false)
  const [coachError, setCoachError] = useState('')

  const load = useCallback(async () => {
    setLoadError('')
    try {
      setData(await getLeetcodeWorkspace(token))
    } catch (err) {
      setLoadError(err.message)
    }
  }, [token])
  useEffect(() => { load() }, [load])

  const username = data?.username || user?.leetcode_username || ''

  async function sync(name) {
    setSyncing(true)
    setSyncError('')
    try {
      const result = await syncLeetcode(token, { username: name })
      if (result.status === 'degraded') throw new Error(result.reason || 'LeetCode is unavailable. Enter your counts instead.')
      await load()
      toast({ title: 'LeetCode synced.' })
    } catch (err) {
      setSyncError(err.message)
    } finally {
      setSyncing(false)
    }
  }

  async function saveCounts(counts) {
    await submitLeetcodeManual(token, counts)
    await load()
    toast({ title: 'Counts saved.' })
  }

  async function coach() {
    setCoaching(true)
    setCoachError('')
    try {
      const review = await runLeetcodePortfolioReview(token)
      setData((current) => ({ ...current, portfolio_review: review }))
    } catch (err) {
      setCoachError(`Something went wrong generating coaching. ${err.message}`)
    } finally {
      setCoaching(false)
    }
  }

  const connected = Boolean(data?.has_data)
  const { summary = {}, insights = {} } = data ?? {}
  const history = data?.engineering_history ?? []
  const firstSync = history.filter((point) => point.source_event !== 'github sync').length < 2

  return (
    <div className="page">
      <PageHeader
        title="LeetCode"
        crumbs={[{ label: 'Profile' }]}
        description={connected
          ? [username, `Synced ${formatRelativeTime(data.synced_at)}`].filter(Boolean).join(' · ')
          : 'Show how ready you are for coding interviews.'}
        primary={connected && (username
          ? <Button onClick={() => sync(username)} disabled={syncing}>{syncing ? 'Syncing…' : 'Sync now'}</Button>
          : undefined)}
        secondary={connected ? [{ label: 'Enter counts manually', onClick: () => setEntering(true), disabled: syncing }] : []}
      />

      {syncing && <Working title="Syncing your LeetCode progress" />}
      <ErrorMessage onRetry={() => setEntering(true)} retryLabel="Enter counts">{syncError}</ErrorMessage>
      {data && <ErrorMessage onRetry={load}>{loadError && `Couldn't refresh your LeetCode data. ${loadError}`}</ErrorMessage>}

      {!data ? (
        loadError
          ? <LoadError what="your LeetCode data" reason={loadError} onRetry={load} />
          : <Loading what="your LeetCode data" />
      ) : !connected ? (
        <Connect busy={syncing} onSync={sync} onManual={() => setEntering(true)} />
      ) : (
        <>
          <Figures summary={summary} />
          <Tabs label="LeetCode sections" tabs={TABS} />
          {tab === 'coach' && (
            <CoachTab
              review={data.portfolio_review}
              recommendations={insights.recommendations ?? []}
              running={coaching}
              error={coachError}
              onRun={coach}
            />
          )}
          {tab === 'topics' && (
            <TopicsTab topics={insights.topic_mastery ?? []} diversity={insights.practice_diversity} firstSync={firstSync} />
          )}
          {tab === 'readiness' && (
            <ReadinessTab
              topics={insights.topic_mastery}
              contests={summary.attended_contests_count ?? 0}
              companies={data.company_readiness ?? []}
              claims={data.resume_claims}
            />
          )}
          {tab === 'progress' && (
            <ProgressTab
              summary={summary}
              insights={insights}
              quadrant={data.engineering_quadrant}
              history={history}
              firstSync={firstSync}
            />
          )}
          {insights.data_ceiling_note && (
            <details className="sec-why sec-note">
              <summary>What this data can&apos;t tell you</summary>
              <p>{insights.data_ceiling_note}</p>
            </details>
          )}
        </>
      )}

      {entering && <ManualEntryDialog onClose={() => setEntering(false)} onSubmit={saveCounts} />}
    </div>
  )
}

export default LeetCodePage

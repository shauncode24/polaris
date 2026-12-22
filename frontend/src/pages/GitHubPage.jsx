import { useCallback, useEffect, useState } from 'react'
import { getGithubWorkspace, runGithubPortfolioReview, syncGithub } from '../api/github'
import Button from '../components/common/Button'
import { Dialog } from '../components/common/Dialog'
import ErrorMessage from '../components/common/ErrorMessage'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import PageHeader from '../components/common/PageHeader'
import Section from '../components/common/Section'
import Tabs from '../components/common/Tabs'
import Working from '../components/common/Working'
import ActivityTab from '../components/github/ActivityTab'
import ConnectForm from '../components/github/ConnectForm'
import HealthCards from '../components/github/HealthCards'
import RepositoriesTab from '../components/github/RepositoriesTab'
import ReviewTab from '../components/github/ReviewTab'
import SkillsTab from '../components/github/SkillsTab'
import { useAuth } from '../contexts/AuthContext'
import { useProfileData } from '../contexts/ProfileDataContext'
import { useToast } from '../contexts/ToastContext'
import { useTab } from '../hooks/useTab'
import { formatRelativeTime } from '../utils/formatRelativeTime'

const TABS = [['review', 'AI review'], ['skills', 'Skills and architecture'], ['repositories', 'Repositories'], ['activity', 'Activity']]

function GitHubPage() {
  const { token, user } = useAuth()
  const { setResult } = useProfileData()
  const toast = useToast()
  const tab = useTab(TABS)
  const [data, setData] = useState(null) // the workspace, once loaded
  const [loadError, setLoadError] = useState('')
  const [syncing, setSyncing] = useState(false)
  const [syncError, setSyncError] = useState('')
  const [changing, setChanging] = useState(false) // the account
  const [reviewing, setReviewing] = useState(false)
  const [reviewError, setReviewError] = useState('')

  const load = useCallback(async () => {
    setLoadError('')
    try {
      setData(await getGithubWorkspace(token))
    } catch (err) {
      setLoadError(err.message)
    }
  }, [token])
  useEffect(() => { load() }, [load])

  const username = data?.username || user?.github_username || ''

  // Without a token, the saved one is used.
  async function sync(name, githubToken) {
    setSyncing(true)
    setSyncError('')
    try {
      const result = await syncGithub(token, { username: name, githubToken })
      setData((current) => ({ ...current, ...result, username: name, has_data: true }))
      setResult('github', { ...result, username: name })
      setChanging(false)
      toast({ title: 'GitHub synced.' })
    } catch (err) {
      setSyncError(`GitHub sync failed. ${err.message}`)
    } finally {
      setSyncing(false)
    }
  }

  async function review() {
    setReviewing(true)
    setReviewError('')
    try {
      const result = await runGithubPortfolioReview(token)
      setData((current) => ({ ...current, portfolio_review: result }))
    } catch (err) {
      setReviewError(`Something went wrong reviewing your repositories. ${err.message}`)
    } finally {
      setReviewing(false)
    }
  }

  const connected = Boolean(data?.has_data)
  const { repositories = [], summary = {}, insights = {} } = data ?? {}
  const average = repositories.length
    ? Math.round(repositories.reduce((sum, repo) => sum + (repo.project_score?.overall ?? 0), 0) / repositories.length)
    : 0
  const form = (
    <ConnectForm username={username} saved={connected} busy={syncing} error={syncError} onSubmit={sync} />
  )

  return (
    <div className="page">
      <PageHeader
        title="GitHub"
        crumbs={[{ label: 'Profile' }]}
        description={connected
          ? `@${username} · Synced ${formatRelativeTime(data.synced_at)}`
          : 'What your repositories prove about your work.'}
        primary={connected && <Button onClick={() => sync(username)} disabled={syncing}>{syncing ? 'Syncing…' : 'Sync now'}</Button>}
        secondary={connected ? [{ label: 'Change account or token', onClick: () => { setSyncError(''); setChanging(true) }, disabled: syncing }] : []}
      />

      {syncing && !changing && <Working title="Syncing your GitHub repositories" />}

      {!data ? (
        loadError
          ? <LoadError what="your GitHub data" reason={loadError} onRetry={load} />
          : <Loading what="your GitHub data" />
      ) : !connected ? (
        <Section title="Connect GitHub" note="Your repositories become evidence for the skills on your profile.">{form}</Section>
      ) : (
        <>
          {!changing && <ErrorMessage onRetry={() => sync(username)}>{syncError}</ErrorMessage>}
          <HealthCards
            repositories={repositories}
            commits={summary.total_commits_last_30_days ?? 0}
            average={average}
            practices={insights.engineering_practices ?? {}}
          />
          <Tabs label="GitHub sections" tabs={TABS} />
          {tab === 'review' && (
            <ReviewTab
              review={data.portfolio_review}
              recommendations={insights.recommendations ?? []}
              running={reviewing}
              error={reviewError}
              onRun={review}
            />
          )}
          {tab === 'skills' && (
            <SkillsTab
              insights={insights}
              languages={summary.languages_detected ?? []}
              explanations={data.portfolio_review?.skill_confidence_explanations ?? []}
            />
          )}
          {tab === 'repositories' && <RepositoriesTab repositories={repositories} owner={username} />}
          {tab === 'activity' && <ActivityTab repositories={repositories} />}
        </>
      )}

      {changing && <Dialog title="Change account or token" onClose={() => setChanging(false)}>{form}</Dialog>}
    </div>
  )
}

export default GitHubPage

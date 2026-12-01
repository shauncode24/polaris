// frontend/src/pages/IdentityPage.jsx
import { useCallback, useEffect, useState } from 'react'
import { useAuth } from '../contexts/AuthContext'
import {
  getEngineeringIdentity,
  refreshEngineeringIdentity,
  getIdentityHistory,
  getWeeklyBrief,
  refreshWeeklyBrief,
} from '../api/identity'
import CollapsibleSection from '../components/common/CollapsibleSection'
import IdentityHero from '../components/identity/IdentityHero'
import ProfileSnapshotStrip from '../components/identity/ProfileSnapshotStrip'
import RoleFitBars from '../components/identity/RoleFitBars'
import SignalsGapsPanel from '../components/identity/SignalsGapsPanel'
import RecommendedFocusCard from '../components/identity/RecommendedFocusCard'
import IdentityInsights from '../components/identity/IdentityInsights'
import GithubDeepDivePanel from '../components/identity/GithubDeepDivePanel'
import LeetcodeInsightsPanel from '../components/identity/LeetcodeInsightsPanel'
import GoalsMatchesPanel from '../components/identity/GoalsMatchesPanel'
import TechDepthGrid from '../components/identity/TechDepthGrid'
import IdentityEvolution from '../components/identity/IdentityEvolution'
import IdentityHistoryPanel from '../components/identity/IdentityHistoryPanel'
import WeeklyBriefCard from '../components/identity/WeeklyBriefCard'
import PortfolioNarrativePanel from '../components/identity/PortfolioNarrativePanel'
import PageHeader from '../components/common/PageHeader'
import EmptyState from '../components/common/EmptyState'
import ErrorMessage from '../components/common/ErrorMessage'
import Loading from '../components/common/Loading'
import LoadError from '../components/common/LoadError'
import Working from '../components/common/Working'
import './IdentityPage.css'

export default function IdentityPage() {
  const { token } = useAuth()

  const [identity, setIdentity] = useState(null)
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [loadError, setLoadError] = useState('')
  const [error, setError] = useState(null)

  const [history, setHistory] = useState([])
  const [historyError, setHistoryError] = useState('')

  const [brief, setBrief] = useState(null)
  const [briefLoading, setBriefLoading] = useState(false)
  const [briefError, setBriefError] = useState(null) // { message, retry }

  const loadIdentity = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      setIdentity(await getEngineeringIdentity(token))
    } catch (e) {
      setLoadError(e.message)
    } finally {
      setLoading(false)
    }
  }, [token])

  const loadHistory = useCallback(async () => {
    setHistoryError('')
    try {
      setHistory(await getIdentityHistory(token, 10))
    } catch (e) {
      setHistoryError(e.message)
    }
  }, [token])

  const loadBrief = useCallback(async function load() {
    setBriefError(null)
    try {
      setBrief(await getWeeklyBrief(token))
    } catch (e) {
      setBriefError({ message: `Couldn't load your weekly brief. ${e.message}`, retry: load })
    }
  }, [token])

  useEffect(() => {
    loadIdentity()
    loadHistory()
    loadBrief()
  }, [loadIdentity, loadHistory, loadBrief])

  async function handleRefreshIdentity() {
    setRefreshing(true)
    setError(null)
    try {
      const data = await refreshEngineeringIdentity(token)
      setIdentity(data)
      await loadHistory()
    } catch (e) {
      setError(e.message)
    } finally {
      setRefreshing(false)
    }
  }

  async function handleRefreshBrief() {
    setBriefLoading(true)
    setBriefError(null)
    try {
      const data = await refreshWeeklyBrief(token)
      setBrief(data)
    } catch (e) {
      setBriefError({ message: e.message, retry: handleRefreshBrief })
    } finally {
      setBriefLoading(false)
    }
  }

  const facts = identity?.facts
  const narrative = identity?.narrative

  return (
    <div className="page">
      <PageHeader
        title="Engineering identity"
        crumbs={[{ label: 'Grow' }]}
        description="Your resume, GitHub and LeetCode evidence, brought together."
      />

      {loading && <Loading what="your engineering identity" />}

      {!loading && !identity && loadError && (
        <LoadError what="your engineering identity" reason={loadError} onRetry={loadIdentity} />
      )}

      {!loading && !identity && !loadError && (
        <>
          <EmptyState
            title="No engineering identity yet"
            message="This reconciles your resume, GitHub and LeetCode evidence into one view. Generate it once you've synced at least one of those sources."
            ctaLabel={refreshing ? 'Synthesising…' : 'Generate identity'}
            onCta={handleRefreshIdentity}
            disabled={refreshing}
          />
          {refreshing && <Working title="Building your engineering identity" />}
          <ErrorMessage onRetry={handleRefreshIdentity}>{error}</ErrorMessage>
        </>
      )}

      {!loading && identity && (
        <>
          {refreshing && <Working title="Updating your engineering identity" />}
          <ErrorMessage onRetry={handleRefreshIdentity}>{error}</ErrorMessage>

          {/* Level 1 — the one conclusion the page exists to deliver */}
          <IdentityHero
            narrative={narrative}
            generatedAt={identity.generated_at}
            degraded={identity.analysis_degraded}
            sourceEvent={identity.source_event}
            isInvalidated={identity.is_invalidated}
            invalidatedReason={identity.invalidated_reason}
            invalidatedAt={identity.invalidated_at}
            sourceFreshness={facts?.source_freshness}
            evidenceCoverage={facts?.evidence_coverage}
            onRefresh={handleRefreshIdentity}
            refreshing={refreshing}
          />

          <ProfileSnapshotStrip facts={facts} />

          {/* Level 2 — the evidence + guidance that actually changes
              how the user understands themselves */}
          <CollapsibleSection title="Role Fit" defaultOpen={true}>
            <RoleFitBars roleFit={facts?.role_fit} architectureMaturity={facts?.architecture_maturity} />
          </CollapsibleSection>

          <PortfolioNarrativePanel portfolioNarrative={facts?.portfolio_narrative} />

          <SignalsGapsPanel
            strongestSignals={narrative?.strongest_signals}
            biggestGaps={narrative?.biggest_gaps}
          />

          <RecommendedFocusCard text={narrative?.recommended_focus} />

          {/* Level 3 — supporting detail, collapsed by default */}
          <IdentityInsights facts={facts} contradictions={narrative?.contradictions} />

          <GithubDeepDivePanel progress={facts?.github_progress} architectureMaturity={facts?.architecture_maturity} />

          <CollapsibleSection title="Technology Depth" defaultOpen={false}>
            <TechDepthGrid highlights={facts?.technology_depth_highlights} />
          </CollapsibleSection>

          <LeetcodeInsightsPanel
            quadrant={facts?.engineering_quadrant}
            companyReadiness={facts?.company_readiness}
            topicMastery={facts?.leetcode_topic_mastery}
          />

          <GoalsMatchesPanel
            goals={facts?.active_goals}
            jobMatches={facts?.recent_job_matches}
          />

          <WeeklyBriefCard
            brief={brief}
            onRefresh={handleRefreshBrief}
            loading={briefLoading}
            error={briefError?.message}
            onRetry={briefError?.retry}
          />

          {/* Level 4 — history, least important, most compact */}
          {history.length > 1 && (
            <div className="identity-evolution-wrap">
              <IdentityEvolution
                history={history}
                currentNarrative={narrative}
                currentGeneratedAt={identity.generated_at}
              />
            </div>
          )}

          {historyError ? (
            <LoadError compact what="your identity history" reason={historyError} onRetry={loadHistory} />
          ) : (
            <IdentityHistoryPanel history={history} />
          )}
        </>
      )}
    </div>
  )
}
import { useCallback } from 'react'
import { getProjectClaimAudit } from '../../api/projects'
import { useAuth } from '../../contexts/AuthContext'
import { useReport } from '../../hooks/useReport'
import AiChip from '../common/AiChip'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ItemList from '../common/ItemList'
import ReportState from '../common/ReportState'
import Section from '../common/Section'
import { ARCHITECTURE } from '../github/repoText'

const RISKS = { high: ['warning', 'High risk'], medium: ['warning', 'Medium risk'], low: ['success', 'Low risk'] }
const yesNo = (value) => (value ? 'Yes' : 'No')

function Audit({ state }) {
  const { report, running, run } = state
  const { facts, narrative } = report
  const seen = facts.verified_facts
  const [tone, risk] = RISKS[narrative.risk_level] ?? RISKS.low
  return (
    <>
      <Section title={narrative.headline || 'Your claims against the code'} side={<Chip tone={tone}>{risk}</Chip>}>
        <div className="sec-columns">
          <ItemList title="The code doesn't show" items={facts.unsupported_claims} />
          <ItemList title="Your resume leaves out" items={facts.undersold_work} />
          <ItemList title="Backed by the code" items={facts.confirmed_claims} />
        </div>
        {facts.architecture_flag && <p className="sec-warning">{facts.architecture_flag}</p>}
        <div><Button variant="outline" size="sm" onClick={() => run(true)} disabled={running}>Check again</Button></div>
      </Section>
      {(narrative.fixes.length > 0 || narrative.talking_points.length > 0) && (
        <Section title="What to do about it" side={<AiChip degraded={report.analysis_degraded} />}>
          <ItemList title="Change on your resume" items={narrative.fixes} />
          <ItemList title="Say in an interview" items={narrative.talking_points} />
        </Section>
      )}
      <Section title="What the repository shows">
        <dl className="sec-facts">
          <div><dt>Quality</dt><dd>{Math.round(seen.quality_score ?? 0)} of 100</dd></div>
          <div><dt>Activity</dt><dd>{Math.round(seen.activity_score ?? 0)} of 100</dd></div>
          <div><dt>Architecture</dt><dd>{ARCHITECTURE[seen.architecture_depth] ?? 'Not judged'}</dd></div>
          <div><dt>Tests</dt><dd>{yesNo(seen.has_tests)}</dd></div>
          <div><dt>CI</dt><dd>{yesNo(seen.has_ci)}</dd></div>
        </dl>
        <ItemList title="Technologies" items={seen.technologies} tags />
        <ItemList title="Kinds of work" items={seen.capabilities} tags />
      </Section>
    </>
  )
}

function ClaimsTab({ project }) {
  const { token } = useAuth()
  const state = useReport(useCallback((regenerate) => getProjectClaimAudit(token, project.id, regenerate), [token, project.id]))
  return (
    <>
      <ReportState state={state} what="the claims check" title="Checking your claims against the code" />
      {state.report && <Audit state={state} />}
    </>
  )
}

export default ClaimsTab

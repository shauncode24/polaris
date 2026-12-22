import { useCallback } from 'react'
import { getPortfolioNarrative } from '../../api/projects'
import { useAuth } from '../../contexts/AuthContext'
import { useReport } from '../../hooks/useReport'
import { formatDate } from '../../utils/formatDate'
import AiChip from '../common/AiChip'
import Button from '../common/Button'
import ExpandRow from '../common/ExpandRow'
import ReportState from '../common/ReportState'
import Section from '../common/Section'

function Summary({ state }) {
  const { report, running, run } = state
  if (report.eligible === false) return <Section title="Summary"><p>{report.narrative}</p></Section>
  const parts = [
    ['Testing', report.testing_pattern], ['Working with others', report.collaboration_pattern],
    ['Specialises in', report.specialization], ['Biggest weakness', report.biggest_weakness],
  ]
  return (
    <Section title="Summary" note={report.generated_at && `Written ${formatDate(report.generated_at)}.`} side={<AiChip degraded={report.analysis_degraded} />}>
      <p>{report.narrative}</p>
      <dl className="sec-facts">
        {parts.filter(([, text]) => text).map(([label, text]) => <div key={label}><dt>{label}</dt><dd>{text}</dd></div>)}
      </dl>
      <div><Button variant="outline" size="sm" onClick={() => run(true)} disabled={running}>Write it again</Button></div>
    </Section>
  )
}

function PortfolioSummary({ milestones }) {
  const { token } = useAuth()
  const state = useReport(useCallback((regenerate) => getPortfolioNarrative(token, regenerate), [token]))
  return (
    <>
      <ReportState state={state} what="your summary" title="Reading your projects" />
      {state.report && <Summary state={state} />}
      {milestones.length > 0 && (
        <Section title="Lately">
          <ul className="sec-rows">
            {milestones.map((item) => <ExpandRow key={item.label} title={item.label} facts={formatDate(item.occurred_at)} />)}
          </ul>
        </Section>
      )}
    </>
  )
}

export default PortfolioSummary

import AiChip from '../common/AiChip'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import Section from '../common/Section'
import { plainFact, SOURCES } from './identityText'

function Sources({ sources }) {
  return (
    <div className="sec-group">
      <h3>Based on</h3>
      <ul className="sec-actions">
        {Object.entries(SOURCES).filter(([key]) => sources[key]).map(([key, label]) => {
          const { connected, is_stale: stale, age_days: age } = sources[key]
          const [tone, text] = !connected ? ['neutral', 'none yet'] : stale ? ['warning', `${age} days old`] : ['success', 'up to date']
          return <li key={key}><Chip tone={tone}>{label}: {text}</Chip></li>
        })}
      </ul>
    </div>
  )
}

// Statements, each with the fact it rests on.
function Claims({ title, claims, empty }) {
  return (
    <Section title={title}>
      {!claims?.length && <p className="sec-note">{empty}</p>}
      {claims?.length > 0 && (
        <ul className="sec-stack">
          {claims.map((claim) => (
            <li key={claim.statement}>
              <p>{claim.statement}</p>
              {plainFact(claim.grounded_in) && <p className="sec-note">{claim.grounded_in}</p>}
            </li>
          ))}
        </ul>
      )}
    </Section>
  )
}

function SummaryTab({ identity, onWrong }) {
  const { facts, narrative } = identity
  return (
    <>
      <Section title={narrative.headline || 'Your engineering identity'} side={<AiChip degraded={identity.analysis_degraded} />}>
        <p>{narrative.summary}</p>
        {narrative.recommended_focus && (
          <div className="sec-group"><h3>What to do next</h3><p>{narrative.recommended_focus}</p></div>
        )}
        <Sources sources={facts.source_freshness} />
        {narrative.freshness_note && <p className="sec-note">{narrative.freshness_note}</p>}
        {!identity.is_invalidated && (
          <div><Button type="button" variant="outline" size="sm" onClick={onWrong}>This is wrong</Button></div>
        )}
      </Section>
      <div className="sec-columns">
        <Claims title="What stands out" claims={narrative.strongest_signals} empty="Nothing stands out yet." />
        <Claims title="What is missing" claims={narrative.biggest_gaps} empty="No clear gaps found." />
      </div>
      <Section title="Role fit" note="How well your evidence suits five kinds of role. Open one to see why.">
        {facts.role_fit.length === 0 && (
          <p>No ratings yet. They need some skills with evidence. If you have those, refresh to try again.</p>
        )}
        <ul className="sec-rows">
          {[...facts.role_fit].sort((a, b) => b.rating - a.rating).map((fit) => (
            <ExpandRow
              key={fit.role}
              title={fit.role}
              end={(
                <Chip tone={fit.rating >= 4 ? 'success' : 'neutral'}>{fit.rating} of 5</Chip>
              )}
            >
              {fit.rationale && <p>{fit.rationale}</p>}
            </ExpandRow>
          ))}
        </ul>
      </Section>
    </>
  )
}

export default SummaryTab

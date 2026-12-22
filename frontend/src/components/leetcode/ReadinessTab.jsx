import { useState } from 'react'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import ItemList from '../common/ItemList'
import Meter from '../common/Meter'
import Section from '../common/Section'
import { computeReadinessTracks } from '../../utils/interviewReadiness'

const SHOWN = 8

function Rows({ items }) {
  return (
    <ul className="sec-rows">
      {items.map(({ name, percent, weakest }) => (
        <ExpandRow
          key={name}
          title={name}
          facts={weakest.length > 0 && `Weakest: ${weakest.slice(0, 3).join(', ')}`}
          end={<><Meter value={percent} label={`${name}: estimated readiness`} /><span>{percent}%</span></>}
        />
      ))}
    </ul>
  )
}

function Companies({ companies }) {
  const [all, setAll] = useState(false)
  const sorted = [...companies].sort((a, b) => b.readiness_pct - a.readiness_pct)
    .map((c) => ({ name: c.company, percent: c.readiness_pct, weakest: c.weak_topics }))
  return (
    <Section title="Companies" note="Your topics, weighed by what each company is known to ask. Best first.">
      <Rows items={all ? sorted : sorted.slice(0, SHOWN)} />
      {sorted.length > SHOWN && (
        <div>
          <Button variant="outline" size="sm" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `View all ${sorted.length}`}</Button>
        </div>
      )}
    </Section>
  )
}

function Claims({ claims }) {
  const { claims_found: found, mismatches, opportunities } = claims
  return (
    <Section
      title="What your resume says"
      side={mismatches.length > 0
        ? <Chip tone="warning">{mismatches.length} not backed by practice</Chip>
        : found.length > 0 && <Chip tone="success">Backed by your practice</Chip>}
    >
      {found.length === 0 && <p>Your resume doesn&apos;t mention problem solving.</p>}
      <ItemList title="Mentioned" items={found} tags />
      <ItemList title="Not backed by what you solved" items={mismatches} />
      <ItemList title="Worth adding" items={opportunities} />
    </Section>
  )
}

function ReadinessTab({ topics, contests, companies, claims }) {
  return (
    <>
      <p className="sec-note">These are estimates from the topics you have solved, not a prediction of any interview.</p>
      <Section title="Kinds of interview">
        <Rows items={computeReadinessTracks(topics).map((t) => ({ name: t.label, percent: t.percentage, weakest: t.weakTopics }))} />
        <p className="sec-note">
          {contests >= 5
            ? `You have taken part in ${contests} contests, enough practice under time pressure.`
            : `You have taken part in ${contests} contest${contests === 1 ? '' : 's'}. Five or more is good practice under time pressure.`}
        </p>
      </Section>
      {companies.length > 0 && <Companies companies={companies} />}
      {claims && <Claims claims={claims} />}
    </>
  )
}

export default ReadinessTab

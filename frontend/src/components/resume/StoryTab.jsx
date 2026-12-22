import { useState } from 'react'
import { getResumeCoherence } from '../../api/resume'
import { useAuth } from '../../contexts/AuthContext'
import Button from '../common/Button'
import Chip from '../common/Chip'
import ErrorMessage from '../common/ErrorMessage'
import ExpandRow from '../common/ExpandRow'
import Field from '../common/Field'
import ItemList from '../common/ItemList'
import Meter from '../common/Meter'
import Section from '../common/Section'
import Working from '../common/Working'
import { withoutIds } from './resumeText'

function Story({ report }) {
  const { facts = {}, narrative = {}, dilution = {} } = report
  const shares = Object.entries(facts.category_distribution ?? {}).sort((a, b) => b[1] - a[1])
  return (
    <>
      <Section
        title={narrative.argued_role ? `It reads like: ${narrative.argued_role}` : 'What it says'}
        side={report.analysis_degraded
          ? <Chip tone="warning">Simplified: the AI didn&apos;t answer</Chip>
          : <Chip tone="ai">Written by AI</Chip>}
      >
        {facts.target_role_alignment_pct != null && (
          <p>{Math.round(facts.target_role_alignment_pct)}% of it supports {facts.target_role}.</p>
        )}
        {narrative.positioning_statement && <p>{withoutIds(narrative.positioning_statement)}</p>}
        <ItemList title="Supports the story" items={narrative.strengths_for_this_story?.map(withoutIds)} />
        <ItemList title="Weakens it" items={narrative.weakens_the_story?.map(withoutIds)} />
        {narrative.recommendation && <div className="sec-group"><h3>What to do</h3><p>{withoutIds(narrative.recommendation)}</p></div>}
      </Section>
      {shares.length > 0 && (
        <Section title="Where your lines point">
          <ul className="sec-rows">
            {shares.map(([category, percent]) => (
              <ExpandRow
                key={category}
                title={category}
                end={<><Meter value={percent} label={`${category}: share of your resume`} /><span>{Math.round(percent)}%</span></>}
              />
            ))}
          </ul>
        </Section>
      )}
      {(facts.off_narrative_bullets?.length > 0 || dilution.weak_bullets?.length > 0) && (
        <Section title="Lines to rethink">
          <ItemList
            title="Off the main story"
            items={facts.off_narrative_bullets?.map((bullet) => `${bullet.source_label} (${bullet.categories.join(', ')})`)}
          />
          {dilution.weak_bullets?.length > 0 && <p>{dilution.recommendation}</p>}
        </Section>
      )}
    </>
  )
}

function StoryTab() {
  const { token } = useAuth()
  const [role, setRole] = useState('')
  const [report, setReport] = useState(null)
  const [running, setRunning] = useState(false)
  const [error, setError] = useState('')

  async function run(event) {
    event?.preventDefault()
    setRunning(true)
    setError('')
    try {
      // The first run may use the saved answer; running again asks for a new one.
      setReport(await getResumeCoherence(token, role.trim() || null, Boolean(report)))
    } catch (err) {
      setError(`Something went wrong reading your resume's story. ${err.message}`)
    } finally {
      setRunning(false)
    }
  }

  return (
    <>
      <Section title="The story your resume tells" note="Which role the whole resume argues for, and what works against it.">
        <form className="field-row" style={{ alignItems: 'end' }} onSubmit={run}>
          <Field label="Role you want" optional>
            <input placeholder="Backend Engineer" value={role} onChange={(event) => setRole(event.target.value)} />
          </Field>
          <Button type="submit" variant={report ? 'outline' : 'primary'} disabled={running}>{report ? 'Run again' : 'Analyse'}</Button>
        </form>
      </Section>
      {running && <Working title="Reading your resume's story" />}
      <ErrorMessage onRetry={run}>{error}</ErrorMessage>
      {report && <Story report={report} />}
    </>
  )
}

export default StoryTab

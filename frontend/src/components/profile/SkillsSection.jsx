import { useCallback, useRef, useState } from 'react'
import Button from '../common/Button'
import Card from '../common/Card'
import Chip from '../common/Chip'
import ErrorMessage from '../common/ErrorMessage'
import { skillName } from '../common/skillName'
import useDismiss from '../common/useDismiss'
import { HiddenItems, SourceBadges } from './evidence/ReviewControls'

const GROUPS = [
  { label: 'high', title: 'High confidence', tone: 'success' },
  { label: 'medium', title: 'Medium confidence', tone: 'neutral' },
  { label: 'low', title: 'Low confidence', tone: 'warning' },
]

function ConfidenceHelp() {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)
  const close = useCallback(() => setOpen(false), [])
  useDismiss(open, close, ref)

  return (
    <div className="prof-help" ref={ref}>
      <button type="button" className="prof-link" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        How confidence works
      </button>
      {open && (
        <div className="prof-help__panel">
          <p>Confidence comes from where a skill appears. Projects, GitHub repositories and roles count most; LinkedIn, certificates and LeetCode practice count less, except that sustained practice can show data structures and algorithms.</p>
          <p>Older evidence counts for less, and two or more kinds of source add a little. In a job match, low confidence counts as missing and medium as partial.</p>
        </div>
      )}
    </div>
  )
}

function Skill({ skill, tone, from, busy, onHide }) {
  const [open, setOpen] = useState(false)
  const name = skillName(skill.skill)
  const level = skill.label.charAt(0).toUpperCase() + skill.label.slice(1)

  return (
    <li className="prof-skill">
      <h4>{name}</h4>
      <SourceBadges sources={from} />
      <span className="prof-skill__side">
        <Chip tone={tone}>{level} confidence</Chip>
        <Button type="button" variant="ghost" size="sm" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          {skill.sources.length} source{skill.sources.length === 1 ? '' : 's'}
        </Button>
        <Button type="button" variant="ghost" size="sm" aria-label={`Hide ${name}`} disabled={busy} onClick={onHide}>
          Hide
        </Button>
      </span>
      {open && (
        <ul className="prof-skill__details">
          {skill.sources.map((line) => <li key={line}>{line}</li>)}
          {skill.confidence_flags.map((flag) => <li key={flag} className="prof-skill__warning">{flag}</li>)}
        </ul>
      )}
    </li>
  )
}

// `skills` are those the filters let through, each with `from`, its kinds of
// source. `hidden` are listed to be restored, opened out if `showHidden`.
function SkillsSection({ skills, hidden, showHidden, onSetHidden }) {
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')

  async function setHidden(name, value) {
    setBusy(name)
    setError('')
    try {
      await onSetHidden(name, value)
    } catch (err) {
      setError(err.message || 'That change could not be saved.')
    } finally {
      setBusy(null)
    }
  }

  const restorable = hidden.map((skill) => ({ ...skill, id: skill.skill }))
  const restore = (skill) => setHidden(skill.skill, false)
  const count = (showHidden ? hidden : skills).length

  return (
    <Card as="section" className="prof-card">
      <div className="prof-card__head">
        <h2>Skills</h2>
        <span className="prof-note">{count} {showHidden ? 'hidden ' : ''}skill{count === 1 ? '' : 's'}</span>
      </div>
      {!showHidden && <ConfidenceHelp />}
      {skills.some((skill) => skill.label === 'low') && (
        <p className="prof-note">
          Low-confidence skills need more evidence: add outcomes, a project or another source.
        </p>
      )}
      <ErrorMessage>{error}</ErrorMessage>
      {skills.length === 0 && !showHidden && (
        <p className="prof-note">No skills yet. Upload a resume or connect a source.</p>
      )}
      {GROUPS.map((group) => {
        const rows = skills.filter((skill) => skill.label === group.label)
        if (!rows.length) return null
        return (
          <div key={group.label}>
            <h3 className="prof-group">{group.title}</h3>
            <ul className="prof-list">
              {rows.map((skill) => (
                <Skill
                  key={skill.skill}
                  skill={skill}
                  tone={group.tone}
                  from={skill.from}
                  busy={busy === skill.skill}
                  onHide={() => setHidden(skill.skill, true)}
                />
              ))}
            </ul>
          </div>
        )
      })}
      {showHidden ? (
        <ul className="prof-list">
          {restorable.map((skill) => (
            <li key={skill.skill} className="prof-skill">
              <h4>{skillName(skill.skill)}</h4>
              <span className="prof-skill__side">
                <Chip>Hidden</Chip>
                <Button type="button" variant="outline" size="sm" disabled={busy === skill.skill} onClick={() => restore(skill)}>
                  Restore
                </Button>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <HiddenItems
          label="skill"
          items={restorable}
          nameOf={(skill) => skillName(skill.skill)}
          busyId={busy}
          onRestore={restore}
        />
      )}
    </Card>
  )
}

export default SkillsSection

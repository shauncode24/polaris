import { useState } from 'react'
import { useAuth } from '../../contexts/AuthContext'
import { useEvidence } from '../../hooks/useEvidence'
import Button from '../common/Button'
import Card from '../common/Card'
import ErrorMessage from '../common/ErrorMessage'
import Loading from '../common/Loading'
import LoadError from '../common/LoadError'
import { EDUCATION_FIELDS, EXPERIENCE_FIELDS, PROJECT_FIELDS } from '../profile/evidence/fields'
import { EditForm, HiddenItems, ReviewActions, SourceBadges } from '../profile/evidence/ReviewControls'
import { useReviewActions } from '../profile/evidence/useReviewActions'
import Chip from '../common/Chip'
import OnboardingFrame from './OnboardingFrame'

const years = (item) => {
  if (!item.start_year && !item.end_year) return ''
  return `${item.start_year || ''} to ${item.end_year || 'present'}`
}
const join = (...parts) => parts.filter(Boolean).join(' · ')

// How each kind of item reads in a row, and what its edit form starts with.
const SECTIONS = [
  {
    kind: 'experiences', title: 'Experience', fields: EXPERIENCE_FIELDS,
    empty: 'No experience found.',
    name: (e) => e.title || 'Role',
    detail: (e) => join(e.company, years(e), (e.skills_used || []).slice(0, 6).join(', ')),
    initial: (e) => ({ role: e.title, company: e.company, stack: e.skills_used, bullets: e.bullets }),
  },
  {
    kind: 'projects', title: 'Projects', fields: PROJECT_FIELDS,
    empty: 'No projects found.',
    name: (p) => p.name || 'Project',
    detail: (p) => join(p.description, (p.skills_used || []).slice(0, 6).join(', ')),
    initial: (p) => ({ name: p.name, description: p.description, stack: p.skills_used }),
  },
  {
    kind: 'education', title: 'Education', fields: EDUCATION_FIELDS,
    empty: 'No education found.',
    name: (e) => join(e.degree, e.field_of_study) || e.institution || 'Education',
    detail: (e) => join(e.degree || e.field_of_study ? e.institution : '', years(e)),
    // Every field of the form: one left out would be saved as empty.
    initial: (e) => ({
      institution: e.institution, degree: e.degree, field_of_study: e.field_of_study,
      graduation_year: e.graduation_year,
    }),
  },
]

function state(item) {
  if (item.review_state === 'auto') return <Chip tone="warning">To review</Chip>
  return <Chip tone="success">{item.review_state === 'edited' ? 'Edited by you' : 'Confirmed'}</Chip>
}

function Section({ section, items = [], onReview, children }) {
  const ctl = useReviewActions(section.kind, onReview)
  const visible = items.filter((item) => !item.is_hidden)
  const hidden = items.filter((item) => item.is_hidden)

  return (
    <Card as="section" className="onb-card">
      <div className="onb-card__title"><h2>{section.title} · {visible.length}</h2></div>
      {children}
      <ErrorMessage>{ctl.editingId === null && ctl.error}</ErrorMessage>
      {visible.length === 0 ? (
        <p className="onb-hint">{section.empty}</p>
      ) : (
        <ul className="onb-list">
          {visible.map((item) => (
            <li key={item.id} className="onb-item">
              <div className="onb-item__text">
                <span className="onb-item__title">{section.name(item)}</span>
                <span className="onb-item__detail">{section.detail(item)}</span>
                <span className="onb-actions"><SourceBadges sources={item.sources} />{state(item)}</span>
              </div>
              {ctl.editingId === item.id ? (
                <EditForm
                  fields={section.fields}
                  initial={section.initial(item)}
                  saving={ctl.busyId === item.id}
                  error={ctl.error}
                  onSave={(fields) => ctl.run(item.id, 'edit', fields)}
                  onCancel={() => { ctl.setEditingId(null); ctl.setError('') }}
                />
              ) : (
                <ReviewActions
                  item={item}
                  busy={ctl.busyId === item.id}
                  onConfirm={() => ctl.run(item.id, 'confirm')}
                  onEdit={() => { ctl.setError(''); ctl.setEditingId(item.id) }}
                  onHide={() => ctl.run(item.id, 'hide')}
                />
              )}
            </li>
          ))}
        </ul>
      )}
      <HiddenItems
        label="item"
        items={hidden}
        nameOf={section.name}
        busyId={ctl.busyId}
        onRestore={(item) => ctl.run(item.id, 'unhide')}
      />
    </Card>
  )
}

// Projects on a resume that may be a synced repository: the user decides.
function Matches({ links = [], onLink, onDismiss }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function decide(action) {
    setBusy(true)
    setError('')
    try {
      await action()
    } catch (err) {
      setError(err.message || "That change couldn't be saved.")
    } finally {
      setBusy(false)
    }
  }

  if (links.length === 0) return null
  return (
    <>
      <p className="onb-hint">Possible GitHub matches: are these the same project?</p>
      <ErrorMessage>{error}</ErrorMessage>
      {links.map((link) => (
        <div key={link.project_id} className="onb-match-link">
          <span><strong>{link.project_name}</strong> may be the repository <strong>{link.candidate_repo}</strong></span>
          <span className="onb-actions">
            <Button type="button" size="sm" disabled={busy}
              onClick={() => decide(() => onLink(link.project_id, link.candidate_repo))}>Link them</Button>
            <Button type="button" variant="outline" size="sm" disabled={busy}
              onClick={() => decide(() => onDismiss(link.project_id))}>Not the same</Button>
          </span>
        </div>
      ))}
    </>
  )
}

// Skills can only be hidden or restored.
function Skills({ skills = [], onSetHidden }) {
  const [busy, setBusy] = useState(null)
  const [error, setError] = useState('')
  const visible = skills.filter((skill) => !skill.is_hidden)
  const hidden = skills.filter((skill) => skill.is_hidden).map((skill) => ({ ...skill, id: skill.skill }))

  async function setHidden(name, value) {
    setBusy(name)
    setError('')
    try {
      await onSetHidden(name, value)
    } catch (err) {
      setError(err.message || "That change couldn't be saved.")
    } finally {
      setBusy(null)
    }
  }

  return (
    <Card as="section" className="onb-card onb-skills">
      <div className="onb-card__title"><h2>Skills · {visible.length}</h2></div>
      <ErrorMessage>{error}</ErrorMessage>
      {visible.length === 0 && <p className="onb-hint">No skills found.</p>}
      <ul className="onb-chips">
        {visible.map((skill) => (
          <li key={skill.skill} className="onb-skill">
            {skill.skill}
            <button type="button" aria-label={`Hide ${skill.skill}`} disabled={busy === skill.skill}
              onClick={() => setHidden(skill.skill, true)}>Hide</button>
          </li>
        ))}
      </ul>
      <HiddenItems
        label="skill"
        items={hidden}
        nameOf={(skill) => skill.skill}
        busyId={busy}
        onRestore={(skill) => setHidden(skill.skill, false)}
      />
    </Card>
  )
}

function ReviewStep({ frame, onBack, onContinue }) {
  const { user } = useAuth()
  const { evidence, loading, loadError, load, review, setSkillHidden, linkProject, dismissLink } = useEvidence()

  const unreviewed = evidence
    ? SECTIONS.flatMap((section) => evidence[section.kind] || [])
      .filter((item) => !item.is_hidden && item.review_state === 'auto').length
      + (evidence.pending_repo_links?.length || 0)
    : null
  const status = unreviewed === null ? ''
    : unreviewed === 0 ? 'nothing left to check'
      : `${unreviewed} item${unreviewed === 1 ? '' : 's'} to check`

  return (
    <OnboardingFrame
      {...frame}
      onBack={onBack}
      title="Review your profile"
      lead="Check what we found. Confirm what is right, edit what is off and hide anything you do not want used."
      status={status}
      actions={<Button type="button" onClick={onContinue}>Continue</Button>}
    >
      <Card as="section" className="onb-card">
        <div className="onb-card__title"><h2>Contact details</h2></div>
        <p className="onb-hint">{join([user?.first_name, user?.last_name].filter(Boolean).join(' '), user?.email)}</p>
      </Card>

      {loading && !evidence ? (
        <Loading what="your profile" />
      ) : !evidence ? (
        <LoadError what="your profile" reason={loadError} onRetry={load} />
      ) : (
        <>
          <ErrorMessage onRetry={load}>{loadError && `Couldn't refresh your profile. ${loadError}`}</ErrorMessage>
          {SECTIONS.map((section) => (
            <Section key={section.kind} section={section} items={evidence[section.kind]} onReview={review}>
              {section.kind === 'projects' && (
                <Matches links={evidence.pending_repo_links} onLink={linkProject} onDismiss={dismissLink} />
              )}
            </Section>
          ))}
          <Skills skills={evidence.skills} onSetHidden={setSkillHidden} />
        </>
      )}
    </OnboardingFrame>
  )
}

export default ReviewStep

import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../common/Button'
import Card from '../common/Card'
import ErrorMessage from '../common/ErrorMessage'
import { projectLink } from '../projects/projectText'
import { EditForm, ReviewActions, ReviewBadge, SourceBadges } from './evidence/ReviewControls'
import { useReviewActions } from './evidence/useReviewActions'

const SHOWN = 6

function Technologies({ names = [] }) {
  const [all, setAll] = useState(false)
  if (!names.length) return null
  const rest = names.length - SHOWN
  return (
    <ul className="prof-tags" aria-label="Technologies">
      {(all ? names : names.slice(0, SHOWN)).map((name) => <li key={name}>{name}</li>)}
      {rest > 0 && (
        <li>
          <button type="button" className="prof-link" aria-expanded={all} onClick={() => setAll((v) => !v)}>
            {all ? 'Show fewer' : `+${rest} more`}
          </button>
        </li>
      )}
    </ul>
  )
}

function Entry({ section, item, ctl }) {
  const editing = ctl.editingId === item.id
  const busy = ctl.busyId === item.id
  const line = section.line(item)
  const description = section.description?.(item)
  const bullets = section.bullets?.(item) || []

  return (
    <li className="prof-entry">
      <div className="prof-entry__text">
        <h3 className={section.kind === 'projects' ? 'prof-entry__project' : undefined}>{section.name(item)}</h3>
        {line && <p className="prof-note">{line}</p>}
        {!editing && (
          <>
            {description && <p className="prof-entry__body">{description}</p>}
            {bullets.length > 0 && (
              <ul className="prof-entry__bullets">
                {bullets.map((bullet, index) => <li key={index}>{bullet}</li>)}
              </ul>
            )}
            <Technologies names={item.skills_used} />
          </>
        )}
      </div>
      <div className="prof-entry__side">
        <SourceBadges sources={item.sources} />
        <ReviewBadge item={item} />
        {!editing && (
          <>
            {section.kind === 'projects' && !item.is_hidden && (
              <Button as={Link} to={projectLink(item.id)} variant="ghost" size="sm">Open details</Button>
            )}
            <ReviewActions
              item={item}
              busy={busy}
              onConfirm={() => ctl.run(item.id, 'confirm')}
              onEdit={() => { ctl.setError(''); ctl.setEditingId(item.id) }}
              onHide={() => ctl.run(item.id, 'hide')}
              onRestore={() => ctl.run(item.id, 'unhide')}
            />
          </>
        )}
      </div>
      {editing && (
        <EditForm
          fields={section.fields}
          initial={section.initial(item)}
          saving={busy}
          error={ctl.error}
          onSave={(fields) => ctl.run(item.id, 'edit', fields)}
          onCancel={() => { ctl.setEditingId(null); ctl.setError('') }}
        />
      )}
    </li>
  )
}

// One kind of entry. `items` are those the filters let through, hidden last.
function EntrySection({ section, items, onReview, children }) {
  const ctl = useReviewActions(section.kind, onReview)
  const visible = items.filter((item) => !item.is_hidden).length

  return (
    <Card as="section" className="prof-card">
      <div className="prof-card__head">
        <h2>{section.title}</h2>
        <span className="prof-note">{visible} {section.noun[visible === 1 ? 0 : 1]}</span>
      </div>
      {children}
      <ErrorMessage>{ctl.editingId === null && ctl.error}</ErrorMessage>
      {items.length === 0 ? (
        !children && <p className="prof-note">{section.empty}</p>
      ) : (
        <ul className="prof-list">
          {items.map((item) => <Entry key={item.id} section={section} item={item} ctl={ctl} />)}
        </ul>
      )}
    </Card>
  )
}

export default EntrySection

import { useState } from 'react'
import { formatDate } from '../../utils/formatDate'
import { ConfirmDialog } from '../common/Dialog'
import IconButton from '../common/IconButton'
import LoadError from '../common/LoadError'
import Loading from '../common/Loading'
import Section from '../common/Section'
import ShowMore from '../common/ShowMore'
import { jobName } from '../jobs/jobText'

function Sessions({ sessions, error, onRetry, activeId, onOpen, onDelete }) {
  const [deleting, setDeleting] = useState(null)
  return (
    <Section title="Past sessions">
      {error && <LoadError compact what="your past sessions" reason={error} onRetry={onRetry} />}
      {!sessions && !error && <Loading compact what="your past sessions" />}
      {sessions?.length === 0 && <p className="sec-note">Your first practice session will show up here.</p>}
      {sessions?.length > 0 && (
        <ShowMore items={sessions} limit={6}>
          {(shown) => (
            <ul className="sec-rows">
              {shown.map((session) => (
                <li key={session.session_id} className="coach-session">
                  <button type="button" aria-current={session.session_id === activeId || undefined} onClick={() => onOpen(session.session_id)}>
                    <strong>{session.question}</strong>
                    <span className="sec-note">
                      {[session.target_role && jobName({ role: session.target_role, company: session.target_company }), formatDate(session.created_at)]
                        .filter(Boolean).join(' · ')}
                    </span>
                  </button>
                  <IconButton label={`Delete session: ${session.question}`} onClick={() => setDeleting(session)}>×</IconButton>
                </li>
              ))}
            </ul>
          )}
        </ShowMore>
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete this session?"
          confirmLabel="Delete session"
          busyLabel="Deleting…"
          onConfirm={() => onDelete(deleting.session_id)}
          onClose={() => setDeleting(null)}
        >
          Its questions and answers are removed. This can&apos;t be undone.
        </ConfirmDialog>
      )}
    </Section>
  )
}

export default Sessions

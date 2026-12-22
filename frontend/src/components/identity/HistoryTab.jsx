import { useCallback } from 'react'
import { getIdentityHistory } from '../../api/identity'
import { useAuth } from '../../contexts/AuthContext'
import { useLoad } from '../../hooks/useLoad'
import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import LoadError from '../common/LoadError'
import Loading from '../common/Loading'
import Section from '../common/Section'
import { reasonOf } from './identityText'

const LIMIT = 30
const when = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })

function HistoryTab() {
  const { token } = useAuth()
  const { data, error, reload } = useLoad(useCallback(() => getIdentityHistory(token, LIMIT), [token]))
  if (error) return <LoadError what="your history" reason={error} onRetry={reload} />
  if (!data) return <Loading what="your history" />
  return (
    <Section title="How your headline has changed" note={`Newest first${data.length === LIMIT ? `, the latest ${LIMIT}` : ''}.`}>
      <ul className="sec-rows">
        {data.map((entry) => (
          <ExpandRow
            key={entry.id}
            title={entry.narrative.headline || 'No headline'}
            facts={when(entry.generated_at)}
            end={entry.is_invalidated && <Chip tone="warning">Marked wrong</Chip>}
          >
            <p className="sec-note">{reasonOf(entry.source_event)}</p>
            {entry.is_invalidated && entry.invalidated_reason && <p>You said: {entry.invalidated_reason}</p>}
            <p>{entry.narrative.summary}</p>
          </ExpandRow>
        ))}
      </ul>
    </Section>
  )
}

export default HistoryTab

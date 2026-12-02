import Card from '../common/Card'
import Chip from '../common/Chip'
import './onboarding.css'

// One source, in the setup and on My profile. `connected` is the word for done.
// Until then the card says `missing`, or else whether the source is needed.
function SourceCard({ title, connected, missing, required = false, aside, hint, children }) {
  const wanted = missing || (required ? 'Required' : 'Optional')
  return (
    <Card as="section" className="onb-card" aria-label={title}>
      <div className="onb-card__head">
        <div className="onb-card__title">
          <h2>{title}</h2>
          {connected
            ? <Chip tone="success">{connected}</Chip>
            : <Chip tone={missing || required ? 'warning' : 'neutral'}>{wanted}</Chip>}
        </div>
        {aside && <span className="onb-card__aside">{aside}</span>}
      </div>
      {hint && <p className="onb-hint">{hint}</p>}
      {children}
    </Card>
  )
}

export default SourceCard

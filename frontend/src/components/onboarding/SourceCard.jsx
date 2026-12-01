import Card from '../common/Card'
import Chip from '../common/Chip'

// One source on the "Connect your sources" screen. `connected` is the word for
// done; until then the card says whether the source is needed.
function SourceCard({ title, connected, required = false, aside, hint, children }) {
  return (
    <Card as="section" className="onb-card" aria-label={title}>
      <div className="onb-card__head">
        <div className="onb-card__title">
          <h2>{title}</h2>
          {connected
            ? <Chip tone="success">{connected}</Chip>
            : <Chip tone={required ? 'warning' : 'neutral'}>{required ? 'Required' : 'Optional'}</Chip>}
        </div>
        {aside && <span className="onb-card__aside">{aside}</span>}
      </div>
      {hint && <p className="onb-hint">{hint}</p>}
      {children}
    </Card>
  )
}

export default SourceCard

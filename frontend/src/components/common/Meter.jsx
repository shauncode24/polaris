import './Meter.css'

// How much of something is done or matched, from 0 to 100. `label` names it for
// screen readers; the number itself belongs in the text beside it.
function Meter({ value, label, tone = 'accent' }) {
  const width = Math.min(100, Math.max(0, value || 0))
  return (
    <div
      className={`meter meter--${tone}`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(width)}
    >
      <i style={{ width: `${width}%` }} />
    </div>
  )
}

export default Meter

import Button from './Button'
import './States.css'

// Stands in for a section that couldn't be loaded; the rest of the page stays
// usable. `what` completes "Couldn't load …".
function LoadError({ what, reason, onRetry, compact = false }) {
  return (
    <div className={`load-error ${compact ? 'load-error--compact' : ''}`} role="alert">
      <p className="load-error__title">Couldn&apos;t load {what}.</p>
      {reason && <p className="load-error__reason">{reason}</p>}
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>Try again</Button>
    </div>
  )
}

export default LoadError

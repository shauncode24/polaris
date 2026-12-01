import { Link } from 'react-router-dom'
import Button from './Button'
import './States.css'

// Says why there is nothing here and offers one action: `onCta` for a button,
// `ctaTo` for a link to another page. `compact` is for use inside a card.
function EmptyState({ title, message, ctaLabel, onCta, ctaTo, disabled, compact = false }) {
  const variant = compact ? 'outline' : 'primary'
  return (
    <div className={`empty-state ${compact ? 'empty-state--compact' : ''}`}>
      <span className="empty-state__icon" aria-hidden="true">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M4 13l2.5-8h11L20 13v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z" />
          <path d="M4 13h5a3 3 0 0 0 6 0h5" />
        </svg>
      </span>
      {title && <h2 className="empty-state__title">{title}</h2>}
      <p className="empty-state__message">{message}</p>
      {ctaTo && <Button as={Link} to={ctaTo} variant={variant} size="sm">{ctaLabel}</Button>}
      {onCta && (
        <Button type="button" variant={variant} size="sm" onClick={onCta} disabled={disabled}>{ctaLabel}</Button>
      )}
    </div>
  )
}

export default EmptyState

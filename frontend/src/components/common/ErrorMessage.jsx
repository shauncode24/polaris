import Button from './Button'
import './States.css'

// A failed action, shown beside what started it. Nothing without a message.
function ErrorMessage({ children, onRetry, retryLabel = 'Try again' }) {
  if (!children) return null
  return (
    <div className="error-message" role="alert">
      <p>{children}</p>
      {onRetry && <Button type="button" variant="outline" size="sm" onClick={onRetry}>{retryLabel}</Button>}
    </div>
  )
}

export default ErrorMessage

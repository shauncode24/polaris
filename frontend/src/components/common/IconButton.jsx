import './IconButton.css'

// A button that shows only an icon. `label` is its accessible name and tooltip.
function IconButton({ label, className = '', children, ...rest }) {
  return (
    <button type="button" className={`icon-btn ${className}`.trim()} aria-label={label} title={label} {...rest}>
      {children}
    </button>
  )
}

export default IconButton

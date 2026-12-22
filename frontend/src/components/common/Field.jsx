import './Field.css'

// A labelled form control. `children` is the input, select or textarea.
function Field({ label, optional = false, hint, className = '', children }) {
  return (
    <label className={`field ${className}`.trim()}>
      <span>{label}{optional && <small> (optional)</small>}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  )
}

export default Field

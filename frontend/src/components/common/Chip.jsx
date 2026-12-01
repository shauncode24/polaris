import './Chip.css'

// A mark beside the colour, so the meaning doesn't rest on colour alone.
const MARKS = { neutral: '•', success: '✓', warning: '!', ai: '✦' }

function Chip({ tone = 'neutral', children }) {
  return (
    <span className={`status-chip status-chip--${tone}`}>
      <span aria-hidden="true">{MARKS[tone]}</span>
      {children}
    </span>
  )
}

export default Chip

import './States.css'

function Lines() {
  return (
    <>
      <span className="loading__line" aria-hidden="true" />
      <span className="loading__line" aria-hidden="true" />
      <span className="loading__line" aria-hidden="true" />
    </>
  )
}

// Placeholder blocks for content being loaded for the first time. `what` is
// read to screen readers; `compact` is for use inside a card or panel.
function Loading({ what = 'this page', compact = false }) {
  return (
    <div className={`loading ${compact ? 'loading--compact' : ''}`} role="status">
      <span className="visually-hidden">Loading {what}…</span>
      {compact ? <Lines /> : [0, 1].map((n) => <div key={n} className="loading__block"><Lines /></div>)}
    </div>
  )
}

export default Loading

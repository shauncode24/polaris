import './Section.css'

// One row of a `.sec-rows` list; with `children`, it opens to show them.
function ExpandRow({ start, title, facts, end, children }) {
  const row = (
    <>
      {start}
      <span className="sec-row__title">{title}</span>
      {facts && <span className="sec-note">{facts}</span>}
      {end}
    </>
  )
  return (
    <li>
      {children
        ? <details className="sec-row"><summary>{row}</summary><div className="sec-row__more">{children}</div></details>
        : <div className="sec-row sec-row--plain">{row}</div>}
    </li>
  )
}

export default ExpandRow

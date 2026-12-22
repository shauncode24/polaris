import Card from './Card'
import './Section.css'

// A card with a heading: most pages are a column of these. `side` sits at the
// right of the heading.
function Section({ title, note, side, className = '', children, ...rest }) {
  return (
    <Card as="section" className={`sec ${className}`.trim()} {...rest}>
      <div className="sec__head"><h2>{title}</h2>{side}</div>
      {note && <p className="sec-note">{note}</p>}
      {children}
    </Card>
  )
}

export default Section

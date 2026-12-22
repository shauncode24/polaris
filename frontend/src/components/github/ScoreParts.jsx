import Meter from '../common/Meter'
import './ScoreParts.css'

// What a score is made of. `parts` is [[label, points, out of], …].
function ScoreParts({ of, parts }) {
  return (
    <ul className="score-parts">
      {parts.map(([label, points, most]) => (
        <li key={label}>
          <span>{label}</span>
          <Meter value={(100 * points) / most} label={`${of}: ${label}`} />
          <span className="sec-note">{points} of {most}</span>
        </li>
      ))}
    </ul>
  )
}

export default ScoreParts

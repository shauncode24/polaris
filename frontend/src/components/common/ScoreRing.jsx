import './ScoreRing.css'

const RADIUS = 34
const LENGTH = 2 * Math.PI * RADIUS

// A score out of 100 as a ring around the number. `label` names it.
function ScoreRing({ value, label }) {
  const score = Math.round(value)
  return (
    <svg className="score-ring" width="88" height="88" viewBox="0 0 80 80" role="img" aria-label={`${label}: ${score} out of 100`}>
      <circle className="score-ring__track" cx="40" cy="40" r={RADIUS} />
      <circle
        className="score-ring__value"
        cx="40"
        cy="40"
        r={RADIUS}
        strokeDasharray={`${(Math.min(100, Math.max(0, score)) / 100) * LENGTH} ${LENGTH}`}
        transform="rotate(-90 40 40)"
      />
      <text className="score-ring__number" x="40" y="40" textAnchor="middle" dominantBaseline="central">{score}</text>
    </svg>
  )
}

export default ScoreRing

import Card from '../common/Card'
import Chip from '../common/Chip'

function Status({ done }) {
  if (done === null) return <Chip>Couldn&apos;t check</Chip>
  return done ? <Chip tone="success">Done</Chip> : <Chip tone="warning">To do</Chip>
}

// "Finish setting up", shown on Home until everything is there.
function SetupCard({ items }) {
  const done = items.filter((item) => item.done).length
  return (
    <Card as="section" className="home-panel">
      <div className="home-panel__head">
        <h2>Finish setting up</h2>
        <span className="home-note">{done} of {items.length} done</span>
      </div>
      <div
        className="home-bar"
        role="progressbar"
        aria-label="Setup progress"
        aria-valuenow={done}
        aria-valuemin={0}
        aria-valuemax={items.length}
      >
        <i style={{ width: `${(done / items.length) * 100}%` }} />
      </div>
      <ul className="home-setup">
        {items.map((item) => (
          <li key={item.label}>
            <Status done={item.done} />
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default SetupCard

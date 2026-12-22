import { Link } from 'react-router-dom'
import Card from '../common/Card'
import Chip from '../common/Chip'

// Each of the four sources is a quarter. `connected` is null when it couldn't
// be checked.
function sources({ resume, github, leetcode, linkedin }) {
  const source = (data) => (data.error ? null : data.has_data)
  return [
    ['resume', 'Resume', resume.has_resume],
    ['github', 'GitHub', source(github)],
    ['leetcode', 'LeetCode', source(leetcode)],
    ['linkedin', 'LinkedIn', source(linkedin)],
  ].map(([key, label, connected]) => ({ key, label, connected }))
}

function Source({ label, connected }) {
  if (connected === null) return <Chip>Couldn&apos;t check {label}</Chip>
  if (!connected) return <Chip tone="warning">{label} not connected</Chip>
  return <Chip tone="success">{label}</Chip>
}

function ProfileCompleteness({ setup }) {
  const items = sources(setup)
  const percent = Math.round((items.filter((item) => item.connected).length / items.length) * 100)

  return (
    <Card as="section" className="prof-card">
      <div className="prof-card__head">
        <h2>Profile completeness</h2>
        <strong>{percent}%</strong>
      </div>
      <div
        className="prof-bar"
        role="progressbar"
        aria-label="Profile completeness"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <i style={{ width: `${percent}%` }} />
      </div>
      <ul className="prof-connections">
        {items.map((item) => (
          <li key={item.key}>
            <Link to={{ search: '?tab=sources', hash: `#source-${item.key}` }}>
              <Source label={item.label} connected={item.connected} />
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  )
}

export default ProfileCompleteness

import { Link } from 'react-router-dom'
import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import Section from '../common/Section'
import ShowMore from '../common/ShowMore'
import { projectLink } from './projectText'

// `linked` when the reader isn't already on the project's own page.
function Suggestions({ items, linked = false }) {
  return (
    <Section title="What to improve" note="Points show how much each step would help, most useful first.">
      {items.length === 0 && <p>Nothing stands out. Your projects are in good shape.</p>}
      <ShowMore items={items} limit={8}>
        {(shown) => (
          <ul className="sec-rows">
            {shown.map((item) => (
              <ExpandRow
                key={item.text}
                title={linked && item.project_id ? <Link to={projectLink(item.project_id)}>{item.text}</Link> : item.text}
                end={<Chip tone="success">+{item.impact} points</Chip>}
              />
            ))}
          </ul>
        )}
      </ShowMore>
    </Section>
  )
}

export default Suggestions

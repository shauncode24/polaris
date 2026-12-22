import ExpandRow from '../common/ExpandRow'
import ItemList from '../common/ItemList'
import Meter from '../common/Meter'
import Section from '../common/Section'
import { supportsFor } from '../../utils/topicSupports'
import { practiceUrl } from './topicTags'

const WEAK = new Set(['Not Practiced', 'Introduced'])
const MASTERY = {
  'Not Practiced': 'Not practised', Introduced: 'Introduced', 'Some Practice': 'Some practice',
  'Consistent Practice': 'Consistent practice', 'Extensive Practice': 'Extensive practice',
}

const PractiseLink = ({ topic }) => (
  <a className="sec-link" href={practiceUrl(topic)} target="_blank" rel="noopener noreferrer">
    Practise<span className="visually-hidden"> {topic}</span> on LeetCode
  </a>
)

function TopicsTab({ topics, diversity, firstSync }) {
  const ordered = [...topics].sort((a, b) => b.problems - a.problems)
  const most = ordered[0]?.problems || 1
  // Least practised first; those level stay in the order interviews tend to use them.
  const weak = topics.filter((topic) => WEAK.has(topic.mastery)).sort((a, b) => a.problems - b.problems).slice(0, 5)

  return (
    <>
      {weak.length > 0 && (
        <Section title="Weak areas">
          <ul className="sec-rows">
            {weak.map((topic) => (
              <ExpandRow
                key={topic.topic}
                title={topic.topic}
                facts={topic.problems === 0 ? 'Never practised' : `${topic.problems} solved`}
                end={<PractiseLink topic={topic.topic} />}
              />
            ))}
          </ul>
        </Section>
      )}
      <Section title="All topics" note="Problems with two tags count towards both topics.">
        <ul className="sec-rows">
          {ordered.map((topic) => (
            <ExpandRow
              key={topic.topic}
              title={topic.topic}
              facts={`${topic.problems} solved · ${MASTERY[topic.mastery] ?? topic.mastery}`}
              end={<Meter value={(100 * topic.problems) / most} label={`${topic.topic}: solved, against your most practised topic`} />}
            >
              {topic.weighted_score !== topic.problems && (
                <p>Counting harder problems for more, this topic scores {topic.weighted_score}.</p>
              )}
              {topic.is_stale && <p className="sec-warning">You haven&apos;t added to this topic for a while.</p>}
              <ItemList title="Useful for" items={supportsFor(topic.topic)} tags />
              <p><PractiseLink topic={topic.topic} /></p>
            </ExpandRow>
          ))}
        </ul>
      </Section>
      {/* The first sync has nothing to compare with. */}
      {diversity && !firstSync && (
        <Section title="Variety">
          <p>{diversity.message}</p>
          <ItemList title="New topics" items={diversity.new_topics_touched} tags />
        </Section>
      )}
    </>
  )
}

export default TopicsTab

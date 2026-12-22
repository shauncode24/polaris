import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import ItemList from '../common/ItemList'
import Meter from '../common/Meter'
import Section from '../common/Section'
import { ARCHITECTURE } from './repoText'
import ScoreParts from './ScoreParts'

function Architecture({ maturity }) {
  if (maturity?.maturity_score == null) {
    return (
      <Section title="Architecture">
        <p>No repository&apos;s structure could be judged with confidence, so there is no score yet.</p>
      </Section>
    )
  }
  return (
    <Section title="Architecture" side={<Chip>{maturity.maturity_label}</Chip>}>
      <p>{maturity.maturity_score} of 100, from {maturity.assessed_repos} of {maturity.total_repos_considered} repositories.</p>
      <ScoreParts of="Architecture" parts={Object.entries(maturity.distribution_pct ?? {}).map(([key, percent]) => [ARCHITECTURE[key] ?? key, percent, 100])} />
    </Section>
  )
}

function Languages({ languages }) {
  const total = languages.reduce((sum, item) => sum + (item.bytes || 0), 0)
  if (!total) return null
  const shares = languages.map((item) => ({ ...item, percent: (100 * item.bytes) / total })).sort((a, b) => b.percent - a.percent)
  return (
    <Section title="Languages" note="By amount of code.">
      <ul className="sec-rows">
        {shares.slice(0, 6).map(({ language, percent }) => (
          <ExpandRow
            key={language}
            title={language}
            end={<><Meter value={percent} label={`${language}: share of your code`} /><span>{percent < 1 ? '<1' : Math.round(percent)}%</span></>}
          />
        ))}
      </ul>
    </Section>
  )
}

function SkillsTab({ insights, languages, explanations }) {
  const profile = insights.portfolio_profile ?? {}
  const reasons = new Map(explanations.map((item) => [item.skill.toLowerCase(), item.explanation]))
  const technologies = Object.entries(insights.technology_depth ?? {}).sort((a, b) => b[1].score - a[1].score)
  return (
    <>
      <div className="sec-columns sec-columns--even">
        <Architecture maturity={insights.architecture_maturity} />
        <Section title="What you build">
          {!profile.domains?.length && !profile.project_types?.length && <p>Nothing recognised yet.</p>}
          <ItemList title="Areas" items={profile.domains} tags />
          <ItemList title="Kinds of project" items={profile.project_types} tags />
        </Section>
      </div>
      <Languages languages={languages} />
      <Section title="Technologies" note="How much your repositories show of each, out of 100.">
        {technologies.length === 0 && <p>No technologies were found in your repositories.</p>}
        <ul className="sec-rows">
          {technologies.map(([name, tech]) => (
            <ExpandRow
              key={name}
              title={name}
              facts={`${tech.label} · ${tech.repo_count} ${tech.repo_count === 1 ? 'repository' : 'repositories'}`}
              end={<><Meter value={tech.score} label={`${name}: evidence`} /><span>{tech.score}</span></>}
            >
              {reasons.has(name.toLowerCase()) && <p>{reasons.get(name.toLowerCase())}</p>}
              <ScoreParts
                of={name}
                parts={[
                  ['Repositories', tech.breakdown.breadth, 25], ['How recent', tech.breakdown.recency, 25],
                  ['Architecture', tech.breakdown.architecture, 30], ['Commits', tech.breakdown.commit_hygiene, 20],
                ]}
              />
            </ExpandRow>
          ))}
        </ul>
      </Section>
    </>
  )
}

export default SkillsTab

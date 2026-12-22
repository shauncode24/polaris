import { Link } from 'react-router-dom'
import Chip from '../common/Chip'
import ExpandRow from '../common/ExpandRow'
import ItemList from '../common/ItemList'
import Section from '../common/Section'
import { skillName } from '../common/skillName'
import { matchTone } from '../jobs/jobText'

const RISKS = { high: 'High risk', medium: 'Some risk', low: 'Low risk' }

function Skills({ skills }) {
  return (
    <Section title="Skills this rests on" note="Your best-evidenced skills. Open one to see where it is shown.">
      {skills.length === 0 && <p>No skills with evidence yet.</p>}
      <ul className="sec-rows">
        {skills.map((skill) => (
          <ExpandRow
            key={skill.skill}
            title={skillName(skill.skill)}
            facts={`${skill.sources.length} ${skill.sources.length === 1 ? 'place' : 'places'}`}
            end={<span>{Math.round(skill.confidence * 100)}%</span>}
          >
            {skill.sources.length > 0 && <ItemList items={skill.sources} />}
          </ExpandRow>
        ))}
      </ul>
    </Section>
  )
}

function ToCheck({ facts, contradictions }) {
  const gaps = facts.coverage_gaps
  const missing = [...(gaps.github_gaps ?? []), ...(gaps.leetcode_gaps ?? []), ...(gaps.certificate_gaps ?? [])]
  const dates = facts.timeline_plausibility_notes.map((note) => note.detail)
  const claims = facts.claim_risk_details
  return (
    <Section title="Things to check">
      {!missing.length && !dates.length && !claims.length && !contradictions.length && <p>Your sources agree with each other.</p>}
      <ItemList title="Where your sources disagree" items={contradictions} />
      {claims.length > 0 && (
        <div className="sec-group">
          <h3>Resume claims the code doesn&apos;t back up</h3>
          <ul className="sec-rows">
            {claims.map((claim) => (
              <ExpandRow
                key={claim.project}
                title={claim.project}
                end={<Chip tone={claim.risk_level === 'low' ? 'neutral' : 'warning'}>{RISKS[claim.risk_level] ?? claim.risk_level}</Chip>}
              >
                <p>{claim.headline}</p>
                <ItemList title="Not found in the code" items={claim.unsupported_claims} tags />
              </ExpandRow>
            ))}
          </ul>
        </div>
      )}
      <ItemList title="Shown elsewhere, but not on your resume" items={missing.map((gap) => skillName(gap.skill))} tags />
      <ItemList title="Projects to add to your resume" items={gaps.project_suggestions?.map((item) => item.reason)} />
      <ItemList title="Dates" items={dates} />
    </Section>
  )
}

function Goals({ goals, matches }) {
  if (!goals.length && !matches.length) return null
  return (
    <Section title="Goals and jobs">
      {goals.length > 0 && (
        <div className="sec-group">
          <h3>Active goals</h3>
          <ul className="sec-rows">
            {goals.map((goal) => <ExpandRow key={goal.title} title={goal.title} end={<span>{Math.round(goal.status_pct ?? 0)}% done</span>} />)}
          </ul>
          <Link className="sec-link" to="/career-planner">Open Goals</Link>
        </div>
      )}
      {matches.length > 0 && (
        <div className="sec-group">
          <h3>Latest job matches</h3>
          <ul className="sec-rows">
            {matches.map((job, i) => (
              <ExpandRow
                key={i}
                title={[job.role, job.company].filter(Boolean).join(' at ')}
                end={<Chip tone={matchTone(job.match_percentage)}>{Math.round(job.match_percentage)}% match</Chip>}
              />
            ))}
          </ul>
          <Link className="sec-link" to="/job-intelligence">Open Jobs</Link>
        </div>
      )}
    </Section>
  )
}

function EvidenceTab({ identity }) {
  const { facts, narrative } = identity
  return (
    <>
      <ToCheck facts={facts} contradictions={narrative.contradictions} />
      <Skills skills={facts.top_skills} />
      <Goals goals={facts.active_goals} matches={facts.recent_job_matches} />
      <Section title="The detail behind this">
        <p className="sec-actions">
          <Link className="sec-link" to="/github">GitHub</Link>
          <Link className="sec-link" to="/leetcode">LeetCode</Link>
          <Link className="sec-link" to="/projects">Projects</Link>
          <Link className="sec-link" to="/resume">Resume</Link>
        </p>
      </Section>
    </>
  )
}

export default EvidenceTab

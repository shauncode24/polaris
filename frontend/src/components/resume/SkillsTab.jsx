import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import ExpandRow from '../common/ExpandRow'
import Meter from '../common/Meter'
import Section from '../common/Section'
import { skillName } from '../common/skillName'

const STRENGTH = { high: ['success', 'Strong'], medium: ['neutral', 'Medium'], low: ['warning', 'Weak'] }
const SOURCES = [
  ['in_experience', 'Experience'], ['in_project', 'Projects'], ['in_github', 'GitHub'],
  ['in_leetcode', 'LeetCode'], ['in_certificate', 'Certificates'],
]

function SkillsTab({ workspace, onRunChecks }) {
  const { profile_consistency: share, coverage_gaps: gaps, latest_analysis: analysis } = workspace
  const evidence = analysis?.modules?.evidence
  const total = share.profile_skill_count
  const missing = [
    ...gaps.github_gaps.map((gap) => [skillName(gap.skill), gap.reason, 'GitHub']),
    ...gaps.leetcode_gaps.map((gap) => [skillName(gap.skill), gap.reason, 'LeetCode']),
    ...gaps.certificate_gaps.map((gap) => [skillName(gap.skill), gap.reason, 'Certificate']),
    ...gaps.project_suggestions.map((project) => [project.repo_name, project.reason, 'Project']),
  ]
  return (
    <>
      <Section title="Your skills on this resume">
        <p>{share.resume_skill_count} of {total} skills on your profile are on your resume.</p>
        <Meter value={total ? (100 * share.resume_skill_count) / total : 100} label="Profile skills on your resume" />
      </Section>
      {missing.length > 0 && (
        <Section title="Missing from your resume" note="Shown by your other sources. Add the ones that matter for the job.">
          <ul className="sec-rows">
            {missing.map(([name, reason, source]) => (
              <ExpandRow key={source + name} title={name} end={<Chip>{source}</Chip>}><p>{reason}</p></ExpandRow>
            ))}
          </ul>
        </Section>
      )}
      {evidence ? (
        <Section title="How well each skill is backed" note="By how many of your sources show it.">
          <ul className="sec-rows">
            {evidence.skills.map((skill) => {
              const [tone, label] = STRENGTH[skill.corroboration_level] ?? STRENGTH.low
              const sources = SOURCES.filter(([key]) => skill[key]).map(([, name]) => name)
              return (
                <ExpandRow
                  key={skill.canonical}
                  title={skillName(skill.name)}
                  facts={sources.length ? sources.join(', ') : 'Only listed, not shown anywhere'}
                  end={<Chip tone={tone}>{label}</Chip>}
                />
              )
            })}
          </ul>
        </Section>
      ) : (
        <EmptyState compact message="Run the ATS checks to see how well each skill is backed." ctaLabel="Run checks" onCta={onRunChecks} />
      )}
      {gaps.timeline_plausibility_notes.length > 0 && (
        <Section title="Dates to check">
          <ul className="sec-rows">
            {gaps.timeline_plausibility_notes.map((note) => (
              <ExpandRow key={note.skill + note.detail} title={skillName(note.skill)}><p>{note.detail}</p></ExpandRow>
            ))}
          </ul>
        </Section>
      )}
    </>
  )
}

export default SkillsTab

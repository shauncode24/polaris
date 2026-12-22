import { useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { getJob } from '../api/jobIntelligence'
import Chip from '../components/common/Chip'
import ItemList from '../components/common/ItemList'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import Section from '../components/common/Section'
import { skillName } from '../components/common/skillName'
import { useAuth } from '../contexts/AuthContext'
import { useLoad } from '../hooks/useLoad'
import './JobOverviewPage.css'

// The same skill can be listed under two spellings.
const named = (skills) => [...new Set(skills.map(skillName))]

const PROFICIENCY = { good_knowledge: 'Good knowledge', hands_on: 'Hands-on', exposure: 'Exposure', familiarity: 'Familiarity' }
const EXPERIENCE = { internship_or_project: 'Internships or projects count', professional: 'Professional experience needed' }

function Facts({ items }) {
  const known = items.filter(([, value]) => value)
  if (known.length === 0) return null
  return <dl className="sec-facts">{known.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

function Needs({ title, skills }) {
  if (!skills?.length) return null
  return (
    <div className="sec-group">
      <h3>{title} ({skills.length})</h3>
      <ul className="job-needs">
        {skills.map((skill) => (
          <li key={skill.canonical}>
            <strong>{skillName(skill.canonical)}</strong>
            <p>{[PROFICIENCY[skill.proficiency_signal], skill.category].filter(Boolean).join(' · ')}</p>
            {skill.requirement_type === 'implicit' && skill.evidence && (
              <details className="sec-why"><summary>Inferred: see why</summary><p>“{skill.evidence}”</p></details>
            )}
          </li>
        ))}
      </ul>
    </div>
  )
}

// What the description says about the company, or null when it says nothing.
function companyGroups(company) {
  const signals = company?.company_signals ?? {}
  const groups = [
    ['Business areas', company?.domain],
    ['Products', company?.products_mentioned],
    ['Values', signals.values],
    ['How they work', [...(company?.engineering_hints ?? []), ...(signals.culture ?? [])], true],
    ['Work environment', signals.work_environment, true],
    ['Learning', signals.learning_development, true],
    ['Inclusion', signals.diversity_inclusion, true],
    ['Recognition', signals.recognition, true],
  ].filter(([, items]) => items?.length > 0)
  return groups.length > 0 || company?.industry ? groups : null
}

function JobOverviewPage() {
  const { token } = useAuth()
  const { job: { id } } = useOutletContext()
  const { data, error, reload } = useLoad(useCallback(() => getJob(token, id), [token, id]))

  if (error) return <LoadError what="this job" reason={error} onRetry={reload} />
  if (!data) return <Loading what="this job" />

  const job = data.job_intelligence
  const company = data.company_intelligence
  const { role_identity: identity, qualification_requirements: qualifications, extraction_quality: quality } = job
  const { experience } = qualifications
  const companySays = companyGroups(company)
  const keywords = job.resume_keyword_tiers.resume_relevant.length > 0 ? job.resume_keyword_tiers.resume_relevant : job.resume_keywords
  const hasQualifications = qualifications.education.length > 0 || qualifications.eligibility.length > 0 || experience
  const focus = job.interview_focus

  const sections = [
    ['glance', 'At a glance', true],
    ['needs', 'Requirements', true],
    ['qualifications', 'Qualifications', hasQualifications],
    ['company', 'Company', true],
    ['keywords', 'Resume keywords', keywords.length > 0],
    ['interview', 'Interview topics', focus.explicit.length > 0 || focus.inferred.length > 0],
  ].filter(([, , present]) => present)

  return (
    <div className="sec-stack">
      <nav className="job-nav" aria-label="On this page">
        {sections.map(([anchor, label]) => <a key={anchor} href={`#${anchor}`}>{label}</a>)}
      </nav>

      <Section
        id="glance"
        title="At a glance"
        side={<Chip tone={quality.label === 'Low' ? 'warning' : 'neutral'}>{quality.label} confidence reading</Chip>}
      >
        <Facts items={[
          ['Location', identity.location], ['Function', identity.function], ['Department', identity.department],
          ['Designation', identity.designation], ['Grade', identity.grade], ['Reports to', identity.reports_to],
          ['Employment type', identity.employment_type],
        ]} />
        {job.job_purpose && <p>{job.job_purpose}</p>}
        {job.responsibilities.length > 0 && (
          <ItemList title="What you'd do" items={job.responsibilities} ordered />
        )}
        {quality.reasons.length > 0 && (
          <details className="sec-why">
            <summary>Why {quality.label.toLowerCase()} confidence?</summary>
            <ItemList items={quality.reasons} />
          </details>
        )}
      </Section>

      <Section id="needs" title="Requirements">
        <Needs title="Required" skills={job.enriched_required_skills} />
        <Needs title="Implied" skills={job.enriched_implicit_skills} />
        <Needs title="Nice to have" skills={job.enriched_nice_to_have} />
        <ItemList title="Architecture topics" items={job.architecture_topics} tags />
        {!job.enriched_required_skills.length && !job.enriched_implicit_skills.length && !job.enriched_nice_to_have.length && (
          <p className="sec-note">No skills were found in this description.</p>
        )}
      </Section>

      {hasQualifications && (
        <Section id="qualifications" title="Qualifications">
          <ItemList title="Education" items={qualifications.education} />
          <ItemList title="Eligibility" items={qualifications.eligibility.map((item) => [item.requirement, item.detail].filter(Boolean).join(': '))} list tags />
          {experience && (
            <div className="sec-group">
              <h3>Experience</h3>
              <p>
                {[
                  experience.minimum_years != null && `${experience.minimum_years}+ years`,
                  experience.domain && skillName(experience.domain),
                  PROFICIENCY[experience.proficiency_signal], EXPERIENCE[experience.experience_type],
                ].filter(Boolean).join(' · ') || 'Asked for, without details.'}
              </p>
              {experience.raw && <details className="sec-why"><summary>In their words</summary><p>“{experience.raw}”</p></details>}
            </div>
          )}
        </Section>
      )}

      <Section id="company" title="Company">
        {companySays ? (
          <>
            <Facts items={[['Industry', company.industry]]} />
            {companySays.map(([title, items, list]) => <ItemList key={title} title={title} items={items} tags={!list} />)}
          </>
        ) : <p className="sec-note">Nothing about the company is stated in this description.</p>}
      </Section>

      {keywords.length > 0 && (
        <Section id="keywords" title="Resume keywords">
          <ItemList title="Worth using where they are true of you" items={named(keywords)} tags />
          {job.resume_keyword_tiers.raw.length > 0 && (
            <details className="sec-why">
              <summary>The description&apos;s exact words</summary>
              <ul className="sec-tags">{job.resume_keyword_tiers.raw.map((word) => <li key={word}>{word}</li>)}</ul>
            </details>
          )}
        </Section>
      )}

      {(focus.explicit.length > 0 || focus.inferred.length > 0) && (
        <Section id="interview" title="Interview topics">
          <ItemList title="Stated in the description" items={named(focus.explicit)} tags />
          <ItemList title="Likely, given the level (inferred)" items={named(focus.inferred)} tags />
        </Section>
      )}
    </div>
  )
}

export default JobOverviewPage

import { useCallback } from 'react'
import { useOutletContext } from 'react-router-dom'
import { getJob } from '../api/jobIntelligence'
import Card from '../components/common/Card'
import Chip from '../components/common/Chip'
import LoadError from '../components/common/LoadError'
import Loading from '../components/common/Loading'
import { skillName } from '../components/common/skillName'
import { useAuth } from '../contexts/AuthContext'
import { useLoad } from '../hooks/useLoad'
import './JobOverviewPage.css'

// The same skill can be listed under two spellings.
const named = (skills) => [...new Set(skills.map(skillName))]

const PROFICIENCY = { good_knowledge: 'Good knowledge', hands_on: 'Hands-on', exposure: 'Exposure', familiarity: 'Familiarity' }
const EXPERIENCE = { internship_or_project: 'Internships or projects count', professional: 'Professional experience needed' }

function Section({ id, title, children, side }) {
  return (
    <Card as="section" id={id} className="job-card">
      <div className="job-card__head"><h2>{title}</h2>{side}</div>
      {children}
    </Card>
  )
}

function Facts({ items }) {
  const known = items.filter(([, value]) => value)
  if (known.length === 0) return null
  return <dl className="job-facts">{known.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
}

function Group({ title, items, list = false }) {
  if (!items?.length) return null
  return (
    <div className="job-group">
      <h3>{title}</h3>
      <ul className={list ? 'bullets' : 'job-tags'}>{items.map((item) => <li key={item}>{item}</li>)}</ul>
    </div>
  )
}

function Needs({ title, skills }) {
  if (!skills?.length) return null
  return (
    <div className="job-group">
      <h3>{title} ({skills.length})</h3>
      <ul className="job-needs">
        {skills.map((skill) => (
          <li key={skill.canonical}>
            <strong>{skillName(skill.canonical)}</strong>
            <p>{[PROFICIENCY[skill.proficiency_signal], skill.category].filter(Boolean).join(' · ')}</p>
            {skill.requirement_type === 'implicit' && skill.evidence && (
              <details><summary>Inferred: see why</summary><p>“{skill.evidence}”</p></details>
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
    <div className="job-over">
      <nav className="job-over__nav" aria-label="On this page">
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
          <div className="job-group">
            <h3>What you&apos;d do</h3>
            <ol className="bullets">{job.responsibilities.map((text) => <li key={text}>{text}</li>)}</ol>
          </div>
        )}
        {quality.reasons.length > 0 && (
          <details>
            <summary>Why {quality.label.toLowerCase()} confidence?</summary>
            <ul className="bullets">{quality.reasons.map((reason) => <li key={reason}>{reason}</li>)}</ul>
          </details>
        )}
      </Section>

      <Section id="needs" title="Requirements">
        <Needs title="Required" skills={job.enriched_required_skills} />
        <Needs title="Implied" skills={job.enriched_implicit_skills} />
        <Needs title="Nice to have" skills={job.enriched_nice_to_have} />
        <Group title="Architecture topics" items={job.architecture_topics} />
        {!job.enriched_required_skills.length && !job.enriched_implicit_skills.length && !job.enriched_nice_to_have.length && (
          <p className="job-note">No skills were found in this description.</p>
        )}
      </Section>

      {hasQualifications && (
        <Section id="qualifications" title="Qualifications">
          <Group title="Education" items={qualifications.education} list />
          <Group title="Eligibility" items={qualifications.eligibility.map((item) => [item.requirement, item.detail].filter(Boolean).join(': '))} list />
          {experience && (
            <div className="job-group">
              <h3>Experience</h3>
              <p>
                {[
                  experience.minimum_years != null && `${experience.minimum_years}+ years`,
                  experience.domain && skillName(experience.domain),
                  PROFICIENCY[experience.proficiency_signal], EXPERIENCE[experience.experience_type],
                ].filter(Boolean).join(' · ') || 'Asked for, without details.'}
              </p>
              {experience.raw && <details><summary>In their words</summary><p>“{experience.raw}”</p></details>}
            </div>
          )}
        </Section>
      )}

      <Section id="company" title="Company">
        {companySays ? (
          <>
            <Facts items={[['Industry', company.industry]]} />
            {companySays.map(([title, items, list]) => <Group key={title} title={title} items={items} list={list} />)}
          </>
        ) : <p className="job-note">Nothing about the company is stated in this description.</p>}
      </Section>

      {keywords.length > 0 && (
        <Section id="keywords" title="Resume keywords">
          <Group title="Worth using where they are true of you" items={named(keywords)} />
          {job.resume_keyword_tiers.raw.length > 0 && (
            <details>
              <summary>The description&apos;s exact words</summary>
              <ul className="job-tags">{job.resume_keyword_tiers.raw.map((word) => <li key={word}>{word}</li>)}</ul>
            </details>
          )}
        </Section>
      )}

      {(focus.explicit.length > 0 || focus.inferred.length > 0) && (
        <Section id="interview" title="Interview topics">
          <Group title="Stated in the description" items={named(focus.explicit)} />
          <Group title="Likely, given the level (inferred)" items={named(focus.inferred)} />
        </Section>
      )}
    </div>
  )
}

export default JobOverviewPage

import { useTab } from '../../hooks/useTab'
import Chip from '../common/Chip'
import EmptyState from '../common/EmptyState'
import ItemList from '../common/ItemList'
import PageHeader from '../common/PageHeader'
import Section from '../common/Section'
import Tabs from '../common/Tabs'
import ClaimsTab from './ClaimsTab'
import InterviewTab from './InterviewTab'
import { healthOf, MODES, TIERS } from './projectText'
import RepositoryLink from './RepositoryLink'
import Suggestions from './Suggestions'

const TABS = [['overview', 'Overview'], ['claims', 'Claims check'], ['interview', 'Interview'], ['improve', 'Improve']]

function Overview({ project, reasons, onChanged }) {
  const health = healthOf(project)
  return (
    <>
      <Section title="About" side={health && <Chip tone={health[0]}>{health[1]}</Chip>}>
        <p>{project.description || project.tagline || 'Nothing says what this project does yet. Add a description on My profile.'}</p>
        <ItemList title="Technologies" items={project.stack} tags />
        <ItemList title="Kinds of work" items={project.engineering_tags} tags />
        <ItemList title="When choosing what to lead with" items={reasons} />
      </Section>
      <RepositoryLink project={project} onChanged={onChanged} />
    </>
  )
}

// One project, with everything Polaris can say about it.
function ProjectPage({ project, reasons, suggestions, onChanged }) {
  const tab = useTab(TABS)
  const facts = [TIERS[project.tier] ?? project.tier, `Rated ${project.rating} of 5`, MODES[project.collaboration_mode]]
  return (
    <div className="page">
      <PageHeader
        title={project.name}
        crumbs={[{ label: 'Projects', to: '/projects' }]}
        description={facts.filter(Boolean).join(' · ')}
      />
      <Tabs label="Project sections" tabs={TABS} />
      {tab === 'overview' && <Overview project={project} reasons={reasons} onChanged={onChanged} />}
      {tab === 'claims' && (project.matched_repo_name
        ? <ClaimsTab key={project.matched_repo_name} project={project} />
        : (
          <>
            <EmptyState compact message="Connect the project's repository to check what your resume says against its code." />
            <RepositoryLink project={project} onChanged={onChanged} />
          </>
        ))}
      {tab === 'interview' && <InterviewTab project={project} />}
      {tab === 'improve' && <Suggestions items={suggestions} />}
    </div>
  )
}

export default ProjectPage

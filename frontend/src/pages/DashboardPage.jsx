import { useCallback } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getPracticeProgress } from '../api/interviewKit'
import { getSkillGapForJob } from '../api/skillGap'
import Button from '../components/common/Button'
import Loading from '../components/common/Loading'
import LoadError from '../components/common/LoadError'
import PageHeader from '../components/common/PageHeader'
import GoalCard from '../components/dashboard/GoalCard'
import { nextStep } from '../components/dashboard/nextStep'
import NextStepCard from '../components/dashboard/NextStepCard'
import PracticeCard from '../components/dashboard/PracticeCard'
import PrimaryJobCard from '../components/dashboard/PrimaryJobCard'
import RecentJobsCard from '../components/dashboard/RecentJobsCard'
import ResumeHealthCard from '../components/dashboard/ResumeHealthCard'
import { setupChecklist } from '../components/dashboard/setupChecklist'
import SetupCard from '../components/dashboard/SetupCard'
import SkillsCard from '../components/dashboard/SkillsCard'
import SummaryFigures from '../components/dashboard/SummaryFigures'
import TopProjectsCard from '../components/dashboard/TopProjectsCard'
import { useAuth } from '../contexts/AuthContext'
import { useLoad } from '../hooks/useLoad'
import { useSetup } from '../hooks/useSetup'
import './DashboardPage.css'

function DashboardPage() {
  const navigate = useNavigate()
  const { token, user } = useAuth()
  const { setup, error, reload } = useSetup({ documents: true })

  const job = setup?.job
  const jobId = job?.id
  // Only a current comparison is read: see PrimaryJobCard.
  const matched = job?.overall_match_percentage != null
  const loadMatch = useCallback(() => getSkillGapForJob(token, jobId), [token, jobId])
  const match = useLoad(matched ? loadMatch : null)
  const loadProgress = useCallback(() => getPracticeProgress(token, jobId), [token, jobId])
  const progress = useLoad(setup?.kit ? loadProgress : null)

  const items = setup ? setupChecklist(setup) : []
  const unfinished = items.find((item) => !item.done)
  // The next step can depend on the practice progress, so it waits for it.
  const waiting = setup?.kit && !progress.data && !progress.error
  const step = setup && !waiting ? nextStep(setup, progress.data) : null

  const addJob = { label: 'Add a job', onClick: () => navigate('/job-intelligence?add=1') }
  const practise = {
    label: 'Practise a question',
    onClick: () => navigate(setup?.kit ? `/interview-kit?jobId=${jobId}` : '/interview'),
  }

  return (
    <div className="page">
      <PageHeader
        title="Home"
        description={[
          `Welcome back, ${user?.first_name || 'there'}.`,
          job?.role && `Your next steps toward the ${job.role} role.`,
        ].filter(Boolean).join(' ')}
        secondary={unfinished ? [addJob, practise] : [practise]}
        primary={unfinished
          ? <Button as={Link} to={`/build-profile?step=${unfinished.step}`}>Continue setup</Button>
          : <Button onClick={addJob.onClick}>{addJob.label}</Button>}
      />

      {!setup && (error
        ? <LoadError what="your home page" reason={error} onRetry={reload} />
        : <Loading what="your home page" />)}

      {setup && (
        <>
          {unfinished && <SetupCard items={items} />}

          <div className="home-columns">
            {step && <NextStepCard step={step} />}
            <PrimaryJobCard job={job} match={match} />
          </div>

          {setup.evidence.error
            ? <LoadError what="your profile" reason={setup.evidence.error} onRetry={reload} />
            : <SummaryFigures evidence={setup.evidence} jobs={setup.jobs} />}

          <div className="home-columns">
            {!setup.evidence.error && <SkillsCard skills={setup.evidence.skills} />}
            <GoalCard />
            <RecentJobsCard jobs={setup.jobs} />
            <ResumeHealthCard resume={setup.resume} />
            <PracticeCard job={job} kit={setup.kit} progress={progress} onRetry={reload} />
            <TopProjectsCard />
          </div>
        </>
      )}
    </div>
  )
}

export default DashboardPage

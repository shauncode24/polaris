import { useState } from 'react'
import Button from '../common/Button'
import ErrorMessage from '../common/ErrorMessage'
import GithubSource from './GithubSource'
import LeetcodeSource from './LeetcodeSource'
import LinkedinSource from './LinkedinSource'
import OnboardingFrame from './OnboardingFrame'
import ResumeSource from './ResumeSource'

function SourcesStep({ frame, setup, setupError, reload, onBack, onContinue }) {
  // How many sources are being read, so that nobody moves on half way.
  const [working, setWorking] = useState(0)
  const onBusy = (busy) => setWorking((n) => n + (busy ? 1 : -1))
  const hasResume = setup.resume.has_resume

  return (
    <OnboardingFrame
      {...frame}
      notice={false}
      onBack={onBack}
      title="Connect your sources"
      lead="Your resume is required. The others add evidence and make your profile stronger."
      actions={<Button type="button" onClick={onContinue} disabled={!hasResume || working > 0}>Continue</Button>}
    >
      <ErrorMessage onRetry={reload}>{setupError && `Couldn't refresh your setup. ${setupError}`}</ErrorMessage>
      <ResumeSource resume={setup.resume} evidence={setup.evidence} reload={reload} onBusy={onBusy} />
      <div className="onb-sources">
        <GithubSource github={setup.github} reload={reload} onBusy={onBusy} />
        <LeetcodeSource leetcode={setup.leetcode} reload={reload} onBusy={onBusy} />
        <LinkedinSource linkedin={setup.linkedin} reload={reload} onBusy={onBusy} />
      </div>
    </OnboardingFrame>
  )
}

export default SourcesStep

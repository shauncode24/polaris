import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import GithubSource from '../onboarding/GithubSource'
import LeetcodeSource from '../onboarding/LeetcodeSource'
import LinkedinSource from '../onboarding/LinkedinSource'
import ResumeSource from '../onboarding/ResumeSource'

function SourcesTab({ setup, evidence, reload }) {
  const { hash } = useLocation()

  // The completeness card links to one source.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ block: 'nearest' })
  }, [hash])

  return (
    <div className="prof-sources">
      <div id="source-resume">
        <ResumeSource manage resume={setup.resume} evidence={evidence} reload={reload} />
      </div>
      <div id="source-github">
        <GithubSource manage github={setup.github} reload={reload} />
      </div>
      <div id="source-leetcode">
        <LeetcodeSource manage leetcode={setup.leetcode} reload={reload} />
      </div>
      <div id="source-linkedin">
        <LinkedinSource manage linkedin={setup.linkedin} reload={reload} />
      </div>
    </div>
  )
}

export default SourcesTab

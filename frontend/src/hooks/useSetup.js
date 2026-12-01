import { useCallback, useEffect, useRef, useState } from 'react'
import { getGithubWorkspace } from '../api/github'
import { getInterviewKit } from '../api/interviewKit'
import { listJobIntelligenceProfiles } from '../api/jobIntelligence'
import { getLinkedInWorkspace } from '../api/linkedin'
import { getLeetcodeWorkspace, getProfileData } from '../api/profile'
import { getResumeWorkspace } from '../api/resume'
import { getTailoredResume } from '../api/tailoredResume'
import { useAuth } from '../contexts/AuthContext'

// An optional source that can't be read doesn't stop the rest: it says why.
const unknown = (err) => ({ has_data: false, error: err.message })

// How far the user has got, worked out from what the server holds, so that it is
// the same on every device. `documents` also looks for the target job's
// tailored resume and interview kit.
async function fetchSetup(token, documents) {
  const [resume, jobs, github, leetcode, linkedin, evidence] = await Promise.all([
    getResumeWorkspace(token),
    listJobIntelligenceProfiles(token),
    getGithubWorkspace(token).catch(unknown),
    getLeetcodeWorkspace(token).catch(unknown),
    getLinkedInWorkspace(token).catch(unknown),
    getProfileData(token).catch((err) => ({ error: err.message })),
  ])
  // The primary target, or the newest job while none is marked.
  const job = jobs.find((item) => item.is_primary) ?? jobs[0] ?? null
  const setup = { resume, job, github, leetcode, linkedin, evidence, tailored: false, kit: false }
  if (documents && job) {
    // null: it couldn't be checked.
    const [tailored, kit] = await Promise.all([
      getTailoredResume(token, job.id).then((view) => Boolean(view.resume)).catch(() => null),
      getInterviewKit(token, job.id).then((view) => Boolean(view.kit)).catch(() => null),
    ])
    Object.assign(setup, { tailored, kit })
  }
  return setup
}

// `reload` refreshes in place: what is known stays until the new answer is in.
export function useSetup({ documents = false } = {}) {
  const { token } = useAuth()
  const [setup, setSetup] = useState(null)
  const [error, setError] = useState('')
  const latest = useRef(0)

  const reload = useCallback(async () => {
    const request = ++latest.current
    setError('')
    try {
      const next = await fetchSetup(token, documents)
      if (request === latest.current) setSetup(next)
    } catch (err) {
      if (request === latest.current) setError(err.message)
    }
  }, [token, documents])

  useEffect(() => { reload() }, [reload])

  return { setup, error, reload }
}

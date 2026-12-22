const counted = (n, one, many) => `${n} ${n === 1 ? one : many}`

// Entries and project links the user hasn't looked at yet.
function uncheckedItems(evidence) {
  if (evidence.error) return 0
  const entries = [...evidence.experiences, ...evidence.projects, ...evidence.education]
  return entries.filter((item) => item.review_state === 'auto' && !item.is_hidden).length
    + evidence.pending_repo_links.length
}

// Rewrites in the tailored resume that are neither accepted nor rejected.
function waitingSuggestions(view) {
  if (!view?.resume) return 0
  const { summary, experience, projects, education } = view.resume.document
  const bullets = [...experience, ...projects, ...education].flatMap((entry) => entry.bullets)
  return [...(summary ? [summary] : []), ...bullets]
    .filter((line) => line.rewrite && line.decision === 'pending').length
}

// The most useful thing to do next, from what the server holds, or null when
// none applies. A condition that couldn't be checked is passed over.
export function nextStep({ resume, evidence, job, tailoredResume }, progress) {
  if (!resume.has_resume) {
    return {
      title: 'Upload your resume',
      body: 'Matches, tailored resumes and interview kits are built from it.',
      label: 'Upload resume',
      to: '/build-profile?step=sources',
    }
  }
  const unchecked = uncheckedItems(evidence)
  if (unchecked > 0) {
    return {
      title: `Check ${counted(unchecked, 'item', 'items')} in your profile`,
      body: 'Confirm, edit or hide what was read from your sources, so that only true things are used.',
      label: 'Open my profile',
      to: '/profile',
    }
  }
  if (!job) {
    return {
      title: 'Add a job',
      body: 'Paste a job description to see how your profile matches it.',
      label: 'Add a job',
      to: '/job-intelligence?add=1',
    }
  }
  const query = `?jobId=${job.id}`
  const role = job.role || 'your target job'
  const waiting = waitingSuggestions(tailoredResume)
  if (waiting > 0) {
    return {
      title: `Review ${counted(waiting, 'resume suggestion', 'resume suggestions')}`,
      body: `Accept or reject the new wording in your tailored resume for ${role}.`,
      label: 'Review suggestions',
      to: `/tailored-resume${query}`,
    }
  }
  const unanswered = progress ? progress.total - progress.practised : 0
  if (unanswered > 0) {
    return {
      title: `Practise ${counted(unanswered, 'unanswered question', 'unanswered questions')}`,
      body: `From your interview kit for ${role}.`,
      label: 'Practise now',
      to: `/interview-kit${query}`,
    }
  }
  return null
}

export const TIERS = {
  'Flagship Project': 'Flagship', 'Career Project': 'Career project', 'Learning Project': 'Learning project',
  Prototype: 'Prototype', Archived: 'Archived', 'Fork (No Contribution)': 'Fork without your commits',
}
export const MODES = { solo: 'Solo', mixed: 'Partly with others', collaborative: 'With others' }

const CLAIMS = {
  high: ['warning', 'Unsupported claims'], medium: ['warning', 'Claim mismatch'], undersold: ['neutral', 'Undersold'],
}
const QUIET = { resume_it: ['neutral', 'Worth going back to'], retire_it: ['neutral', 'Consider retiring'] }

export const isInterviewReady = (project) => ['Flagship Project', 'Career Project'].includes(project.tier)

// The one thing to know about a project, most pressing first: [tone, label].
export function healthOf(project) {
  if (['high', 'medium'].includes(project.claim_risk)) return CLAIMS[project.claim_risk]
  return QUIET[project.abandonment_status]
    ?? CLAIMS[project.claim_risk]
    ?? (project.has_repo && isInterviewReady(project) ? ['success', 'Interview ready'] : null)
}

export const projectLink = (id, tab) => `/projects?project=${id}${tab ? `&tab=${tab}` : ''}`

export const SOURCES = {
  resume: 'Resume',
  github: 'GitHub',
  leetcode: 'LeetCode',
  claim_audit: 'Claims checks',
  job_descriptions: 'Compared jobs',
}

// Events are stored in lower case, such as "github sync".
export function reasonOf(event) {
  if (!event || event === 'manual_refresh') return 'You asked for a refresh'
  return `After: ${event.replace('github', 'GitHub').replace('leetcode', 'LeetCode')}`
}

// Older entries cite an internal field, such as "top_skills: docker (…)".
export const plainFact = (text) => (/^\w*_\w*/.test(text ?? '') ? '' : text)

export const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${Math.abs(n)}` : '0')

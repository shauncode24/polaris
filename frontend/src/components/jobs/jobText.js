export const SENIORITY = { intern: 'Intern', junior: 'Junior', mid: 'Mid-level', senior: 'Senior', staff: 'Staff' }
export const NEEDS = { required: 'Required', implicit: 'Implied', nice_to_have: 'Nice to have' }
export const SEVERITY = { critical: 'Critical', moderate: 'Moderate', minor: 'Minor' }

export const roleOf = (job) => job.role || 'Untitled role'
export const jobName = (job) => (job.company ? `${roleOf(job)} at ${job.company}` : roleOf(job))
export const matchTone = (percentage) => (percentage >= 75 ? 'success' : percentage >= 50 ? 'neutral' : 'warning')

export const deleteText = 'Its match results and tailored resumes are removed. Goals are kept, without the link.'

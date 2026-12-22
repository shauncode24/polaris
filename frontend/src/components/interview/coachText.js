export const GENERAL = { role: '', company: '', jobId: null }

export const STARTERS = [
  'Tell me about yourself.',
  'Tell me about a project you are proud of.',
  'Describe a hard bug you fixed.',
  'Tell me about a time you disagreed with someone.',
]

// Why there wasn't enough to answer, by the server's reason.
export const NOT_ENOUGH = {
  empty_profile: ['Your profile is empty', 'Upload a resume, or add a project, so that answers can use your own work.'],
  grounding_rejected: ["Couldn't write an answer you can stand behind", 'Two attempts used facts that are not in your profile, so neither is shown. Add more about this kind of work to your profile.'],
  model_declined: ['Not enough to answer this well', 'Add more about this kind of work to your profile.'],
}

// The pages about one job. They sit under "Jobs" in the navigation.
export const JOB_PAGES = [
  { to: '/job-intelligence', label: 'Your jobs' },
  // These open the job named in the address, so the tabs between them keep it.
  { to: '/jobs', label: 'My match', keepsJob: true },
  { to: '/tailored-resume', label: 'Tailored resume', keepsJob: true },
  { to: '/interview-kit', label: 'Interview kit', keepsJob: true },
]

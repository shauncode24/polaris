// The tabs of one job. They sit under "Jobs" in the navigation, and share a
// frame (JobLayout) that says which job it is.
export const JOB_TABS = [
  { to: '/job', label: 'Overview' },
  { to: '/jobs', label: 'My match' },
  { to: '/tailored-resume', label: 'Tailored resume' },
  { to: '/interview-kit', label: 'Interview kit' },
]

export const isJobTab = (pathname) => JOB_TABS.some((tab) => tab.to === pathname)

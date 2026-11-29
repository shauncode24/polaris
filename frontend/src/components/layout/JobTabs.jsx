import { useEffect, useRef } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { JOB_PAGES } from './navigation'
import './JobTabs.css'

function JobTabs() {
  const { pathname, search } = useLocation()
  const ref = useRef(null)
  const jobId = new URLSearchParams(search).get('jobId')

  // On narrow screens the row scrolls: keep the current tab in sight.
  useEffect(() => {
    const current = ref.current.querySelector('[aria-current]')
    if (current) ref.current.scrollLeft = current.offsetLeft - ref.current.offsetLeft - 16
  }, [pathname])

  return (
    <nav className="job-tabs" aria-label="Job pages" ref={ref}>
      {JOB_PAGES.map((page) => (
        <NavLink
          key={page.to}
          to={{ pathname: page.to, search: page.keepsJob && jobId ? `?${new URLSearchParams({ jobId })}` : '' }}
          className="job-tabs__tab"
        >
          {page.label}
        </NavLink>
      ))}
    </nav>
  )
}

export default JobTabs

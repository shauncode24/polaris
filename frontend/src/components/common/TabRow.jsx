import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import './Tabs.css'

// A row of links that looks like tabs. `tabs` is [{value, label, to}].
function TabRow({ label, tabs, current }) {
  const ref = useRef(null)

  // On narrow screens the row scrolls: keep the current tab in sight.
  useEffect(() => {
    const link = ref.current.querySelector('[aria-current]')
    if (link) ref.current.scrollLeft = link.offsetLeft - ref.current.offsetLeft - 16
  }, [current])

  return (
    <nav className="tabs" aria-label={label} ref={ref}>
      {tabs.map((tab) => (
        <Link key={tab.value} to={tab.to} aria-current={current === tab.value ? 'page' : undefined}>{tab.label}</Link>
      ))}
    </nav>
  )
}

export default TabRow

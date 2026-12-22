import { useEffect, useRef } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTab } from '../../hooks/useTab'
import './Tabs.css'

// The row of tabs for `useTab`: `tabs` is [[value, label], …].
function Tabs({ label, tabs }) {
  const [params] = useSearchParams()
  const current = useTab(tabs)
  const ref = useRef(null)

  // On narrow screens the row scrolls: keep the current tab in sight.
  useEffect(() => {
    const link = ref.current.querySelector('[aria-current]')
    if (link) ref.current.scrollLeft = link.offsetLeft - ref.current.offsetLeft - 16
  }, [current])

  const searchFor = (value) => {
    const next = new URLSearchParams(params)
    next.set('tab', value)
    return `?${next}`
  }

  return (
    <nav className="tabs" aria-label={label} ref={ref}>
      {tabs.map(([value, text]) => (
        <Link key={value} to={{ search: searchFor(value) }} aria-current={current === value ? 'page' : undefined}>
          {text}
        </Link>
      ))}
    </nav>
  )
}

export default Tabs

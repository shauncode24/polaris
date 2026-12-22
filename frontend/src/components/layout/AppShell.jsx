import { Suspense, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import ThemeToggle from '../auth/ThemeToggle'
import ErrorBoundary from '../common/ErrorBoundary'
import Loading from '../common/Loading'
import { IconMenu } from '../icons/DashboardIcons'
import Logo from './Logo'
import Notices from './Notices'
import { isJobTab } from './navigation'
import Sidebar from './Sidebar'
import './AppShell.css'

const COLLAPSED_KEY = 'sidebar-collapsed'

// The frame around every signed-in page: navigation, and on narrow screens a
// top bar that opens it as a drawer. The page is the current route's, or
// `children` when given.
function AppShell({ children }) {
  const { pathname } = useLocation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem(COLLAPSED_KEY) === 'true')
  const openerRef = useRef(null)
  const closeRef = useRef(null)

  // Going back or forward leaves the drawer behind too.
  useEffect(() => setMenuOpen(false), [pathname])

  useEffect(() => {
    if (!menuOpen) return undefined
    const opener = openerRef.current
    closeRef.current.focus()
    const onKey = (event) => event.key === 'Escape' && setMenuOpen(false)
    // The drawer doesn't exist on a wide screen, so don't leave the page blocked.
    const wide = window.matchMedia('(min-width: 901px)')
    const onWide = (event) => event.matches && setMenuOpen(false)
    document.addEventListener('keydown', onKey)
    wide.addEventListener('change', onWide)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      wide.removeEventListener('change', onWide)
      document.body.style.overflow = ''
      opener.focus()
    }
  }, [menuOpen])

  function toggleCollapsed() {
    localStorage.setItem(COLLAPSED_KEY, String(!collapsed))
    setCollapsed(!collapsed)
  }

  return (
    <div className="app">
      <a className="app__skip" href="#main">Skip to content</a>
      <Sidebar
        open={menuOpen}
        collapsed={collapsed}
        onToggleCollapse={toggleCollapsed}
        onClose={() => setMenuOpen(false)}
        closeRef={closeRef}
      />
      {menuOpen && <div className="app__veil" aria-hidden="true" onClick={() => setMenuOpen(false)} />}
      <div className="app__column" inert={menuOpen}>
        <div className="app__bar">
          <button
            type="button"
            className="icon-btn"
            aria-label="Open menu"
            aria-expanded={menuOpen}
            aria-controls="side"
            onClick={() => setMenuOpen(true)}
            ref={openerRef}
          >
            <IconMenu size={22} />
          </button>
          <span className="app__name"><Logo />Polaris</span>
          <ThemeToggle />
        </div>
        <Notices />
        <main className="app__main" id="main" tabIndex={-1}>
          {/* A page that crashes leaves the navigation usable; the next one starts clean.
              The tabs of one job share a frame, which stays between them. */}
          <ErrorBoundary key={isJobTab(pathname) ? 'job' : pathname} inFrame>
            {/* The navigation stays while a page's code is fetched. */}
            <Suspense fallback={<div className="page"><Loading /></div>}>{children ?? <Outlet />}</Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}

export default AppShell

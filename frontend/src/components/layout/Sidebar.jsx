import { Link, NavLink, useLocation } from 'react-router-dom'
import IconButton from '../common/IconButton'
import { IconBriefcase, IconChat, IconCode, IconDocument, IconGithub, IconTarget, IconUser } from '../icons/Icons'
import { IconFolder, IconHome, IconSparkle } from '../icons/DashboardIcons'
import { IconChevronLeft, IconClose } from '../icons/OnboardingIcons'
import AccountMenu from './AccountMenu'
import Logo from './Logo'
import { JOB_PAGES } from './navigation'
import './Sidebar.css'

const GROUPS = [
  { items: [{ to: '/home', label: 'Home', icon: IconHome }] },
  {
    label: 'Profile',
    items: [
      { to: '/profile', label: 'My profile', icon: IconUser },
      { to: '/resume', label: 'Resume', icon: IconDocument },
      { to: '/projects', label: 'Projects', icon: IconFolder },
      { to: '/github', label: 'GitHub', icon: IconGithub },
      { to: '/leetcode', label: 'LeetCode', icon: IconCode },
    ],
  },
  {
    label: 'Apply',
    items: [
      { to: '/job-intelligence', label: 'Jobs', icon: IconBriefcase, covers: JOB_PAGES.map((page) => page.to) },
      { to: '/interview', label: 'Practice coach', icon: IconChat },
    ],
  },
  {
    label: 'Grow',
    items: [
      { to: '/career-planner', label: 'Goals and plan', icon: IconTarget },
      { to: '/identity', label: 'Engineering identity', icon: IconSparkle },
    ],
  },
]

// A column on wide screens (which can collapse to icons) and a drawer below 900px.
function Sidebar({ open, collapsed, onToggleCollapse, onClose, closeRef }) {
  const { pathname } = useLocation()
  const classes = ['side', open && 'side--open', collapsed && 'side--collapsed'].filter(Boolean).join(' ')

  return (
    <aside className={classes} id="side">
      <div className="side__top">
        <Link to="/home" className="side__brand" onClick={onClose} aria-label="Polaris home">
          <Logo />
          <span className="side__text">Polaris</span>
        </Link>
        <IconButton
          label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className="side__collapse"
          onClick={onToggleCollapse}
        >
          <IconChevronLeft size={18} />
        </IconButton>
        <button type="button" className="icon-btn side__close" aria-label="Close menu" onClick={onClose} ref={closeRef}>
          <IconClose size={20} />
        </button>
      </div>

      <nav className="side__nav" aria-label="Main">
        {GROUPS.map((group) => (
          <div className="side__group" key={group.label || 'top'}>
            {group.label && <p className="side__heading">{group.label}</p>}
            <ul>
              {group.items.map(({ to, label, icon: Icon, covers }) => {
                const covered = covers?.includes(pathname)
                return (
                  <li key={to}>
                    <NavLink
                      to={to}
                      onClick={onClose}
                      title={collapsed ? label : undefined}
                      className={({ isActive }) => `side__link ${isActive || covered ? 'side__link--on' : ''}`}
                    >
                      <Icon size={18} className="side__icon" />
                      <span className="side__text">{label}</span>
                    </NavLink>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </nav>

      <AccountMenu onNavigate={onClose} />
    </aside>
  )
}

export default Sidebar

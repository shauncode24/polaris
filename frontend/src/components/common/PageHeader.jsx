import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import ThemeToggle from '../auth/ThemeToggle'
import EmailConfirmationBanner from '../auth/EmailConfirmationBanner'
import Button from './Button'
import Menu from './Menu'
import './PageHeader.css'

// The heading of every signed-in page. `crumbs` are the places above this page:
// {label, to?}. `primary` is any element; `secondary` is [{label, onClick, disabled?}].
function PageHeader({ title, description, crumbs = [], primary, secondary = [] }) {
  useEffect(() => {
    document.title = `${title} · Polaris`
    return () => { document.title = 'Polaris' }
  }, [title])

  return (
    <>
      <header className="page-header">
        <div className="page-header__text">
          <nav className="page-header__crumbs" aria-label="Breadcrumb">
            <ol>
              {crumbs.map((crumb) => (
                <li key={crumb.label}>
                  {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : crumb.label}
                </li>
              ))}
              <li aria-current="page">{title}</li>
            </ol>
          </nav>
          <h1 className="page-header__title">{title}</h1>
          {description && <p className="page-header__description">{description}</p>}
        </div>
        <div className="page-header__actions">
          {secondary.map((action) => (
            <Button
              key={action.label}
              variant="outline"
              className="page-header__secondary"
              onClick={action.onClick}
              disabled={action.disabled}
            >
              {action.label}
            </Button>
          ))}
          {primary}
          {/* On phones the secondary actions move into this menu. */}
          {secondary.length > 0 && <div className="page-header__more"><Menu label="More actions" actions={secondary} /></div>}
          <div className="page-header__theme"><ThemeToggle /></div>
        </div>
      </header>
      <EmailConfirmationBanner />
    </>
  )
}

export default PageHeader

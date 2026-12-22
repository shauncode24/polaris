import { Link } from 'react-router-dom'
import Logo from '../layout/Logo'
import { IconArrowRight } from '../icons/Icons'
import './AuthImagePanel.css'

function AuthImagePanel() {
  return (
    <aside className="auth-image">
      <div className="auth-image__top">
        <span className="auth-image__brand">
          <Logo />
          Polaris
        </span>
        <Link to="/" className="auth-image__back">
          Back to website <IconArrowRight size={14} />
        </Link>
      </div>

      <div className="auth-image__caption">
        <p>Apply with what</p>
        <p className="auth-image__caption-script">you can prove.</p>
      </div>
    </aside>
  )
}

export default AuthImagePanel
import { useNavigate } from 'react-router-dom'
import InfoCard from '../common/InfoCard'
import { IconBell } from '../icons/DashboardIcons'
import './NudgesCard.css'

// TODO: there is no /nudges endpoint yet. This one fixed nudge is the only rule
// that always holds before a goal exists, so it claims nothing untrue.
function NudgesCard() {
  const navigate = useNavigate()

  return (
    <InfoCard
      icon={IconBell}
      title="Nudges"
      badge={<span className="nudges-card__count">1</span>}
    >
      <div className="nudges-card__item">
        <p className="nudges-card__item-title">Set a goal to unlock your roadmap</p>
        <p className="nudges-card__item-body">Polaris needs a target to focus your recommendations.</p>
        <button type="button" className="nudges-card__item-cta" onClick={() => navigate('/career-planner')}>
          Set a goal
        </button>
      </div>
    </InfoCard>
  )
}

export default NudgesCard
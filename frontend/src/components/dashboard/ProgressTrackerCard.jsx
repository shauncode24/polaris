import { useNavigate } from 'react-router-dom'
import InfoCard from '../common/InfoCard'
import { IconChartBar } from '../icons/DashboardIcons'
import './ProgressTrackerCard.css'

// There is no profile history endpoint to draw a chart from, and a chart of
// made-up bars would pass for real data. Add one when the endpoint exists.
function ProgressTrackerCard() {
  const navigate = useNavigate()

  return (
    <InfoCard icon={IconChartBar} iconTone="accent" title="Progress tracker">
      <p className="progress-tracker__hint">Source deltas and confidence over time</p>
      <p className="progress-tracker__note">
        Not enough synced history yet to chart real progress. Sync your sources again in a few
        days once you have a baseline to compare against.
      </p>
      <button type="button" className="progress-tracker__link" onClick={() => navigate('/build-profile?step=sources')}>
        View full snapshot history →
      </button>
    </InfoCard>
  )
}

export default ProgressTrackerCard
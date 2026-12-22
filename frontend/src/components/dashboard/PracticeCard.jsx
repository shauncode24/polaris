import { Link } from 'react-router-dom'
import Button from '../common/Button'
import EmptyState from '../common/EmptyState'
import { CATEGORY_LABELS } from '../interview/kit/labels'
import Panel, { Loaded } from './Panel'

function Progress({ progress, to }) {
  const { practised, total, weakest } = progress
  return (
    <>
      <div className="home-line">
        <span>Questions practised</span>
        <strong>{practised} of {total}</strong>
      </div>
      <div className="home-bar" aria-hidden="true">
        <i style={{ width: `${total ? (practised / total) * 100 : 0}%` }} />
      </div>
      {weakest && <p>Weakest area: <strong>{CATEGORY_LABELS[weakest]}</strong></p>}
      <div className="home-actions">
        <Button as={Link} to={to} variant="outline">
          {practised ? 'Continue practising' : 'Start practising'}
        </Button>
      </div>
    </>
  )
}

// How far the target job's interview kit has been practised. `kit` is null when
// it couldn't be checked.
function PracticeCard({ job, kit, progress, onRetry }) {
  const to = job ? `/interview-kit?jobId=${job.id}` : '/job-intelligence?add=1'
  return (
    <Panel title="Interview practice" to="/interview" linkLabel="Practice coach">
      {!job ? (
        <EmptyState compact message="Add a job to get questions for it." ctaLabel="Add a job" ctaTo={to} />
      ) : kit === null ? (
        <EmptyState compact message="Couldn't check for an interview kit." ctaLabel="Try again" onCta={onRetry} />
      ) : !kit ? (
        <EmptyState compact message="No interview kit for this job yet." ctaLabel="Make an interview kit" ctaTo={to} />
      ) : (
        <Loaded what="your practice progress" state={progress}>
          {(data) => <Progress progress={data} to={to} />}
        </Loaded>
      )}
    </Panel>
  )
}

export default PracticeCard

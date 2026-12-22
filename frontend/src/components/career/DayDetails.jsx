import TaskList from './TaskList'

// Everything about one day of the plan except its heading.
function DayDetails({ plan, day, onTick, showReason = false }) {
  return (
    <div className="plan-day__details">
      <TaskList plan={plan} day={day} onTick={onTick} />
      {(day.estimated_time || day.deliverable) && (
        <dl className="plan-facts">
          {day.estimated_time && <div><dt>Time</dt><dd>{day.estimated_time}</dd></div>}
          {day.deliverable && <div><dt>Result</dt><dd>{day.deliverable}</dd></div>}
        </dl>
      )}
      {day.links?.length > 0 && (
        <p className="plan-links">
          <span>LeetCode:</span>
          {day.links.map((link) => (
            <a key={link.topic} href={link.url} target="_blank" rel="noopener noreferrer">{link.topic}</a>
          ))}
        </p>
      )}
      {showReason && day.rationale && <p className="plan-note">Why: {day.rationale}</p>}
      {showReason && day.source === 'fallback' && (
        <p className="plan-note">The AI couldn&apos;t plan this day, so it holds a simple suggestion.</p>
      )}
    </div>
  )
}

export default DayDetails

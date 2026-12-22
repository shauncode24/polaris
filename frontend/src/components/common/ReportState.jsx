import ErrorMessage from './ErrorMessage'
import LoadError from './LoadError'
import Working from './Working'

// What a `useReport` is doing, or why it failed. Nothing once it is done.
function ReportState({ state, what, title }) {
  const { report, running, error, run } = state
  if (running) return <Working title={title} />
  if (!error) return null
  return report
    ? <ErrorMessage onRetry={() => run(true)}>{error}</ErrorMessage>
    : <LoadError what={what} reason={error} onRetry={() => run()} />
}

export default ReportState

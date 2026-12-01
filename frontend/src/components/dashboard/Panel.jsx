import { Link } from 'react-router-dom'
import Card from '../common/Card'
import Loading from '../common/Loading'
import LoadError from '../common/LoadError'

// A card on Home: a heading, a link to the page it summarises, and the summary.
function Panel({ title, to, linkLabel, children }) {
  return (
    <Card as="section" className="home-panel">
      <div className="home-panel__head">
        <h2>{title}</h2>
        {to && <Link className="home-link" to={to}>{linkLabel}</Link>}
      </div>
      {children}
    </Card>
  )
}

// What a `useLoad` answer shows: `children` is called once the data is in.
export function Loaded({ what, state, children }) {
  if (state.error) return <LoadError compact what={what} reason={state.error} onRetry={state.reload} />
  if (!state.data) return <Loading compact what={what} />
  return children(state.data)
}

export default Panel

import { useState } from 'react'
import Button from './Button'

// The first `limit` of a long list, and a button for the rest. `children`
// draws the items it is given.
function ShowMore({ items, limit, children }) {
  const [all, setAll] = useState(false)
  return (
    <>
      {children(all ? items : items.slice(0, limit))}
      {items.length > limit && (
        <div>
          <Button type="button" variant="outline" size="sm" aria-expanded={all} onClick={() => setAll(!all)}>
            {all ? 'Show fewer' : `View all ${items.length}`}
          </Button>
        </div>
      )}
    </>
  )
}

export default ShowMore

import { useEffect, useId, useState } from 'react'
import './States.css'

function clock(seconds) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}

// Long-running work. The server reports no progress, so only the time so far is
// shown, counted from when this appeared.
function Working({ title }) {
  const titleId = useId()
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    const started = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - started) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [])

  return (
    <div className="working">
      <div role="status">
        <p className="working__title" id={titleId}>{title}</p>
        <p className="working__hint">Working… this can take a minute</p>
      </div>
      <p className="working__time">{clock(seconds)} elapsed</p>
      <div className="working__bar" role="progressbar" aria-labelledby={titleId}><i /></div>
    </div>
  )
}

export default Working

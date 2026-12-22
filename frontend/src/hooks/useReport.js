import { useCallback, useEffect, useState } from 'react'

// A saved report that is written the first time it is asked for. `fetch` is a
// memoised function: `fetch(regenerate)` returns a promise.
export function useReport(fetch) {
  const [report, setReport] = useState(null)
  const [running, setRunning] = useState(true)
  const [error, setError] = useState('')

  const run = useCallback(async (regenerate = false, isCurrent = () => true) => {
    setRunning(true)
    setError('')
    try {
      const answer = await fetch(regenerate)
      if (isCurrent()) setReport(answer)
    } catch (err) {
      if (isCurrent()) setError(err.message)
    } finally {
      if (isCurrent()) setRunning(false)
    }
  }, [fetch])

  useEffect(() => {
    let current = true
    run(false, () => current)
    return () => { current = false }
  }, [run])

  return { report, running, error, run }
}

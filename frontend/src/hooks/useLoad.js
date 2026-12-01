import { useEffect, useState } from 'react'

// One request's answer. `load` is a memoised function that returns a promise, or
// null when there is nothing to ask for. An answer to an earlier `load` is
// never shown for a newer one.
export function useLoad(load) {
  const [state, setState] = useState({ load: null, data: null, error: '' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!load) return undefined
    let cancelled = false
    setState({ load, data: null, error: '' })
    load()
      .then((data) => { if (!cancelled) setState({ load, data, error: '' }) })
      .catch((err) => { if (!cancelled) setState({ load, data: null, error: err.message }) })
    return () => { cancelled = true }
  }, [load, attempt])

  const current = state.load === load
  return {
    data: current ? state.data : null,
    error: current ? state.error : '',
    reload: () => setAttempt((n) => n + 1),
  }
}

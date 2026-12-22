// The slow work this tab has started and is waiting for, so that it can be
// shown on whichever page the reader goes to meanwhile.
const running = new Map() // job id → { id, kind, path }
const listeners = new Set()
let list = []

function announce(ended) {
  list = [...running.values()]
  listeners.forEach((listener) => listener(ended))
}

// Returns the function to call with whether it worked, once it is over.
export function workStarted(id, kind) {
  const { pathname, search } = window.location
  const work = { id, kind, path: pathname + search }
  running.set(id, work)
  announce()
  return (ok) => {
    // Two requests can wait for the same work: it ends once.
    if (running.delete(id)) announce({ ...work, ok })
  }
}

export const runningWork = () => list

// `listener` gets the work that has just ended, or nothing when some started.
export function onWorkChange(listener) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

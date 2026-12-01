// The server lists the primary target first; Home also needs the jobs by date.
export function newestFirst(jobs) {
  return [...jobs].sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
}

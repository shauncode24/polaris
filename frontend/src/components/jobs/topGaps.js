const SEVERITY_ORDER = { critical: 0, moderate: 1, minor: 2 }

// The three that matter most: missing skills first, then partly shown ones.
export function topGaps(report) {
  const order = report.priority_order || []
  const rank = (gap) => (order.includes(gap.skill) ? order.indexOf(gap.skill) : order.length)
  const sorted = (gaps = []) => [...gaps].sort((a, b) => (
    (SEVERITY_ORDER[a.severity] ?? 3) - (SEVERITY_ORDER[b.severity] ?? 3) || rank(a) - rank(b)
  ))
  return [
    ...sorted(report.missing).map((gap) => ({ skill: gap.skill, label: 'Missing' })),
    ...sorted(report.partial).map((gap) => ({ skill: gap.skill, label: 'Partial' })),
  ].slice(0, 3)
}

// The kinds of source behind a skill, from the lines the server gives for it,
// such as "GitHub: my-repo" or "Experience: Intern at Acme". A project or role
// came from wherever the profile's entry of that name did.
export function skillSources(skill, { projects, experiences }) {
  const from = skill.sources.flatMap((line) => {
    if (line.startsWith('GitHub:')) return ['github']
    if (line.startsWith('LeetCode')) return ['leetcode']
    if (line.startsWith('LinkedIn')) return ['linkedin']
    if (line === 'Certificate') return ['certificate']
    const entry = projects.find((p) => line === `Project: ${p.name}`)
      || experiences.find((e) => line === `Experience: ${e.title} at ${e.company}`)
    return entry?.sources || []
  })
  return [...new Set(from)]
}

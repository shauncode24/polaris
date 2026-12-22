import AxeBuilder from '@axe-core/playwright'
import { expect, settled, signIn, test } from './demo'

const PUBLIC = ['/', '/login', '/signup', '/forgot-password', '/reset-password', '/confirm-email', '/no-such-page']
const TABS = {
  '/home': [], '/account': [], '/career-planner': [], '/interview': [], '/job-intelligence': [], '/build-profile': [],
  '/profile': ['sources'],
  '/resume': ['checks', 'review', 'skills', 'story'],
  '/projects': ['improve', 'summary'],
  '/github': ['skills', 'repositories', 'activity'],
  '/leetcode': ['topics', 'readiness', 'progress'],
  '/identity': ['evidence', 'weekly', 'history'],
  '/job': [], '/jobs': [], '/tailored-resume': [], '/interview-kit': [],
}

// What a reader needs of any page: it fits the screen, and it can be read by
// everyone and used with a screen reader. Returns what is wrong.
async function faults(page, path) {
  await page.goto(path)
  await settled(page)
  const tooWide = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  const found = violations.map((rule) => `${path} ${rule.id}: ${rule.nodes.slice(0, 3).map((node) => node.target).join(', ')}`)
  return tooWide ? [`${path} is wider than the screen`, ...found] : found
}

async function check(page, paths) {
  const found = []
  for (const path of paths) found.push(...await faults(page, path))
  expect(found).toEqual([])
}

test('public pages', async ({ page }) => { await check(page, PUBLIC) })

const paths = Object.entries(TABS).flatMap(([path, tabs]) => [path, ...tabs.map((tab) => `${path}?tab=${tab}`)])
const half = Math.ceil(paths.length / 2)
for (const [name, part] of [['first', paths.slice(0, half)], ['second', paths.slice(half)]]) {
  test(`signed-in pages, ${name} half`, async ({ page }) => {
    test.setTimeout(180_000)
    await signIn(page)
    await check(page, part)
  })
}

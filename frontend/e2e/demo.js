import { test as base, expect } from '@playwright/test'

export { expect }

// A page that fails the test if it logs an error. A 404 only says that
// something hasn't been made yet, and a 401 that no one has signed in.
export const test = base.extend({
  page: async ({ page }, run) => {
    const problems = []
    await page.route(/accounts\.google\.com|fonts\.g/, (route) => route.abort())
    page.on('pageerror', (error) => problems.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error' && !/status of 40[14]|ERR_FAILED/.test(message.text())) problems.push(message.text())
    })
    await run(page)
    expect(problems).toEqual([])
  },
})

export async function signIn(page) {
  await page.goto('/login')
  await page.getByLabel('Email').fill('asha.rao@example.com')
  await page.getByLabel('Password', { exact: true }).fill('a-demo-password')
  await page.getByRole('button', { name: 'Log in', exact: true }).click()
  await page.waitForURL('**/home')
}

export async function settled(page) {
  await page.waitForLoadState('networkidle')
  await expect(page.locator('.loading, .working')).toHaveCount(0, { timeout: 30_000 })
}

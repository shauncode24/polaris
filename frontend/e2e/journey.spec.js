import { expect, signIn, test } from './demo'

test.beforeEach(async ({ page }) => { await signIn(page) })

test('add a job, see the match, and get a resume and a kit for it', async ({ page }) => {
  await page.goto('/job-intelligence?add=1')
  await page.locator('textarea').fill(`Data Engineer at Fern Analytics ${Date.now()}. You will build Python and SQL pipelines with Airflow.`)
  await page.getByRole('button', { name: 'Extract' }).click()
  await page.waitForURL(/\/job\?jobId=/, { timeout: 30_000 })

  const tab = (name) => page.locator('.tabs').getByRole('link', { name, exact: true }).click()
  await tab('My match')
  await expect(page.getByText(/% match/).first()).toBeVisible({ timeout: 30_000 })
  await tab('Tailored resume')
  await page.getByRole('button', { name: /resume/i }).filter({ hasText: /create|make|generate|write/i }).first().click()
  await expect(page.getByText('Asha Rao').last()).toBeVisible({ timeout: 30_000 })
  await tab('Interview kit')
  await page.getByRole('button', { name: /generate|create|make/i }).first().click()
  await expect(page.getByRole('tablist', { name: 'Question categories' })).toBeVisible({ timeout: 30_000 })

  await page.getByRole('button', { name: 'Delete job' }).first().click()
  await page.getByRole('dialog').getByRole('button', { name: 'Delete job' }).click()
  await page.waitForURL(/job-intelligence/)
})

test('ask the coach, correct the answer, and find it again', async ({ page }) => {
  const question = `Why this role? ${Date.now()}`
  await page.goto('/interview')
  await page.getByLabel('Interview question').fill(question)
  await page.keyboard.press('Enter')
  await expect(page.getByText('Model answer and coaching')).toBeVisible({ timeout: 30_000 })
  await page.getByRole('button', { name: "That's not quite right" }).click()
  await page.getByLabel(/What was wrong/).fill('I was one of three developers.')
  await page.getByRole('button', { name: 'Submit correction' }).click()
  await expect(page.locator('.status-chip', { hasText: 'Revised' })).toBeVisible({ timeout: 30_000 })
  await page.reload()
  await page.getByRole('button', { name: new RegExp(question.replace('?', '\\?')) }).first().click()
  await expect(page.locator('.coach-answer')).toHaveCount(2)
})

test('work goes on when its page is left', async ({ page }) => {
  await page.goto('/identity')
  await page.getByRole('button', { name: 'Refresh', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Refreshing…' })).toBeVisible()
  await page.getByRole('link', { name: 'Projects', exact: true }).first().click()
  await expect(page.getByText('Your engineering identity is up to date.')).toBeVisible({ timeout: 30_000 })
})

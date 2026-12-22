import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { json, stubServer } from '../test/server'
import { apiFetch } from './client'
import { onWorkChange, runningWork } from './runningWork'

beforeEach(() => { vi.useFakeTimers() })
afterEach(() => { vi.useRealTimers() })

const URL = 'http://api.test/slow'
const accepted = () => json(202, { job_id: 'j1', kind: 'resume_review' })
const finish = async (promise) => {
  promise.catch(() => {}) // looked at below
  await vi.advanceTimersByTimeAsync(60_000)
  return promise
}

test('slow work resolves with its own result', async () => {
  const states = [{ status: 'running' }, { status: 'succeeded', result: { score: 7 } }]
  stubServer({ 'POST /slow': accepted, 'GET /background-jobs/j1': () => states.shift() })
  const ended = vi.fn()
  const stop = onWorkChange((work) => work && ended(work.kind, work.ok))

  const promise = apiFetch(URL, { method: 'POST' })
  await vi.advanceTimersByTimeAsync(100)
  expect(runningWork()).toMatchObject([{ id: 'j1', kind: 'resume_review' }])

  const response = await finish(promise)
  expect(await response.json()).toEqual({ score: 7 })
  expect(runningWork()).toEqual([])
  expect(ended).toHaveBeenCalledExactlyOnceWith('resume_review', true)
  stop()
})

test('work that failed answers as the request would have', async () => {
  stubServer({ 'POST /slow': accepted, 'GET /background-jobs/j1': { status: 'failed', error_status: 400, error_detail: 'No resume yet.' } })
  const response = await finish(apiFetch(URL, { method: 'POST' }))
  expect(response.status).toBe(400)
  expect(await response.json()).toEqual({ detail: 'No resume yet.' })
})

test('a short server failure does not lose the work', async () => {
  const answers = [json(502, {}), json(429, {}), { status: 'succeeded', result: 1 }]
  stubServer({ 'POST /slow': accepted, 'GET /background-jobs/j1': () => answers.shift() })
  expect((await finish(apiFetch(URL, { method: 'POST' }))).status).toBe(200)
})

test('it waits as long as the connection is gone', async () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  let reachable = false
  stubServer({
    'POST /slow': accepted,
    'GET /background-jobs/j1': () => {
      if (!reachable) throw new Error('offline')
      return { status: 'succeeded', result: 1 }
    },
  })
  const promise = apiFetch(URL, { method: 'POST' })
  await vi.advanceTimersByTimeAsync(300_000)
  reachable = true
  online.mockReturnValue(true)
  expect((await finish(promise)).status).toBe(200)
})

test('it gives up when the server stays unreachable', async () => {
  stubServer({ 'POST /slow': accepted, 'GET /background-jobs/j1': () => { throw new Error('refused') } })
  await expect(finish(apiFetch(URL, { method: 'POST' }))).rejects.toThrow("Can't reach Polaris")
  expect(runningWork()).toEqual([])
})

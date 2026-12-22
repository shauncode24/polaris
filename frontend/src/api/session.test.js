import { beforeEach, expect, test, vi } from 'vitest'
import { json, stubServer } from '../test/server'

const ASHA = { id: '1', email: 'asha@example.test' }
const as = (token) => ({ headers: { Authorization: `Bearer ${token}` } })
const DATA = 'http://api.test/data'

let session
beforeEach(async () => {
  vi.resetModules()
  session = await import('./session')
  await session.startSession(async () => ({ access_token: 'old', user: ASHA }))
})

// The server takes only the token `new`.
const guarded = ({ token }) => (token === 'new' ? { ok: true } : json(401, {}))

test('an expired token is renewed once for all waiting requests', async () => {
  const requests = stubServer({ 'GET /data': guarded, 'POST /auth/refresh': { access_token: 'new', user: ASHA } })

  const responses = await Promise.all([1, 2, 3].map(() => session.authFetch(DATA, as('old'))))

  expect(responses.map((response) => response.status)).toEqual([200, 200, 200])
  expect(requests.filter(({ route }) => route === 'POST /auth/refresh')).toHaveLength(1)
})

test('a session the server has ended signs the user out', async () => {
  const seen = []
  session.onSessionChange((current) => seen.push(current?.user.id ?? null))
  stubServer({ 'GET /data': json(401, {}), 'POST /auth/refresh': json(401, {}) })

  expect((await session.authFetch(DATA, as('old'))).status).toBe(401)
  expect(seen).toEqual(['1', null])
})

test('a renewal that fails for another reason keeps the user signed in', async () => {
  const seen = []
  session.onSessionChange((current) => seen.push(current?.user.id ?? null))
  stubServer({ 'GET /data': json(401, {}), 'POST /auth/refresh': json(503, {}) })

  await expect(session.authFetch(DATA, as('old'))).rejects.toThrow("Couldn't check your sign-in")
  expect(seen).toEqual(['1'])
})

test('signing out counts even when the server cannot be told', async () => {
  const requests = stubServer({ 'POST /auth/logout': () => { throw new Error('offline') }, 'POST /auth/refresh': { access_token: 'new', user: ASHA } })

  await session.endSession()

  expect(await session.renewSession()).toBeNull()
  expect(requests.some(({ route }) => route === 'POST /auth/refresh')).toBe(false)
})

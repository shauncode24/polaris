import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, expect, test, vi } from 'vitest'
import { ToastProvider } from '../contexts/ToastContext'
import { json, stubServer } from '../test/server'
import InterviewPrepPage from './InterviewPrepPage'

vi.mock('../contexts/AuthContext', () => ({ useAuth: () => ({ token: 't', user: { id: '1' } }) }))
vi.mock('../components/common/PageHeader', () => ({ default: ({ title, primary }) => <header><h1>{title}</h1>{primary}</header> }))

const JOB = { id: 'job-1', role: 'Backend Engineer', company: 'Northwind', is_primary: true }
const answer = (fields) => ({
  response_id: 'r1', session_id: 's1', question: 'Why us?', answer: 'Because of ledgers.', target_role: 'Backend Engineer',
  target_company: 'Northwind', job_intelligence_id: 'job-1', ...fields,
})
let server
beforeEach(() => {
  server = {
    'GET /job-intelligence': [JOB], 'GET /identity': json(404, {}), 'GET /interview/sessions': [],
    'GET /company-notes?company=Northwind': [],
  }
})

async function open() {
  const requests = stubServer(server)
  render(<MemoryRouter><ToastProvider><InterviewPrepPage /></ToastProvider></MemoryRouter>)
  await screen.findByText('What would you like to practise?')
  return requests
}
const ask = (question) => userEvent.type(screen.getByLabelText('Interview question'), `${question}{Enter}`)

test('a question goes out with the primary target, and General practice without one', async () => {
  server['POST /interview/ask'] = answer()
  const requests = await open()
  await ask('Why us?')
  await screen.findByText('Because of ledgers.')
  await userEvent.click(screen.getByText('Clear'))
  await ask('And now?')
  await waitFor(() => expect(screen.getAllByText('Because of ledgers.')).toHaveLength(2))

  const [first, second] = requests.filter(({ route }) => route === 'POST /interview/ask').map(({ body }) => body)
  expect(first).toMatchObject({ job_intelligence_id: 'job-1', general: false, session_id: null })
  expect(second).toMatchObject({ job_intelligence_id: null, target_role: null, general: true, session_id: 's1' })
})

test('an answer that arrives after a new session was started is not shown in it', async () => {
  let reply
  server['POST /interview/ask'] = () => new Promise((resolve) => { reply = () => resolve(json(200, answer())) })
  const requests = await open()
  await ask('Why us?')
  await userEvent.click(screen.getByText('New session'))
  reply()
  await new Promise((resolve) => { setTimeout(resolve, 50) })
  expect(screen.queryByText('Because of ledgers.')).toBeNull()
  expect(screen.getByText('What would you like to practise?')).toBeDefined()

  await ask('Something else') // starts a session of its own
  expect(requests.filter(({ route }) => route === 'POST /interview/ask').at(-1).body.session_id).toBeNull()
})

test('a failed question can be tried again, with its reference shown', async () => {
  const replies = [json(502, { detail: { error_type: 'generation_degraded', message: 'The AI is busy.', trace_id: 'abcdef1234' } }), json(200, answer())]
  server['POST /interview/ask'] = () => replies.shift()
  await open()
  await ask('Why us?')
  await screen.findByText('The AI is busy. (Reference abcdef12)')
  await userEvent.click(screen.getByText('Try again'))
  await screen.findByText('Because of ledgers.')
  expect(screen.queryByText(/The AI is busy/)).toBeNull()
})

test('an answer in a reopened session can be corrected', async () => {
  server['GET /interview/sessions'] = [{ id: 'r1', session_id: 's1', question: 'Why us?', target_role: 'Backend Engineer', target_company: 'Northwind', created_at: '2026-12-01T10:00:00Z' }]
  server['GET /interview/sessions/s1'] = [answer()]
  server['POST /interview/correct'] = answer({ response_id: 'r2', correction_of: 'r1', answer: 'Revised.' })
  const requests = await open()
  await userEvent.click(await screen.findByText('Why us?'))
  await userEvent.click(await screen.findByText("That's not quite right"))
  await userEvent.type(screen.getByLabelText(/What was wrong/), 'I was not the lead')
  await userEvent.click(screen.getByText('Submit correction'))
  await screen.findByText('Revised.')
  expect(requests.find(({ route }) => route === 'POST /interview/correct').body).toEqual({ parent_response_id: 'r1', correction: 'I was not the lead' })
})

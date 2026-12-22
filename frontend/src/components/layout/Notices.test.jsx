import { act, render, screen } from '@testing-library/react'
import { Link, MemoryRouter } from 'react-router-dom'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import { workStarted } from '../../api/runningWork'
import { ToastProvider } from '../../contexts/ToastContext'
import Notices from './Notices'

function show(path) {
  window.history.replaceState(null, '', '/resume?tab=review') // where the work starts
  render(
    <MemoryRouter initialEntries={[path]}>
      <ToastProvider><Notices /><Link to="/projects">Projects</Link></ToastProvider>
    </MemoryRouter>,
  )
}
const start = (kind) => {
  let finished
  act(() => { finished = workStarted('j1', kind) })
  return (ok) => act(() => finished(ok))
}

test('work is announced only away from its own page', async () => {
  show('/resume')
  const finished = start('resume_review')
  expect(screen.queryByText(/Still working/)).toBeNull()

  await userEvent.click(screen.getByText('Projects'))
  expect(screen.getByText(/Still working: the resume review/)).toBeDefined()
  expect(screen.getByText('Go back to it').getAttribute('href')).toBe('/resume?tab=review')

  finished(true)
  expect(screen.queryByText(/Still working/)).toBeNull()
  expect(screen.getByText('The resume review is ready.')).toBeDefined()
})

test('a failure is told, for work whose page reports only success too', () => {
  show('/projects')
  start('github_sync')(true)
  expect(screen.queryByText(/GitHub sync/)).toBeNull()
  start('github_sync')(false)
  expect(screen.getByText('The GitHub sync: something went wrong.')).toBeDefined()
})

test('losing the connection is said until it is back', () => {
  const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false)
  show('/projects')
  expect(screen.getByText(/You're offline/)).toBeDefined()
  online.mockReturnValue(true)
  act(() => { window.dispatchEvent(new Event('online')) })
  expect(screen.queryByText(/You're offline/)).toBeNull()
})

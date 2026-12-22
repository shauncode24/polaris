import { API_BASE_URL, saveFile } from './client'
import { authFetch } from './session'

async function handle(response) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    throw new Error((typeof data.detail === 'string' && data.detail) || 'Something went wrong.')
  }
  return data
}

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// Saves a zip of everything held about the user.
export async function downloadMyData(token) {
  const response = await authFetch(`${API_BASE_URL}/account/export`, { headers: authHeaders(token) })
  if (!response.ok) await handle(response) // throws with the server's message
  await saveFile(response, 'polaris-data.zip')
}

// `confirmation` is { password }, or { email } for an account without one.
export function deleteAccount(token, confirmation) {
  return authFetch(`${API_BASE_URL}/account`, {
    method: 'DELETE',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify(confirmation),
  }).then(handle)
}

// { used, limit } for today; `limit` is null when there is none.
export function getAiUsage(token) {
  return authFetch(`${API_BASE_URL}/account/ai-usage`, { headers: authHeaders(token) }).then(handle)
}

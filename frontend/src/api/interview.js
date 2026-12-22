// frontend/src/api/interview.js
import { API_BASE_URL, apiFetch } from './client'
import { authFetch } from './session'

/**
 * Reads backend responses: a plain error, whose detail is a string or a list of
 * problems, or a degraded-service error (502) whose detail is
 * {error_type, message, trace_id}, thrown with those fields so that callers can
 * tell the kinds apart without parsing text.
 */
async function handle(response) {
  const data = await response.json().catch(() => ({}))
  if (!response.ok) {
    const detail = data.detail
    // Degraded-service error
    if (detail && typeof detail === 'object' && detail.error_type) {
      const err = new Error(detail.message || 'Generation service temporarily unavailable.')
      err.error_type = detail.error_type
      err.trace_id = detail.trace_id || null
      throw err
    }
    // Standard FastAPI error (string detail or validation array)
    const msg =
      (typeof detail === 'string' && detail) ||
      (Array.isArray(detail) && detail[0]?.msg) ||
      data.reason ||
      'Something went wrong.'
    throw new Error(msg)
  }
  return data
}

function authHeaders(token) {
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// `target` is {role, company, jobId}; an empty one asks for a general answer,
// written for no particular job.
export function askInterviewQuestion(token, { question, target, sessionId }) {
  return apiFetch(`${API_BASE_URL}/interview/ask`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({
      question,
      target_role: target.role || null,
      target_company: target.company || null,
      job_intelligence_id: target.jobId,
      general: !target.role && !target.company && !target.jobId,
      session_id: sessionId,
    }),
  }).then(handle)
}

export function correctInterviewResponse(token, { parentResponseId, correction }) {
  return apiFetch(`${API_BASE_URL}/interview/correct`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders(token) },
    body: JSON.stringify({
      parent_response_id: parentResponseId,
      correction,
    }),
  }).then(handle)
}

export function listInterviewSessions(token) {
  return authFetch(`${API_BASE_URL}/interview/sessions`, {
    headers: authHeaders(token),
  }).then(handle)
}

export function getInterviewSessionThread(token, sessionId) {
  return authFetch(`${API_BASE_URL}/interview/sessions/${sessionId}`, {
    headers: authHeaders(token),
  }).then(handle)
}

export async function deleteInterviewSession(token, sessionId) {
  const response = await authFetch(`${API_BASE_URL}/interview/sessions/${sessionId}`, {
    method: 'DELETE',
    headers: authHeaders(token),
  })
  if (!response.ok) await handle(response)
}

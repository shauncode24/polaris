import { vi } from 'vitest'

export const json = (status, body) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// Stands in for the server: `routes` maps "METHOD /path" to a body, a Response
// or a function of the request. Returns the requests made, as { route, body, token }.
export function stubServer(routes) {
  const requests = []
  vi.stubGlobal('fetch', vi.fn(async (url, options = {}) => {
    const route = `${options.method ?? 'GET'} ${String(url).replace('http://api.test', '')}`
    const request = {
      route,
      body: options.body && JSON.parse(options.body),
      token: options.headers?.Authorization?.replace('Bearer ', ''),
    }
    requests.push(request)
    if (!Object.hasOwn(routes, route)) return json(404, { detail: `No answer for ${route}` })
    const answer = typeof routes[route] === 'function' ? await routes[route](request) : routes[route]
    return answer instanceof Response ? answer : json(200, answer)
  }))
  return requests
}

// The face tracker's worker runs with the network shut, apart from reading our own files. MediaPipe Tasks sends usage
// metrics to Google: its README's privacy notice says so, and tasks-vision 1.4.0 POSTs them to
// odml.pa.googleapis.com/v1/log every 60 s and when the tracker closes, with no option to turn it off. Nothing derived
// from the camera may leave the page, so every request but a GET of a same-origin file is refused here.

/** A request the tracker may make: reading a file from our own site. */
export function allowRequest(url: string, method: string, origin: string): boolean {
  try {
    return new URL(url, origin).origin === origin && (method === 'GET' || method === 'HEAD')
  } catch {
    return false
  }
}

type NetworkScope = {
  location: { origin: string }
  fetch: typeof fetch
  XMLHttpRequest?: typeof XMLHttpRequest
  WebSocket?: unknown
  EventSource?: unknown
}

const refusal = () => new TypeError('The face tracker may not use the network.')

/** Replaces the scope's network functions with ones that refuse anything `allowRequest` does not allow. */
export function shutNetwork(scope: NetworkScope, onBlocked: (url: string) => void) {
  const origin = scope.location.origin
  const realFetch = scope.fetch.bind(scope)
  scope.fetch = (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input)
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()
    if (allowRequest(url, method, origin)) return realFetch(input, init)
    onBlocked(url)
    return Promise.reject(refusal())
  }
  const RealXHR = scope.XMLHttpRequest
  if (RealXHR)
    scope.XMLHttpRequest = class extends RealXHR {
      open(method: string, url: string | URL, async = true, user?: string | null, password?: string | null) {
        if (!allowRequest(String(url), method.toUpperCase(), origin)) {
          onBlocked(String(url))
          throw refusal()
        }
        super.open(method, url, async, user, password)
      }
    }
  const closed = function () {
    throw refusal()
  }
  if ('WebSocket' in scope) scope.WebSocket = closed
  if ('EventSource' in scope) scope.EventSource = closed
}

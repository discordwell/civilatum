// MediaPipe Tasks 1.4.0 posts usage metrics to Google from inside the tracker. The face spike shipped without a guard;
// this keeps the worker from sending them, or anything else, off our site.
import { describe, expect, it } from 'vitest'
import { shutNetwork } from './offline'

const ORIGIN = 'https://discordwell.com'
const TELEMETRY = 'https://odml.pa.googleapis.com/v1/log'

function scope() {
  const sent: string[] = []
  const s = {
    location: { origin: ORIGIN },
    fetch: (async (input: RequestInfo | URL, init?: RequestInit) => {
      sent.push(`${init?.method ?? 'GET'} ${String(input)}`)
      return new Response('ok')
    }) as typeof fetch,
    WebSocket: class {},
  }
  const blocked: string[] = []
  shutNetwork(s, (url) => blocked.push(url))
  return { s, sent, blocked }
}

describe('the tracker worker network guard', () => {
  it("refuses MediaPipe's metrics and anything else off our site", async () => {
    const { s, sent, blocked } = scope()
    await expect(s.fetch(TELEMETRY, { method: 'POST', body: 'x' })).rejects.toThrow(TypeError)
    await expect(s.fetch('https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm/x.wasm')).rejects.toThrow()
    await expect(s.fetch(new Request(TELEMETRY, { method: 'POST' }))).rejects.toThrow()
    expect(() => new (s.WebSocket as unknown as new (url: string) => unknown)('wss://example.com')).toThrow()
    expect(sent).toEqual([])
    expect(blocked).toEqual([TELEMETRY, 'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision/wasm/x.wasm', TELEMETRY])
  })

  it('refuses a write even to our own site', async () => {
    const { s, sent } = scope()
    await expect(s.fetch(`${ORIGIN}/civilatum/log`, { method: 'POST', body: 'x' })).rejects.toThrow()
    expect(sent).toEqual([])
  })

  it('lets the tracker read its own wasm and model', async () => {
    const { s, sent, blocked } = scope()
    const model = `${ORIGIN}/civilatum/streamer/face/face_landmarker.task`
    expect((await s.fetch(model)).ok).toBe(true)
    expect((await s.fetch(new URL(model))).ok).toBe(true)
    expect(sent).toEqual([`GET ${model}`, `GET ${model}`])
    expect(blocked).toEqual([])
  })
})

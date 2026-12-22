// The page and its server are deployed apart and meet only over the wire.
import { expect, it } from 'vitest'
import { askServer } from '../src/streamer/identity/record'
import { configFrom, createHandler } from './server.mjs'

it("the page's request for nicknames is one the server answers, with an answer the page takes", async () => {
  const model = async () => {
    const text = JSON.stringify({ nicknames: ['Slayer', 'DS'] })
    return new Response(JSON.stringify({ stop_reason: 'end_turn', content: [{ type: 'text', text }] }))
  }
  const cfg = configFrom({ ANTHROPIC_API_KEY: 'none' })
  const ask = createHandler(cfg, { fetch: model, now: () => 0, log: () => {} })
  // As the browser and the proxy carry it.
  const wire = async (url, init) => {
    const headers = { ...init.headers, origin: cfg.origins[0] }
    const r = await ask({ method: init.method, path: url.pathname, headers, address: '203.0.113.7', body: init.body })
    return new Response(r.body, { status: r.status })
  }
  expect(await askServer('Dark Slayer', wire)).toEqual(['Slayer', 'DS'])
})

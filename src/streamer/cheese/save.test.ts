import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import type { State } from '../world/types'

const there = new Map<string, string>()
beforeEach(() => {
  there.clear()
  vi.stubGlobal('localStorage', { getItem: (k: string) => there.get(k) ?? null, setItem: (k: string, v: string) => void there.set(k, v), removeItem: (k: string) => void there.delete(k) })
})
afterEach(() => vi.unstubAllGlobals())

/** The page as somebody opens it once more. */
async function tab() {
  vi.resetModules()
  return import('./save')
}
const run = (tick: number, more: object = {}) => ({ level: 0, s: { map: 'island', ride: { at: [0, 0, 0] }, found: [], moments: [], tick, ...more } as unknown as State })

// The old one of two tabs wrote its hour-old run over the newer one as it was looked at, hidden or shut: three hats and 47 s gone (2026-12-31).
it('an old tab writes nothing over what has been played in another one since, and one that begins anew has that', async () => {
  const old = await tab()
  old.kept()
  old.keep(run(100))
  const newer = await tab()
  expect(newer.kept()?.s.tick).toBe(100)
  expect([old.elsewhere(), newer.elsewhere()]).toEqual([false, false])
  newer.keep(run(900, { found: ['duck'] }))
  expect(old.elsewhere()).toBe(true)
  old.keep(run(160))
  old.putAside()
  newer.keep(run(960, { found: ['duck'] }))
  const again = await tab()
  expect([again.kept()?.s.tick, again.kept()?.s.found]).toEqual([960, ['duck']])
  again.keep(run(1000))
  expect(newer.elsewhere()).toBe(true)
})

it('where the browser has room for nothing more, the page goes on with what lies there', async () => {
  const one = await tab()
  one.keep(run(100))
  vi.stubGlobal('localStorage', { ...localStorage, setItem: () => { throw new DOMException('full', 'QuotaExceededError') } })
  one.keep(run(200))
  expect(one.elsewhere()).toBe(false)
  expect((await tab()).kept()?.s.tick).toBe(100)
})

// "It did not load. Again", each time; or he rolled on the first picture for ever (2026-12-31).
it('a damaged run is put aside, and the page opens without it', async () => {
  for (const damaged of ['{"level":0,"s":{"ri', '[]', '"loud"', JSON.stringify({ ...run(9), level: -1 }), JSON.stringify({ ...run(9), level: 1.5 }), JSON.stringify(run(9, { found: {} }))]) {
    there.set('big-cheese/run', damaged)
    expect((await tab()).kept()).toBe(null)
    expect(there.has('big-cheese/run')).toBe(false)
    expect(there.get('big-cheese/aside')).toBe(damaged)
  }
})

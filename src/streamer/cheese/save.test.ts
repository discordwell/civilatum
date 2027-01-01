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
  const save = (await import('./save')).saves('run')
  return { ...save, run: () => { const k = save.kept(); return k && 's' in k ? k.s : null } }
}
const run = (tick: number, more: object = {}) => ({ level: 0, s: { map: 'island', ride: { at: [0, 0, 0] }, found: [], moments: [], tick, ...more } as unknown as State })

// The old one of two tabs wrote its hour-old run over the newer one as it was looked at, hidden or shut: three hats and 47 s gone (2026-12-31).
it('an old tab writes nothing over what has been played in another one since, and one that begins anew has that', async () => {
  const old = await tab()
  old.kept()
  old.keep(run(100))
  const newer = await tab()
  expect(newer.run()?.tick).toBe(100)
  expect([old.elsewhere(), newer.elsewhere()]).toEqual([false, false])
  // It has taken him over, and he has not moved yet.
  newer.keep(run(100))
  expect(old.elsewhere()).toBe(true)
  newer.keep(run(900, { found: ['duck'] }))
  expect(old.elsewhere()).toBe(true)
  old.keep(run(160))
  old.putAside()
  newer.keep(run(960, { found: ['duck'] }))
  const again = await tab()
  expect([again.run()?.tick, again.run()?.found]).toEqual([960, ['duck']])
  again.keep(run(1000))
  expect(newer.elsewhere()).toBe(true)
})

// Two windows, and he is played in one of them: what the other one had written meanwhile was of somebody nobody looks at.
it('the page in which he is played keeps him, whatever another one has written', async () => {
  const [mine, other] = [await tab(), await tab()]
  mine.keep(run(100))
  other.keep(run(5), true)
  mine.keep(run(200), true)
  other.keep(run(10))
  expect((await tab()).run()?.tick).toBe(200)
})

// "Start again", and with the next look the old one was back (a stranger, 2026-12-31).
it('whoever has started again has started again, in every tab, before he has touched anything', async () => {
  const [one, old] = [await tab(), await tab()]
  one.keep(run(900))
  old.kept()
  one.keep({ level: 1, hats: ['duck'] }, true)
  expect(old.elsewhere()).toBe(true)
  expect((await tab()).kept()).toMatchObject({ level: 1, hats: ['duck'] })
})

it('where the browser has room for nothing more, the page goes on with what lies there', async () => {
  const one = await tab()
  one.keep(run(100))
  vi.stubGlobal('localStorage', { ...localStorage, setItem: () => { throw new DOMException('full', 'QuotaExceededError') } })
  one.keep(run(200))
  expect(one.elsewhere()).toBe(false)
  expect((await tab()).run()?.tick).toBe(100)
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

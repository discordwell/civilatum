import { expect, it } from 'vitest'
import { HOURS, lightAt } from '../isle/story/hour'
import { buildNow } from '../land/build'
import { MAPS } from '../maps'
import { create } from '../ride'
import type { V3 } from '../types'
import { dusk } from './dusk'
import { weather, type Sky } from './light'

const w = buildNow(MAPS.island!), at: V3 = [0, 60, 150]
const sky = (now: number): Sky => { const hour = lightAt(now); return weather(w, at, { hour }, hour.night) }
const bright = (a: Sky): number => Math.max(...a.glow, ...a.top)

// "Evening to noon within half a second when he falls a storey" (a player, 2026-12-31).
it('no light jumps to another one while one looks, and a cut is one', () => {
  const s = create(w, { seed: 1, ride: 'wheel' }), eases = dusk(), [night, noon] = [sky(HOURS.night), sky(HOURS.noon)]
  eases(w, s, at, 'trash', night)
  const all = Array.from({ length: 240 }, () => { s.tick++; return eases(w, s, at, 'trash', noon) })
  expect(Math.abs(bright(all[29]!) - bright(night))).toBeLessThan(0.45 * Math.abs(bright(noon) - bright(night)))
  expect(all.at(-1)!.top).toEqual(noon.top)
  for (const [i, a] of all.entries()) if (i) for (const k of ['top', 'glow'] as const) a[k].forEach((v, j) => expect(Math.abs(v - all[i - 1]![k][j]!)).toBeLessThan(0.02))
  s.tick++
  expect(eases(w, s, [0, 60, -150], 'trash', night)).toBe(night)
})

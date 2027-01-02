import { expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, step } from '../../ride'
import { eyeOf } from '../../ride/eye'
import { lentOf } from '../../ride/lent'
import { lastSaid } from '../../ride/moments'
import { sightOf } from '../../ride/sight'
import type { V3 } from '../../types'
import { eyeNow } from './greg'
import { GREG, stage } from './stage'

const SHAPE = 16 / 9

// He in the eye of the ox was the picture two art directors wanted to post first. Then the lens and the day were made anew, and it was gone, and nobody had noticed (2027-01-01).
it('whoever has rung the bell of the ox sees the two of them from his cheek: him, and the eye he is in, open for a second', () => {
  const w = buildNow(stage), s = create(w, { seed: 1, ride: 'wheel', at: w.spots['stage.greg']! })
  for (let t = 0; t < 60 * 20 && !lastSaid(s, 'bell', 'greg'); t++) step(w, s, { drive: 1 })
  expect(lastSaid(s, 'bell', 'greg')).toBeTruthy()
  let ticks = 0
  for (let t = 0; t < 60 * 9; t++) {
    step(w, s, { drive: 1 })
    const e = eyeOf(w, s, SHAPE, false)
    if (lentOf(s) !== 'greg.eye') continue
    ticks++
    const shot = lens(e, 1600, 900), [x, y, z] = s.ride.at, { at, out } = eyeNow(s, GREG, 1), his = shot.see([x, y + 2.9, z])!, its = shot.see(at)!
    for (const [who, p] of [['he', his], ['the eye', its]] as const) expect(Math.abs(p.x - 800) < 620 && Math.abs(p.y - 450) < 330, `${who} at ${p.x.toFixed()},${p.y.toFixed()}`).toBe(true)
    expect(Math.abs(his.x - its.x), 'apart').toBeGreaterThan(200)
    // One looks into it, and at his face nothing is in between.
    const to: V3 = [e.at[0] - at[0], e.at[1] - at[1], e.at[2] - at[2]]
    expect((to[0] * out[0] + to[1] * out[1] + to[2] * out[2]) / Math.hypot(...to)).toBeGreaterThan(0.6)
    expect(sightOf(w, s)([x, y + 2.9, z], e.at)).toBe(1)
  }
  expect(ticks).toBeGreaterThan(95)
}, 30000)

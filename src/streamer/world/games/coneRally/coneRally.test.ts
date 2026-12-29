// The race stands on the car, the track and the giant cone, which others change. Two places held him for a minute (2026-12-28): behind
// the wall of tyres, where backing off began the wait for help anew, and the wall of the giant cone, with his nose in it.
import { describe, expect, it } from 'vitest'
import { buildNow } from '../../land/build'
import { create, step } from '../../ride'
import type { Input, State, World } from '../../types'
import { along, pointAt, yawAt } from './course'
import { trackFor } from './cups'
import { coneRally as game } from './index'
import type { Rally } from './state'

/** In the race, at `s` metres of the track and `off` to its right, turned to the left by `turn`, at `v` m/s. */
function put(w: World, cup: number, s0: number, off: number, turn: number, v: number): State {
  const s = create(w, { ride: 'racer', seed: 5, bugs: [], at: w.map.start })
  const r = (s.game = game.begin(s, w, cup)) as Rally
  tick(w, s, {}, 700)
  const t = trackFor(w), [x, y, z] = pointAt(t, s0, off)
  Object.assign(s.ride, { at: [x, (w.solid.under(x, y + 3, z)?.y ?? y) + 0.1, z], yaw: yawAt(t, s0) + turn, v })
  Object.assign(r, { s: s0, off, gone: s0, from: s0, good: s0 })
  return s
}
function tick(w: World, s: State, keys: Input, n = 1): void {
  for (let i = 0; i < n; i++) {
    step(w, s, game.input!(s.game as Rally, s, w, keys))
    game.step(s.game as Rally, s, w, keys)
  }
}

describe('the first cup', () => {
  const w = buildNow(game.maps!(0)), t = trackFor(w)

  it.each([[104, -14], [280, 13], [420, 13]])('at %i m behind the tyres (%i), whoever tries again and again is fetched', (s0, off) => {
    const s = put(w, 0, s0, off, 0, 6), r = s.game as Rally
    let n = 0
    for (; n < 1200 && Math.abs(r.off) > along(t, t.half, r.s); n++) tick(w, s, n % 180 > 119 ? { drive: -1 } : { drive: 1, lean: Math.sign(-off) })
    expect(n / 60).toBeLessThan(6)
  })
})

describe.each([[1, 0], [2, 1]])('the giant cone in cup %i', (_, cup) => {
  const w = buildNow(game.maps!(cup)), t = trackFor(w)
  // The other way round one comes in at its tip and goes out at its mouth.
  const [from, to] = t.way > 0 ? [t.mouth + 2, t.tip - 4] : [t.tip + 4, t.tip + 34]

  it.each([[-2, 0.8, -1], [-2, 0.35, 0], [2, -0.8, 1], [2, -0.35, 0]])('entered %i m to the right of its middle and turned by %f rad, with W and %i held, it leads to its other end', (off, turn, lean) => {
    const s = put(w, cup, from, off, turn, 15), r = s.game as Rally
    let n = 0
    for (; n < 1200 && r.s < to; n++) tick(w, s, { drive: 1, lean })
    expect(n / 60).toBeLessThan(4)
  })
})

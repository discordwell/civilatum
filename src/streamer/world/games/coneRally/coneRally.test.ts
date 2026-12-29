// The race stands on the car, the track and the giant cone, which others change. Two places held him for a minute (2026-12-28): behind
// the wall of tyres, where backing off began the wait for help anew, and the wall of the giant cone, with his nose in it.
import { describe, expect, it } from 'vitest'
import { atIn } from '../../../deadwatch/ending/mesh'
import { besides } from '../../land/beside'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { create, eyeOf, step } from '../../ride'
import { frameOf } from '../../ride/cars'
import type { Car, Input, State, World } from '../../types'
import { along, pointAt, yawAt } from './course'
import { trackFor } from './cups'
import { END } from './end'
import { fieldOf } from './field'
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

  // Whoever came in late stood behind the streamer's face, behind a duck, or out of a narrow picture (2026-12-29).
  describe.each([['a whole stream', 1054, 830], ['half of one', 527, 0]])('its end on %s', (_, wide, faceAt) => {
    it.each([1, 2, 3, 4, 5, 6])('shows all of him who came in as number %i', (place) => {
      const s = put(w, 0, 300, 0, 0, 20), r = s.game as Rally, high = 593, face = { x: faceAt, y: 316, w: 224, h: 277 }
      fieldOf(s).ducks.forEach((d, i) => { d.done = i < place - 1 ? i + 1 : 0 })
      Object.assign(r, { laps: 3, done: s.tick + 1 })
      tick(w, s, {}, END.strip)
      expect(r.order.indexOf('him') + 1).toBe(place)
      const shape = wide / high, shot = lens(besides()(eyeOf(w, s, shape, false, (his) => game.eye!(r, s, w, his, shape)!), s, { face }, wide, high), wide, high)
      const f = frameOf(s.ride as Car), him = shot.see(atIn(f, [0, 1.5, 0]))!
      for (const p of [[2.6, 0.5, 1], [2.6, 0.5, -1], [-2.4, 0.5, 1], [-2.4, 0.5, -1], [0, 3.2, 0]] as const) {
        const { x, y } = shot.see(atIn(f, p))!
        expect(x).toBeGreaterThan(0)
        expect(x).toBeLessThan(wide)
        // Below that lies the result.
        expect(y).toBeLessThan(high * 0.75)
        expect(y > face.y && x > face.x && x < face.x + face.w ? 'behind your face' : 'seen').toBe('seen')
      }
      const metre = high / 2 / Math.tan(shot.wide / 2) / him.far
      for (const d of fieldOf(s).ducks) {
        const it = shot.see(d.car.at)
        if (it && it.far < him.far) expect(Math.abs(it.x - him.x) / metre).toBeGreaterThan(2)
      }
    })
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

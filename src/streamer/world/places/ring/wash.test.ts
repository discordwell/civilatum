import { expect, test } from 'vitest'
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import { fleshed } from '../../cast/craft/flesh'
import { bigCheese } from '../../games/bigCheese'
import type { Rules } from '../../games/bigCheese/rules'
import { meOf } from '../../isle/lift'
import { buildNow } from '../../land/build'
import { lens } from '../../land/lens'
import { live } from '../../land/stage'
import { create, eyeOf, step } from '../../ride'
import type { Eye, Input, State, Wheel } from '../../types'
import { along, whereOn } from './road'

// Third link, P3921 and L9800 (2026-12-31): Grandma's head went through the sign and the roof as if they were glass, and the eye was in the brushes.
const w = buildNow(bigCheese.map), IN = 447, OUT = 463
/** Through it with three hats and Grandma on top, clockwise or the other way; `each` tick between the signs. */
function through(way: 1 | -1, shape: number, each: (s: State, e: Eye, here: number) => void, keys_: (i: number) => Input = () => ({ drive: 1 })): void {
  const p = along(way > 0 ? IN - 14 : OUT + 14), s = create(w, { seed: 1, ride: 'wheel', at: { at: [p.x, w.solid.under(p.x, 60, p.z)!.y, p.z], yaw: way > 0 ? p.yaw : p.yaw + Math.PI }, found: ['cowboy', 'box', 'party'] })
  const g = (s.game = bigCheese.begin(s, w, 0)) as Rules
  g.open = null
  Object.assign(s, { tick: 7200, saves: 99 })
  ;(s.ride as Wheel).v = 7
  for (let i = 0; i < 330; i++) {
    const keys = bigCheese.input!(g, s, w, keys_(i))
    step(w, s, keys)
    bigCheese.step(g, s, w, keys)
    if (i === 1) Object.assign(meOf(s, 'grandma')!, { does: 'rides', nth: 0, since: s.tick, rode: 1 })
    const e = eyeOf(w, s, shape, false, (own) => bigCheese.eye!(g, s, w, own, shape)), here = whereOn(s.ride.at[0], s.ride.at[2]).s
    if (here > IN && here < OUT && !s.fall) each(s, e, here)
  }
}
test.each([[1, 16 / 9], [-1, 390 / 844]] as const)('one looks in at him from before the way out, way %i, window %f', (way, shape) => {
  let n = 0
  through(way, shape, (s, e) => {
    n++
    const { s: eye } = whereOn(e.at[0], e.at[2]), { at, yaw } = s.ride
    expect(way > 0 ? eye > OUT : eye < IN, 'the eye is outside, before him').toBe(true)
    expect((e.at[0] - at[0]) * Math.cos(yaw) - (e.at[2] - at[2]) * Math.sin(yaw)).toBeGreaterThan(5)
    const shot = lens(e, 1000 * shape, 1000), foot = shot.see(at), top = shot.see([at[0], at[1] + 5.4, at[2]])
    expect(!!foot && !!top && foot.y < 1000 && top.y > 0 && foot.x > 0 && foot.x < 1000 * shape).toBe(true)
  })
  expect(n).toBeGreaterThan(60)
})
test('both brushes are there all the time: they are what the picture is about', () => {
  const sink = new Sink(), wash = w.actors.find((a) => a.id === 'wash')!, inThere = { n: 0, both: 0 }
  through(1, 16 / 9, (s, e) => {
    sink.clear()
    wash.draw(s.cast.wash, sink, s, lens(e, 1600, 900), w)
    // One has more than a thousand corners.
    const has = [[451.5, -2.15], [457.5, 2.15]].map(([s_, side]) => { const p = along(s_!, side!); let n = 0; for (let i = 0; i < sink.n; i += FLOATS) if (Math.hypot(sink.data[i]! - p.x, sink.data[i + 2]! - p.z) < 1.3) n++; return n > 1000 })
    inThere.n++
    if (has.every(Boolean)) inThere.both++
  })
  expect(inThere.both / inThere.n).toBeGreaterThan(0.9)
})
test('whoever sits on top ducks under both signs and the roof, and is as high as ever behind them', () => {
  const sink = new Sink()
  let n = 0
  through(1, 16 / 9, (s, e, here) => {
    if (n++ % 9) return
    const hero = live(sink, w, s, lens(e, 1600, 900)) * FLOATS, all = fleshed(Object.assign(new Sink(), { data: sink.data.slice(hero, sink.n), n: sink.n - hero }), 'outline')
    let high = -Infinity
    for (let i = 1; i < all.n; i += FLOATS) high = Math.max(high, all.data[i]!)
    expect(high - s.ride.at[1], `at ${here.toFixed(1)}`).toBeLessThan(6.05)
  })
  expect(n).toBeGreaterThan(60)
}, 20000)
// A second stranger steered into a brush and stood there, a ghost behind its bristles (2026-12-31).
test('nobody gets into a brush, however he steers', () => {
  for (const [s_, side, lean] of [[451.5, -2.15, -1], [457.5, 2.15, 1]] as const) for (const from of [50, 80, 100]) {
    const p = along(s_, side)
    let near = Infinity
    through(1, 16 / 9, (s) => { near = Math.min(near, Math.hypot(s.ride.at[0] - p.x, s.ride.at[2] - p.z)) }, (i) => ({ drive: i > from + 40 && i < from + 120 ? 0 : 1, lean: i > from && i < from + 40 ? lean : 0 }))
    expect(near, `steers at ${from}`).toBeGreaterThan(1.5)
  }
}, 20000)
test('it takes him along: whoever steers in there comes out at the other end, and has not fallen', () => {
  for (const way of [1, -1] as const) for (const lean of [-1, 1]) {
    let [most, last, falls, from] = [0, 0, 0, 0]
    through(way, 16 / 9, (s, _e, here) => {
      from ||= here
      last = here
      if (Math.abs(here - from) > 5) most = Math.max(most, Math.abs(whereOn(s.ride.at[0], s.ride.at[2]).side))
      if (s.fall) falls++
    }, (i) => ({ drive: 1, lean: i > 95 && i < 150 ? lean : 0 }))
    expect(way > 0 ? last > OUT - 1 : last < IN + 1, `way ${way}, steers ${lean}: got to ${last.toFixed(0)}`).toBe(true)
    expect([falls, most < 2.4]).toEqual([0, true])
  }
}, 20000)

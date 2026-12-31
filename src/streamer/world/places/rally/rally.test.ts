// What the race track takes for granted of ride/: how fast the wheel leaves the kicker, and where the eye behind him stands. Each of these broke
// once without anybody touching the track (2026-12-29).
import { expect, it } from 'vitest'
import { cross, dot, sub, unit } from '../../../deadwatch/ending/mesh'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, eyeOf, step } from '../../ride'
import { frameAt } from '../../ride/loose'
import type { Eye, Input, State, V3 } from '../../types'
import { LINE } from './gate'
import { LAP, trackAt, trackNear } from './line'
import { PLANKS, plankAt } from './jetty'
import { pitOf } from './pit'
import { SIZES } from './racerdraw'
import { frameOf, racersOf } from './racers'
import { onTray } from './tray'
import { atZebra } from './zebra'

const w = buildNow(MAPS.island!)
const his = (s: State): V3 => (s.fall ? s.fall.him.at : [s.ride.at[0], s.ride.at[1] + 1.9, s.ride.at[2]])

/** Somebody who holds W and keeps to the middle of the road, a key at a time. */
function rolls(s: State): Input {
  const { at, yaw, v } = s.ride, here = trackNear(at[0], at[2], at[1])
  const to = trackAt(here.s + 3 + v * 0.6).at
  const off = Math.atan2(at[2] - to[2], to[0] - at[0]) - yaw
  const left = Math.atan2(Math.sin(off), Math.cos(off))
  return { drive: 1, lean: left > 0.1 ? -1 : left < -0.1 ? 1 : 0 }
}
/** Is he in the picture, and not just at its edge? */
function inPicture(s: State, e: Eye, shape: number): boolean {
  const z = unit(sub(e.aim, e.at)), x = unit(cross(z, e.up)), d = sub(his(s), e.at)
  const k = dot(d, z) * Math.tan(e.wide / 2)
  return k > 0 && Math.abs(dot(d, x)) < k * shape * 0.9 && Math.abs(dot(d, cross(x, z))) < k * 0.95
}

// Regression (third check, 2026-12-29): nothing led him through the giant cone, and with W alone 1 of 46 got over; the test steered.
it('throws whoever holds W and nothing else over the gap, wherever on the road he comes from', () => {
  for (let k = 0; k < 8; k++) {
    const s = create(w, { seed: k + 1, ride: 'wheel', at: trackAt(24 + k * 11, k / 2 - 2) })
    // Nobody else is on the road.
    for (let i = 0; i < 2400 && trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]).s < 235; i++) {
      for (const d of racersOf(s)?.all ?? []) d.gone = LAP * 9 + 400
      step(w, s, { drive: 1 })
    }
    expect(s.moments.filter((m) => m.kind === 'fall'), `start ${k}`).toEqual([])
    expect(trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]).s).toBeGreaterThan(234)
  }
})

// Regression (two strangers, 2026-12-31): the gate stood behind whoever came in over the zebra, so nobody ever started a race; and with W alone he was in the pit "without wanting to".
it('leads whoever holds W and nothing else on to the track and into the race, past the pit, through the cone and over the gap', () => {
  for (const seed of [1, 2, 3]) {
    const s = create(w, { seed, ride: 'wheel', at: w.spots['rally.gate']! })
    let on = 0
    for (let i = 0; i < 60 * 45 && !(trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]).s > 225 && !s.ride.air); i++) {
      step(w, s, { drive: 1 })
      if (!on && racersOf(s)?.race.is === 'on') on = s.tick
    }
    expect(on, `seed ${seed}: over the line`).toBeGreaterThan(0)
    expect(on / 60).toBeLessThan(12)
    expect(pitOf(s)?.n).toBe(0)
    expect(s.moments.filter((m) => m.kind === 'fall'), `seed ${seed}`).toEqual([])
    expect(trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]).s).toBeGreaterThan(225)
  }
})
// The pit has to let go of him again, whatever comes (2026-12-30), and one has to feel that he was there.
it('takes whoever steers into the lane into the pit, once, and he is faster after it', () => {
  const into = trackAt(16, 21.5)
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [into.at[0], w.solid.under(into.at[0], 30, into.at[2])!.y, into.at[2]], yaw: into.yaw - 0.4 } })
  let out = 0, most = 0
  for (let i = 0; i < 60 * 14; i++) {
    step(w, s, { drive: 1 })
    if (!out && pitOf(s)?.n) out = s.tick
    if (out && s.tick - out > 240) most = Math.max(most, s.ride.v)
  }
  expect(pitOf(s)?.n).toBe(1)
  expect(s.held ?? null).toBe(null)
  expect(most).toBeGreaterThan(9.5)
})

it('keeps him in the picture on the letter tray and on the zebra, in a wide window and in a narrow one', () => {
  for (const shape of [1.78, 0.89]) {
    let [out, on, stood] = [0, 0, 0]
    // Beside the STOP sign; he rolls onto the tray and lets go.
    let s = create(w, { seed: 1, ride: 'wheel', at: { at: [260.7, 6.9, 109.9], yaw: 2.02 } })
    for (let i = 0; i < 3600; i++) {
      const cabinet = racersOf(s)?.all[4]
      step(w, s, !on && cabinet?.stops === 'sign' && cabinet.waits > 40 ? { drive: 1 } : {})
      if (onTray(s)) on++
      if (!inPicture(s, eyeOf(w, s, shape), shape) && on) out++
    }
    expect(on).toBeGreaterThan(2000)
    // On the zebra he holds himself with small taps, and they wait.
    s = create(w, { seed: 1, ride: 'wheel', at: { at: [175, 7.1, 88.2], yaw: -0.38 } })
    for (let i = 0; i < 1500; i++) {
      const { at, yaw, v } = s.ride, d = (177 - at[0]) * Math.cos(yaw) - (89 - at[2]) * Math.sin(yaw) - v * 0.5
      step(w, s, { drive: i % 12 < 7 && Math.abs(d) > 0.7 ? Math.sign(d) : 0 })
      const eye = eyeOf(w, s, shape)
      if (atZebra.eye(s, shape, eye)) stood++
      if (!inPicture(s, eye, shape)) out++
    }
    expect(stood).toBeGreaterThan(300)
    expect(out, `ticks out of a picture ${shape} times as wide as high`).toBe(0)
  }
})

/** Is a duck between the eye and his cheese? */
function hidden(s: State, e: Eye): boolean {
  return racersOf(s)!.all.some((r) => {
    const f = frameOf(r), [x, z, high] = SIZES[r.who], half = [x, (high + 1) / 2, z]
    const own = (p: V3): number[] => [f.x, f.y, f.z].map((n, k) => dot(sub(p, f.o), n) - (k === 1 ? half[1]! : 0))
    const [a, b] = [own(e.at), own([s.ride.at[0], s.ride.at[1] + 1, s.ride.at[2]])]
    let [from, to] = [0, 1]
    for (let k = 0; k < 3; k++) {
      const v = b[k]! - a[k]! || 1e-9, [u0, u1] = [(-half[k]! - a[k]!) / v, (half[k]! - a[k]!) / v]
      from = Math.max(from, Math.min(u0, u1))
      to = Math.min(to, Math.max(u0, u1))
    }
    return from < to
  })
}
it('races round him and not between him and the eye, and it is over on the line', () => {
  const s = create(w, { seed: 3, ride: 'wheel', at: w.spots['rally.start']! })
  const is = () => racersOf(s)?.race.is ?? 'none'
  let [run, worst, all, hid] = [0, 0, 0, 0]
  for (let i = 0; i < 60 * 150 && is() !== 'after'; i++) {
    step(w, s, is() === 'on' ? rolls(s) : { drive: 1 })
    const e = eyeOf(w, s)
    if (is() !== 'on') continue
    all++
    run = !s.fall && hidden(s, e) ? run + 1 : 0
    if (run) hid++
    worst = Math.max(worst, run)
  }
  expect(is()).toBe('after')
  expect(racersOf(s)!.race.won).toBe(true)
  const { s: here } = trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1])
  expect(Math.abs(here - LINE)).toBeLessThan(1)
  // It was 20 s in one go.
  expect(worst / 60).toBeLessThan(4)
  expect(hid / all).toBeLessThan(0.15)
})

// Regression (2026-12-31): whoever came in more than seven seconds after the duck that had won found the cones of the next race falling before him, and was never told what he had come in as.
it('waits for whoever is late, and gives him his place on the line', () => {
  const s = create(w, { seed: 3, ride: 'wheel', at: w.spots['rally.start']! })
  const race = () => racersOf(s)!.race
  while (racersOf(s)?.race.is !== 'on') step(w, s, { drive: 1 })
  // A hundred metres before the line, and a duck is home: it is twelve seconds more for him.
  Object.assign(s.ride, { at: trackAt(LINE - 100).at, yaw: trackAt(LINE - 100).yaw })
  Object.assign(race(), { gone: LAP - 100, was: trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]).s })
  racersOf(s)!.all.forEach((d, i) => (d.gone = race().from[i]! + LAP - (i ? 40 : 1)))
  let after = 0
  for (let i = 0; i < 60 * 40 && !race().came; i++) {
    step(w, s, rolls(s))
    if (race().is === 'after') after++
    expect(['on', 'after']).toContain(race().is)
  }
  expect(after / 60).toBeGreaterThan(7)
  expect(race().won).toBe(false)
  expect(race().home!.indexOf(-1) + 1).toBe(race().place)
  expect(race().place).toBeGreaterThan(1)
})

// Regression (a stranger, 2026-12-31): three times at the bridge that is CLOSED, and once in the water beside it.
it('carries whoever goes for the closed bridge over the hole in it, with nothing but W', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: trackAt(334, -3).at, yaw: Math.atan2(trackAt(334, -3).at[2] - plankAt(3)[2], plankAt(3)[0] - trackAt(334, -3).at[0]) } })
  const over = plankAt(PLANKS - 1)
  let there = false
  for (let i = 0; i < 60 * 16 && !there; i++) {
    step(w, s, { drive: 1 })
    there = !s.fall && s.ride.at[1] > 3.5 && Math.hypot(s.ride.at[0] - over[0], s.ride.at[2] - over[2]) < 4
  }
  expect(there).toBe(true)
  expect(s.moments.filter((m) => m.kind === 'fall')).toEqual([])
})
// The hook has his hat out of State.hats for two seconds: it has to come back, whatever he does meanwhile.
it('gives back the hat that the hook takes, also when he lies in the road by then', () => {
  for (const falls of [false, true]) {
    const p = trackAt(436, 1), s = create(w, { seed: 1, ride: 'wheel', at: p, found: ['box', 'anvil'] })
    let gone = 0
    for (let i = 0; i < 60 * 14; i++) {
      step(w, s, { drive: 1, lean: falls && gone ? 1 : 0 })
      if (s.hats.length === 1) gone++
    }
    expect(gone).toBeGreaterThan(60)
    expect(s.hats).toEqual(['box', 'anvil'])
  }
})

// Between the roof of the blue car and the canvas over it he rolled round and round, and W never got him out (2026-12-31): the hem of the tent hung lower than he is high.
it('whoever has got onto the roof of the car under the tent gets off it again with W', () => {
  for (let k = 0; k < 6; k++) {
    const s = create(w, { seed: k + 1, ride: 'wheel', at: { at: [176, 8.2, 153], yaw: k } })
    s.ride.at = [176, 8.2, 153]
    while (s.tick < 60 * 6 && Math.hypot(s.ride.at[0] - 176, s.ride.at[2] - 153) < 6) step(w, s, { drive: 1 })
    expect(Math.hypot(s.ride.at[0] - 176, s.ride.at[2] - 153), `facing ${k}`).toBeGreaterThan(5.9)
  }
})

// Regression (an art director's picture 30, 2026-12-31): one of the three cones the duck pushes off the beam stood in the middle of his cheese. They were only drawn.
it('has no cone in his cheese, neither when he rolls into one of the start nor when he stands where one lies', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: trackAt(LINE - 20, 2.5) }), i = w.loose.findIndex(({ kind }) => kind.id === 'rally.light')
  const lies = (): V3 => s.loose.find((l) => l.i === i)?.at ?? w.loose[i]!.at
  expect(lies()[1]).toBeGreaterThan(trackAt(LINE).at[1] + 7)
  for (let t = 0; t < 400; t++) step(w, s, t < 100 ? rolls(s) : {})
  expect(lies()[1], 'it has been pushed off the beam').toBeLessThan(trackAt(LINE).at[1] + 1.2)
  for (const l of s.loose) if (w.loose[l.i]!.kind.pointed) expect(frameAt(l.at, l.q).y[1], 'none stands on its point').toBeGreaterThan(-0.4)
  const r = s.ride
  if (r.kind !== 'wheel') throw new Error('He sits on a cheese')
  Object.assign(r, { at: [lies()[0], trackAt(LINE).at[1], lies()[2]], v: 0, side: 0 })
  for (let t = 0; t < 90; t++) step(w, s, {})
  const d = sub(lies(), r.at), aside = Math.abs(d[0] * Math.sin(r.yaw) + d[2] * Math.cos(r.yaw)), along = Math.abs(d[0] * Math.cos(r.yaw) - d[2] * Math.sin(r.yaw))
  expect(aside > 0.75 || along > r.radius + 0.3, `${aside.toFixed(2)} beside him, ${along.toFixed(2)} before him`).toBe(true)
})

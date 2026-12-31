import { expect, it } from 'vitest'
import { buildNow, MAPS } from '../../index'
import { create, eyeOf, step } from '../../ride'
import { canvas, TOP } from './canvas'
import type { IslandJury } from './jury'
import { FLOATS, Sink } from '../../../deadwatch/ending/mesh'
import type { Shot, State } from '../../types'
import { CANNON, F, GATE, LOOP, PINS_LATER, SEESAW } from './plan'
import { SPOT, type SkyCarState } from './sky-car'

const w = buildNow(MAPS.flips)
const flat = (a: readonly number[], b: readonly number[]): number => Math.hypot(a[0]! - b[0]!, a[2]! - b[2]!)

// The jury's lift once stood where the eye goes that looks after him: a second of nothing but the inside of a duck.
it('whoever holds W over the seesaws, from either end, has the anvil, and never the jury right before the eye', () => {
  // Behind the last of them stand the pins now: from there he comes through between them and the plank.
  for (const [x, yaw] of [[233.6, Math.PI], [166, 0]] as const) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, F, SEESAW.z - (x < 200 ? 1 : 0)], yaw } })
    let near = 99
    for (let t = 0; t < 690; t++) {
      // The end of a plank that is up comes down to him first.
      step(w, s, t < 90 ? {} : { drive: 1 })
      const lift = (s.cast['flips.lift'] as IslandJury | undefined)?.at
      if (!lift) continue
      const { at, aim } = eyeOf(w, s)
      const before = (aim[0] - at[0]) * (lift[0] - at[0]) + (aim[2] - at[2]) * (lift[2] - at[2])
      if (before > 0) near = Math.min(near, flat(at, lift))
    }
    expect(s.found).toContain('anvil')
    // Eight metres it is with an eye that stands lower and nearer (ride/eye.ts, 2026-12-31).
    expect(near).toBeGreaterThan(7)
  }
})

// The canvas sinks under him, and the eye took what lies under it for a roof over his head, and came down to him.
it('the eye stays where it is when the car comes down on him and the canvas sinks', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [SPOT[0], TOP, SPOT[1]], yaw: 0.6 } })
  let [least, held] = [99, 0]
  for (let t = 0; t < 400; t++) {
    step(w, s, {})
    const { at } = eyeOf(w, s)
    if (s.held !== canvas.id) continue
    held++
    least = Math.min(least, flat(at, s.ride.at))
  }
  expect(held).toBeGreaterThan(5)
  expect(least).toBeGreaterThan(5.5)
})

// On his way to the gate the car hangs in the air a little longer or falls a little sooner, so that it lands when he is in. The jury waits for two ticks of its hop, and has to get both.
it('lands soon after he has come in along the road, whatever it was doing, and leaves out no tick for which the jury waits', () => {
  const island = buildNow(MAPS.island), [x, z] = [100, -80], y = island.solid.under(x, 60, z)!.y
  let whole = 0
  for (const phase of [5, 95, 185, 275]) {
    const s = create(island, { seed: 1, ride: 'wheel', at: { at: [x, y, z], yaw: 0.62 } })
    step(island, s, {})
    const car = s.cast['flips.car'] as SkyCarState, seen: number[] = []
    Object.assign(car, { t: phase, high: 18 })
    let into = -1, lands = -1
    for (let i = 0; i < 900 && lands < 0; i++) {
      step(island, s, { drive: 1 })
      if (seen.at(-1) !== car.t) seen.push(car.t)
      if (into < 0 && s.ride.at[0] > GATE.x + 1.6 && s.ride.at[2] < -108) into = i
      if (into >= 0 && car.t < 2) lands = (i - into) / 60
    }
    expect(lands).toBeGreaterThan(1)
    expect(lands).toBeLessThan(3)
    const hops = seen.join(' ').split(/ (?=0 )/).slice(1, -1)
    whole += hops.length
    for (const hop of hops) for (const tick of [1, 160]) expect(hop.split(' ')).toContain(String(tick))
  }
  expect(whole).toBeGreaterThan(1)
})

// Regression (a stranger, 2026-12-31): "three toys I wanted (loop, pins, cannon), not one worked for me". The loop wanted ten metres a second, and he rolls eight; the cannon only had a door at its back.
it('takes whoever looks at the loop, the cannon or the pins and rolls on', () => {
  const at = (x: number, z: number, to: readonly [number, number]): State => create(w, { seed: 2, ride: 'wheel', at: { at: [x, F, z], yaw: Math.atan2(z - to[1], to[0] - x) } })
  const rolls = (s: State, until: () => boolean): boolean => {
    for (let i = 0; i < 600 && !until(); i++) step(w, s, { drive: 1 })
    return until()
  }
  for (const [x, z] of [[176, -170], [168, -190.5], [226, -182]] as const) {
    const s = at(x, z, [LOOP.x, (LOOP.z0 + LOOP.z1) / 2])
    expect(rolls(s, () => s.rail?.id === 'flips.loop'), `the loop, from ${x}, ${z}`).toBe(true)
  }
  const s = at(224, -156, [CANNON.x, CANNON.z])
  expect(rolls(s, () => s.held === 'flips.cannon')).toBe(true)
})
// Whatever had knocked one pin over before him, the bucket or the wave of the car, had taken the strike away from him (2026-12-31).
it('says strike for his own first pin, whether or not one lies there already', () => {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [PINS_LATER.x - 14, F, PINS_LATER.z], yaw: 0 } })
  step(w, s, {})
  // The outermost of the last row.
  const i = w.loose.reduce((last, l, k) => (l.kind.id === 'bigpin' ? k : last), -1), { at, q } = w.loose[i]!
  s.loose.push({ i, at, q, v: [5, 2, 0], w: [0, 0, 0], quiet: 0 })
  for (let k = 0; k < 300 && !s.moments.some((m) => m.kind === 'strike' && m.weight >= 4); k++) step(w, s, { drive: 1 })
  expect(s.moments.some((m) => m.kind === 'strike' && m.weight >= 4)).toBe(true)
})
// Regression (a stranger, 2026-12-31): "the pins are already tumbling while I am still two lengths away. I wanted to be the ball." It was the anvil on his own head, and the lift of the jury.
it('leaves the pins to him: with nothing but W from the gate his is the first of them to fall', () => {
  const s = create(w, { seed: 3, ride: 'wheel', at: w.spots['flips.gate']! })
  for (let k = 0; k < 1100 && !s.moments.some((m) => m.kind === 'strike'); k++) step(w, s, { drive: 1 })
  expect(s.found).toContain('anvil')
  expect(s.moments.filter((m) => m.kind === 'strike').map((m) => m.weight)).toEqual([4])
})

// Whoever closes the page beside the wall comes back to the same drawing: all that the chalk mouse knows is in the state. And it stays as cheap as was asked: 3,000 triangles beside it, none from sixty metres on.
it('the drawing on the outside of the rim is the same after a reload, bumps into nobody and costs what it may', () => {
  const s = create(w, { seed: 3, ride: 'wheel', at: { at: [121, F, -190], yaw: -Math.PI / 2 } }), it_ = w.actors.filter((a) => ['flips.outside', 'flips.boards', 'flips.bulbs'].includes(a.id))
  expect(it_.length).toBe(3)
  expect(it_.some((a) => a.body)).toBe(false)
  const drawn = (of: State, far = 0): Float32Array => {
    const sink = new Sink(), eye = eyeOf(w, of), shot = { ...eye, at: [eye.at[0] - far, eye.at[1], eye.at[2]], w: 1600, h: 900 } as unknown as Shot
    for (const a of it_) a.draw(of.cast[a.id], sink, of, shot, w)
    return sink.data.slice(0, sink.n)
  }
  let most = 0
  for (let t = 0; t < 600; t++) {
    step(w, s, { drive: t % 200 < 150 ? 1 : 0, jump: t % 90 < 8 })
    if (t % 60 === 59) most = Math.max(most, drawn(s).length / FLOATS / 3)
  }
  expect(most).toBeGreaterThan(500)
  expect(most).toBeLessThan(3000)
  expect(drawn(JSON.parse(JSON.stringify(s)) as State)).toEqual(drawn(s))
  Object.assign(s.ride, { at: [40, 5, -190] })
  for (let t = 0; t < 3; t++) step(w, s, {})
  expect(drawn(s, 20).length).toBe(0)
})

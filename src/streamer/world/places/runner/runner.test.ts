import { expect, it } from 'vitest'
import { bringAll, type LiftMe } from '../../isle/lift'
import { steer } from '../../isle/steer'
import { buildNow } from '../../land/build'
import { MAPS } from '../../maps'
import { create, step } from '../../ride'
import { heightAt } from '../../solid'
import type { State, Wheel } from '../../types'
import { along, whereOn } from '../ring/road'
import { find, HALF, LIPS, LONG, on, point } from './line'
import { LEAVES } from './ways'

// The road everybody comes over in the first minute, with nothing but W: what the ring, the ride and the land do to it is seen here first.

const w = buildNow(MAPS.island!)
/** On the last planks of the singing road, at the pace he comes over them. */
function comes(seed: number): State {
  const { x, z, yaw } = along(LEAVES - 10)
  const s = create(w, { seed, ride: 'wheel', at: { at: [x, w.solid.under(x, 30, z)!.y, z], yaw } })
  ;(s.ride as Wheel).v = 8
  // The dummy, who stands there until somebody brings him home (isle/first/errand.ts), is home.
  bringAll(w, s, ['dummy'])
  return s
}

it('whoever only holds W is taken up on the belt, gets down without a fall, is thrown up twice, saves himself once, and is back on the ring', () => {
  for (const seed of [1, 2, 3]) {
    const s = comes(seed), seen = new Set<string>()
    let [saves, flights, air, furthest] = [0, 0, 0, 0]
    for (let i = 0; i < 60 * 60 && Math.hypot(s.ride.at[0], s.ride.at[2]) > 172.5 || i < 600; i++) {
      step(w, s, { drive: 1 })
      if (s.rail) seen.add(s.rail.id)
      if (s.fall) seen.add('fall')
      if (s.moments.some((m) => m.tick === s.tick && m.kind === 'save')) saves++
      if ((s.ride as Wheel).air === 20) flights++
      air = Math.max(air, (s.ride as Wheel).air)
      if (!s.rail) furthest = Math.max(furthest, find(s.ride.at[0], s.ride.at[2])?.s ?? 0)
    }
    expect([[...seen], saves, flights]).toEqual([['runner.belt'], 1, 2])
    expect(furthest).toBeGreaterThan(LONG - 3)
  }
})

// "My thumb is straight up and he swings off along a path by himself, away from where the parasol pointed. Who is steering?" (a stranger, 2026-12-31)
it('whoever steers stays on the ring; and so does he who only holds W with Grandma on top, for she points along it', () => {
  const steers = comes(4), carries = comes(4)
  step(w, carries)
  Object.assign(carries.cast.grandma as LiftMe, { does: 'rides', word: true })
  let belt = false
  for (let i = 0; i < 60 * 6; i++) {
    const p = along(whereOn(steers.ride.at[0], steers.ride.at[2]).s + 9)
    step(w, steers, steer(steers, [p.x, 0, p.z]))
    step(w, carries, { drive: 1 })
    belt ||= carries.rail?.id === 'runner.belt'
  }
  expect([steers.rail, Math.abs(Math.hypot(steers.ride.at[0], steers.ride.at[2]) - 172) < 14]).toEqual([null, true])
  expect([belt, Math.abs(Math.hypot(carries.ride.at[0], carries.ride.at[2]) - 172) < 14]).toEqual([false, true])
})

it('whoever presses right for a moment where it ends is on the belt again', () => {
  const s = create(w, { seed: 5, ride: 'wheel', at: w.spots['runner.end']! })
  ;(s.ride as Wheel).v = 8
  for (let i = 0; i < 60 * 12 && !s.rail; i++) step(w, s, { drive: 1, lean: i > 5 && i < 30 ? 1 : 0 })
  expect(s.rail?.id).toBe('runner.belt')
  // And it sounds like one (noise/rolling.ts).
  step(w, s, { drive: 1 })
  expect((s.ride as Wheel).floor).toBe('rubber')
})

/** On the road, so far along and so far beside its middle. */
function rolls(s0: number, v: number, seed = 1, u = 0): State {
  const s = create(w, { seed, ride: 'wheel', at: { at: point(s0, u, 0.1), yaw: on(s0).yaw } })
  ;(s.ride as Wheel).v = v
  return s
}
/** Seconds until he is at its end with W held and whatever else `keys` presses; Infinity if he is not there in time. */
function ends(s: State, most: number, keys: (s: State) => { lean?: number; jump?: boolean } = () => ({})): number {
  for (let i = 0; i < most * 60; i++) {
    step(w, s, { drive: 1, ...keys(s) })
    if (!s.fall && (find(s.ride.at[0], s.ride.at[2])?.s ?? 0) > LONG - 3 && s.ride.at[1] > 5) return i / 60
  }
  return Infinity
}

it('whoever jumps wherever he likes stays on it: he had gone over the rims, down the cliff and into the sea (2026-12-30)', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) expect([seed, ends(rolls(30, 12, seed), 30, (s) => ({ jump: (s.tick + seed * 11) % 120 < 18 })) < 30]).toEqual([seed, true])
})

it('the fastest jump off a crest is no fall, and he had been squashed by it from 15.5 m/s on', () => {
  for (const lip of LIPS) for (const v of [15.5, 18]) {
    const s = rolls(lip - 7, v)
    for (let i = 0; i < 180; i++) {
      const here = find(s.ride.at[0], s.ride.at[2])!.s
      if (here < lip - 1) Object.assign(s.ride, { v })
      if (here < lip) (s.ride as Wheel).turn = here - lip
      step(w, s, { drive: 1, jump: here < lip - 0.5 })
      expect([lip, v, s.fall?.kind]).toEqual([lip, v, undefined])
    }
  }
})

it('out of the sea beside it, and from facing up it after a fall, W alone has him down it', () => {
  const swims = rolls(200, 9)
  for (let i = 0; i < 20; i++) step(w, swims, { drive: 1 })
  const [x, , z] = point(206, -6.5)
  swims.ride.at = [x, 3, z]
  expect(ends(swims, 25)).toBeLessThan(25)
  const faces = rolls(60, 0)
  Object.assign(faces.ride, { yaw: on(60).yaw + Math.PI, fell: 0 })
  expect(ends(faces, 35)).toBeLessThan(35)
})

it('the ground is nowhere higher than the rug on it', () => {
  const through: string[] = []
  for (let s = 0.5; s < LONG - 3; s += 0.5) for (let u = -3.2; u <= 3.2; u += 0.4) {
    const p = point(s, u)
    if (heightAt(w.land, p[0], p[2]) > p[1] - 0.04) through.push(`${s} ${u.toFixed(1)}`)
  }
  expect(through).toEqual([])
})

it('nothing that grows on the island stands on it', () => {
  const on = w.copies.flatMap(({ prop, at, n }) => (prop.id.startsWith('runner.') ? [] : Array.from({ length: n }, (_, i) => [prop.id, at[i * 15]!, at[i * 15 + 2]!] as const)))
    .filter(([, x, z]) => Math.abs(find(x, z)?.u ?? 99) < HALF)
  expect(on).toEqual([])
})

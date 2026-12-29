import { describe, expect, it } from 'vitest'
import { atIn, box, hex, turned } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import type { Car, CarModel, MapDef, Spot, World } from '../types'
import { heightAt } from '../solid'
import { carpark } from './carpark'
import { CARS, frameOf } from './cars'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { oxAt } from './ox'
import { throwOut } from './thrown'

// Whoever holds W gets on, whatever he sits in: both of these were found by somebody who could not.

const lot = buildNow(carpark)
const cars = Object.keys(CARS) as CarModel[]
/** Seconds of W until `there`, at most `most`. */
function drives(w: World, ride: CarModel, at: Spot, there: (c: Car) => boolean, most = 15): number {
  const s = create(w, { seed: 1, ride, at }), c = s.ride as Car
  let i = 0
  while (i < most * 60 && !there(c)) {
    step(w, s, { drive: 1 })
    i++
  }
  return i / 60
}

describe('a car', () => {
  it('hauls itself out of a pond, whichever way it points', () => {
    const { x, z } = { x: 110, z: 86 }
    for (const m of cars) for (const yaw of [0.3, 1.9, 3.4, 5]) {
      expect(drives(lot, m, { at: [x, -1, z], yaw }, (c) => Math.hypot(c.at[0] - x, c.at[2] - z) > 20), `${m}, ${yaw}`).toBeLessThan(12)
    }
  })
  it('leaps out where there is only a wall', () => {
    const w = buildNow({ ...carpark, id: 'basin', half: 60, sea: null, places: [], land: (x, z) => (Math.max(Math.abs(x), Math.abs(z)) < 14 ? -5 : 2), paint: () => ({ floor: 'stone' }),
      waters: [{ id: 'basin', y: 0, inside: (x, z) => Math.max(Math.abs(x), Math.abs(z)) < 15 }], start: { at: [0, 0, 0], yaw: 0 } } as MapDef)
    for (const m of cars) expect(drives(w, m, { at: [0, -1, 0], yaw: 0.2 }, (c) => c.at[0] > 18 && c.at[1] > 1.5), m).toBeLessThan(15)
  })
  it('is under him again where he lies after a crash, on the ground', () => {
    const s = create(lot, { seed: 1, ride: 'racer', at: lot.spots['lot.wall'] }), c = s.ride as Car
    let fell = false
    for (let i = 0; i < 900 && !(fell && !s.fall); i++) {
      step(lot, s, { drive: 1 })
      fell ||= !!s.fall
    }
    expect(fell && !s.fall).toBe(true)
    expect(c.at[1] - lot.solid.under(c.at[0], c.at[1] + 2, c.at[2])!.y).toBeLessThan(0.6)
  })
  it('comes down again from a slope that is too steep, and never gets over the rim', () => {
    for (const m of cars) {
      let up = false
      expect(drives(lot, m, { at: [60, 0, -20], yaw: 0 }, (c) => {
        up ||= c.at[1] > 6
        return up && c.at[1] < 0.5 && Math.abs(c.at[0]) < 128
      }, 18), m).toBeLessThan(18)
    }
  })
  it('has him bowl over the pins, however fast the ducks are who drive elsewhere', () => {
    const s = create(lot, { seed: 1, ride: 'racer', at: { at: [0, 0, 84], yaw: Math.PI / 2 } })
    for (let i = 0; i < 900 && !(s.fall && s.tick > s.fall.up); i++) step(lot, s, { drive: 1 })
    const down = s.loose.filter((l) => lot.loose[l.i].kind.id === 'pin' && 1 - 2 * (l.q[0] ** 2 + l.q[2] ** 2) < 0.75)
    expect(down.length).toBeGreaterThan(9)
  })
  it('is seen when he backs into a wall and drives on, and D is always the right of the picture', () => {
    const w = buildNow({ ...carpark, id: 'corner', half: 60, sea: null, land: () => 0, paint: () => ({ floor: 'road' }), start: { at: [0, 0, 0], yaw: 0 },
      places: [{ id: 'corner', file: '', x: 0, z: 0, rx: 60, rz: 60, build: (site) => site.draw((s) => box(s, turned([-16, 8, 0], 0), [5, 8, 30], hex(0xff8a1f)), { solid: true }) }] } as MapDef)
    for (const m of cars) for (const yaw of [0, 0.5, -0.8]) {
      const s = create(w, { seed: 1, ride: m, at: { at: [0, 0, 0], yaw } }), c = s.ride as Car
      let hidden = 0
      for (let i = 0; i < 480; i++) {
        step(w, s, i < 60 ? { drive: 1 } : i < 300 ? { drive: -1, lean: i > 200 ? 1 : 0 } : { drive: 1 })
        const { at, aim } = eyeOf(w, s)
        hidden = w.solid.ray(at, atIn(frameOf(c), CARS[m].seat)) ? hidden + 1 : 0
        expect(hidden, `${m}, ${yaw}, tick ${i}`).toBeLessThan(10)
        expect(Math.cos(Math.atan2(at[2] - aim[2], aim[0] - at[0]) - c.yaw), `${m}, ${yaw}, tick ${i}`).toBeGreaterThan(-0.35)
      }
    }
  })
  it('stops for him beside a wall and not in it, and can back away from there', () => {
    const w = buildNow({ ...carpark, id: 'walls', half: 40, sea: null, places: [{ id: 'walls', file: 'walls', x: 0, z: 0, rx: 30, rz: 30,
      build: (site) => site.draw((s) => box(s, turned([10, 4, 0], 0), [1, 4, 12], [1, 1, 1]), { solid: true }) }], land: () => 0, paint: () => ({ floor: 'stone' }), waters: [], start: { at: [-10, 0, 0], yaw: 0 } } as MapDef)
    for (const m of cars) for (const z of [0, 3]) {
      const s = create(w, { seed: 1, ride: m, at: { at: [-10, 0, 0], yaw: 0 } }), c = s.ride as Car
      throwOut(s, c, [0, 0, 0], { at: c.at, n: [0, 1, 0], hard: 0, floor: 'stone' })
      Object.assign(s.fall!.him, { at: [8.3, 0.6, z], v: [0, -1, 0], w: [0, 0, 0] })
      for (let i = 0; i < 400 && s.fall; i++) step(w, s, {})
      // The wall begins at 9: no wheel is in it, nor the whole car behind it.
      expect(s.fall, m).toBeNull()
      expect(c.at[0], m).toBeLessThan(9 - CARS[m].wheels[1][2] * 0.5)
      const from = c.at
      for (let i = 0; i < 90; i++) step(w, s, { drive: -1 })
      expect(Math.hypot(c.at[0] - from[0], c.at[2] - from[2]), m).toBeGreaterThan(m === 'wagon' ? 0.5 : 3)
    }
  })
  it('and he himself never falls through the ground, however fast he comes', () => {
    for (const fast of [30, 45, 60, 90, 140]) for (let k = 0; k < 7; k++) {
      const s = create(lot, { seed: 1, ride: 'stunt', at: lot.spots['lot.wall'] }), c = s.ride as Car
      throwOut(s, c, [0, 0, 0], { at: c.at, n: [0, 1, 0], hard: 0, floor: 'road' })
      Object.assign(s.fall!.him, { at: [c.at[0], c.at[1] + 30 + k * 0.31, c.at[2]], v: [0, -fast, 0], w: [0, 0, 0] })
      let low = Infinity
      for (let i = 0; i < 200 && s.fall; i++) {
        step(lot, s, {})
        low = Math.min(low, (s.fall?.him.at[1] ?? Infinity) - c.at[1])
      }
      expect(low, `${fast} m/s`).toBeGreaterThan(-0.5)
    }
  })
  // Both made the picture a plain colour and the points NaN (found by a tester, 2026-12-29).
  it('jumps while gravity is off', () => {
    for (const m of cars) {
      const s = create(lot, { seed: 1, ride: m, at: lot.spots['lot.wall'], bugs: ['gravityQuits'] }), c = s.ride as Car, from = c.at[1]
      c.bug.free = 200
      let high = 0
      for (let i = 0; i < 400; i++) {
        step(lot, s, { jump: i < 12 })
        high = Math.max(high, c.at[1] - from)
        expect(Number.isFinite(c.at[1] + c.v + c.yaw), `${m}, tick ${i}`).toBe(true)
      }
      expect(high, m).toBeGreaterThan(1)
    }
  })
  it('comes out of the hole in the floor, though he has left it in there', () => {
    // From a little after the floor has gone until long after it is back: whenever he flies out, and whenever the car is with him again.
    for (const at of [404, 430, 470]) for (const sits of [4, 40, 200]) {
      const s = create(lot, { seed: 1, ride: 'stunt', at: lot.spots.start, bugs: ['fallThrough'] }), c = s.ride as Car
      let under = 0
      for (let i = 0; i < 1400; i++) {
        if (s.tick === at) {
          throwOut(s, c, [0, 0, 0], { at: c.at, n: [0, 1, 0], hard: 0, floor: 'road' })
          Object.assign(s.fall!, { him: { ...s.fall!.him, at: [c.at[0], 3, c.at[2]] }, still: s.tick + 1, up: s.tick + sits })
        }
        step(lot, s, {})
        expect(Number.isFinite(c.at[0] + c.at[1] + c.v), `${at}, ${sits}, tick ${i}`).toBe(true)
        under = c.at[1] < -3 ? under + 1 : 0
        expect(under, `${at}, ${sits}, tick ${i}`).toBeLessThan(260)
      }
    }
  })
  // Regression (third check, 2026-12-29): it was put down level beside him; on a hill its back wheels stood in the ground, found none, and it drove on in there.
  it('comes to him on a hill and stands on it with all four wheels', () => {
    for (const ride of ['racer', 'stunt', 'family'] as const) for (const x of [-6, 3, 9]) {
      const s = create(lot, { seed: 1, ride, at: { at: [x, 0, 84], yaw: Math.PI / 2 } }), c = s.ride as Car
      let deep = 0
      for (let i = 0; i < 60 * 25; i++) {
        step(lot, s, { drive: 1 })
        if (s.fall) continue
        const f = frameOf(c)
        const under = CARS[ride].wheels.filter(([a, , b]) => { const p = atIn(f, [a, 0, b]); return heightAt(lot.land, p[0], p[2]) - p[1] > 0.7 }).length
        deep = under > 1 ? deep + 1 : 0
        expect(deep, `${ride} from ${x}, second ${(i / 60).toFixed(1)}: ticks with two wheels in the ground`).toBeLessThan(20)
      }
    }
  })
  it('stops with its ox and not behind him', () => {
    const s = create(lot, { seed: 1, ride: 'wagon', at: { at: [12, 0, -58], yaw: Math.PI / 2 } }), c = s.ride as Car
    let far = 0
    for (let i = 0; i < 500; i++) {
      step(lot, s, { drive: 1 })
      far = Math.min(far, atIn(oxAt(c), [2.6, 1.8, 0])[2])
    }
    // The concrete behind the boxes begins here.
    expect(far).toBeGreaterThan(-77.6)
    expect(far).toBeLessThan(-76)
  })
})

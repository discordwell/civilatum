import { expect, it } from 'vitest'
import { box, cross, dot, sub, unit, WORLD } from '../../deadwatch/ending/mesh'
import { machine } from '../isle/machine'
import { buildNow } from '../land/build'
import type { Eye, Input, Lens, MapDef, Site, State, V3, Wheel, World } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { lentOf } from './lent'
import { narrow } from './narrow'
import { park } from './park'

// What two strangers wrote down at their first ride (2026-12-31): each time they could not see where they were going.

const field = (build?: (site: Site) => void): World =>
  buildNow({ ...park, id: 'eye', half: 60, sea: null, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build, start: { at: [0, 0, 0], yaw: 0 } } as MapDef)
const lens = (l: Partial<Lens> & Pick<Lens, 'eye'>) => (site: Site): void => site.lens({ id: 'lent', at: [0, 5, 0], half: [6, 10, 60], blend: 0.5, ...l })
/** Where a point is in the picture: -1 to 1 from its left and from its foot; null behind the eye. */
function on(e: Eye, p: V3, shape = 1.78): readonly [number, number] | null {
  const f = unit(sub(e.aim, e.at)), r = unit(cross(f, e.up)), u = cross(r, f), d = sub(p, e.at), far = dot(d, f) * Math.tan(e.wide / 2)
  return far > 0 ? [dot(d, r) / far / shape, dot(d, u) / far] : null
}
const BESIDE = 4.6
const inside = (q: readonly [number, number] | null): boolean => !!q && Math.abs(q[0]) < 1 && Math.abs(q[1]) < 1
const him = (s: State): V3 => [s.ride.at[0], s.ride.at[1] + 2, s.ride.at[2]]
/** He begins where he looks along x. */
const begin = (w: World, x: number, z = 0): State => create(w, { seed: 1, ride: 'wheel', at: { at: [x, 0, z], yaw: 0 } })
function ride(w: World, s: State, n: number, key: Input, each: (e: Eye, i: number) => void = () => {}): void {
  for (let i = 0; i < n; i++) { step(w, s, key); each(eyeOf(w, s), i) }
}

it('shows him the ground he rolls back into', () => {
  const w = field(), s = begin(w, 20), eyes: Eye[] = [], ats: V3[] = []
  ride(w, s, 60, { drive: 1 })
  ride(w, s, 360, { drive: -1 }, (e) => { eyes.push(e); ats.push([s.ride.at[0], 0.3, s.ride.at[2]]) })
  // From a second after he has begun to roll back: where he is a second later.
  const from = ats.findIndex((p, i) => i > 0 && p[0] < ats[i - 1]![0]) + 60
  for (let i = from; i + 60 < ats.length; i++) expect(inside(on(eyes[i]!, ats[i + 60]!)), `tick ${i}`).toBe(true)
})

/** How much of the picture is covered by what stands nearer to the eye than he does, but for the ground. */
function covered(w: World, e: Eye, far: number): number {
  const f = unit(sub(e.aim, e.at)), r = unit(cross(f, e.up)), u = cross(r, f), high = Math.tan(e.wide / 2)
  let n = 0
  for (let i = 0; i < 16; i++) for (let j = 0; j < 9; j++) {
    const [a, b] = [((i + 0.5) / 8 - 1) * high * 1.78, (1 - (j + 0.5) / 4.5) * high]
    const hit = w.solid.ray(e.at, [0, 1, 2].map((k) => e.at[k]! + (f[k]! + r[k]! * a + u[k]! * b) * far) as unknown as V3)
    if (hit && Math.abs(hit.n[1]) < 0.7) n++
  }
  return n / 144
}

it('does not look past the edge of a board that fills the picture for longer than a moment', () => {
  // Boards beside the road, one after the other: one saw him all the time, and nothing of where he went.
  const boards = (site: Site): void => site.draw((o) => { for (const x of [-20, -4, 12]) box(o, { ...WORLD, o: [x, 2.6, BESIDE] }, [2.4, 2.6, 0.12], [1, 1, 1]) }, { solid: true })
  const w = field(boards), s = begin(w, -40)
  let [run, most] = [0, 0]
  ride(w, s, 480, { drive: 1 }, (e) => { most = Math.max(most, (run = covered(w, e, Math.hypot(...sub(him(s), e.at)) - 1.2) > 1 / 8 ? run + 1 : 0)) })
  expect(most / 60).toBeLessThan(0.2)
})

it('goes through a gate after him without its side before the lens, at whatever angle he turns off', () => {
  // Third link, P4636 and P10776 (2026-12-31): half of an upright picture was the post he had just passed. A gate far from where the others ride: it is known to every world here.
  const Z = 44, [wide, thick] = [8, 1]
  const w = field((site) => {
    narrow({ x: 0, z: Z, yaw: 0, wide, long: 2 * thick, low: 4.5 })
    site.draw((o) => { for (const k of [-1, 1]) box(o, { ...WORLD, o: [0, 5, Z + k * (wide / 2 + 3)] }, [thick, 5, 3], [1, 1, 1]) }, { solid: true })
  })
  for (const [aside, yaw] of [[0, -0.3], [3.4, 0.25], [-3.4, -0.25], [-2.5, 0.3]] as const) {
    const s = create(w, { seed: 1, ride: 'wheel', at: { at: [-17, 0, Z + aside + Math.tan(yaw) * 17], yaw } })
    ;(s.ride as Wheel).v = 7
    let [run, most] = [0, 0]
    ride(w, s, 260, { drive: 1 }, (e) => { most = Math.max(most, (run = covered(w, e, Math.hypot(...sub(him(s), e.at)) * 0.66) > 1 / 3 ? run + 1 : 0)) })
    expect(most / 60, `${aside} metres beside the middle, turned by ${yaw}`).toBeLessThan(0.34)
  }
})

it('gives him back when the eye of a place has lost him', () => {
  // It looks at the sky over there, for as long as he likes.
  const w = field(lens({ half: [60, 10, 60], eye: () => ({ at: [0, 4, 0], aim: [0, 20, 40], up: [0, 1, 0], wide: 0.9 }) })), s = begin(w, 5)
  let gone = 0
  ride(w, s, 240, { drive: 1 }, (e, i) => { if (i > 60 && !inside(on(e, him(s)))) gone++ })
  expect(gone).toBe(0)
})

it('is about him when a place lends it and does not say so: or nothing would go from before him', () => {
  // Among the poppies before the mountain stem after stem had gone through the picture (a stranger, 2026-12-31).
  const from = { at: [0, 6, 14], aim: [0, 1, 0], up: [0, 1, 0], wide: 0.9 } as const, w = field(lens({ eye: () => from })), s = begin(w, 0)
  let e: Eye | null = null
  ride(w, s, 60, {}, (now) => { e = now })
  expect(lentOf(s)).toBe('lent')
  expect(e!.on).toBeDefined()
})

it('does not take an eye and give it back within a second, wherever he turns at the edge of its box', () => {
  const w = field(lens({ eye: (s) => ({ at: [s.ride.at[0], 5, 14], aim: him(s), up: [0, 1, 0], wide: 0.9 }) })), s = begin(w, -9)
  let [was, since] = ['', -999]
  const spans: number[] = []
  // To and fro over the edge at x = -6.
  ride(w, s, 60, { drive: 1 })
  for (let k = 0; k < 14; k++) ride(w, s, 25, { drive: s.ride.at[0] > -6 ? -1 : 1 }, () => { if (lentOf(s) !== was) { spans.push(s.tick - since); [was, since] = [lentOf(s), s.tick] } })
  expect(spans.length, 'it comes and goes').toBeGreaterThan(1)
  expect(Math.min(...spans)).toBeGreaterThanOrEqual(60)
})

it('comes round to his face before he falls, in a film too; and with reduced motion it stays where it is and leans with nobody', () => {
  const w = field(), near = (calm: boolean | 'film'): { far: number; leans: number } => {
    const s = begin(w, -40)
    let [far, leans] = [99, 0]
    for (let i = 0; i < 900 && !s.fall; i++) {
      step(w, s, { drive: 1, lean: i < 120 ? 0 : 1 })
      const e = eyeOf(w, s, 1.78, calm)
      // To his head: the cheese tips about its middle, and he bends the other way.
      const { at, yaw, lean } = s.ride as Wheel, out = 1.1 * Math.sin(lean)
      far = Math.min(far, Math.hypot(...sub(e.at, [at[0] + Math.sin(yaw) * out, at[1] + 2.9, at[2] + Math.cos(yaw) * out])))
      leans = Math.max(leans, Math.hypot(e.up[0], e.up[2]))
    }
    return { far, leans }
  }
  for (const how of [false, 'film'] as const) {
    expect(near(how).far).toBeLessThan(4.8)
    expect(near(how).leans).toBeGreaterThan(0.15)
    // Twelve degrees, and no more.
    expect(near(how).leans).toBeLessThan(0.21)
  }
  expect(near(true).far).toBeGreaterThan(5.5)
  expect(near(true).leans).toBe(0)
})

it('sees him in front of a machine he has backed into, and never stands inside it; and forwards it still takes his cheese', () => {
  const w = field((site) => machine(site, 'carGame', 0, 0, 0)), him_ = (s: State): V3 => [s.ride.at[0], s.ride.at[1] + 1.6, s.ride.at[2]]
  const back = begin(w, 4.6)
  let [hid, most] = [0, 0]
  ride(w, back, 300, { drive: -1 }, (e) => { most = Math.max(most, (hid = w.solid.ray(him_(back), e.at) ? hid + 1 : 0)) })
  expect(most / 60).toBeLessThan(0.25)
  const on_ = create(w, { seed: 1, ride: 'wheel', at: { at: [14, 0, 0], yaw: Math.PI } })
  ride(w, on_, 240, { drive: 1 })
  expect(on_.held).toMatch(/^machine-/)
})

it('does not go over to his other side while he steers', () => {
  // A wall close on his right, where it likes to be, and he swings to and fro beside it: his left stays where it was.
  const w = field((site) => site.draw((o) => box(o, { ...WORLD, o: [-2, 4, 1.62] }, [8, 4, 0.12], [1, 1, 1]), { solid: true })), s = begin(w, -40), sides: number[] = []
  ride(w, s, 200, { drive: 1 })
  for (let k = 0; k < 11; k++) ride(w, s, 25, { drive: 1, lean: k % 2 ? 0.12 : -0.12 }, (e) => {
    const { at, yaw } = s.ride, round = Math.atan2(e.at[2] - at[2], at[0] - e.at[0]) - yaw
    if (Math.abs(Math.sin(round)) > 0.15) sides.push(Math.sign(Math.sin(round)))
  })
  expect(new Set(sides).size).toBe(1)
})

it('is there at once when a game sets him down somewhere else in the middle of his fall', () => {
  const w = field(), s = begin(w, -40)
  ride(w, s, 60, { drive: 1 })
  Object.assign(s.ride as Wheel, { lean: 1.3, leanV: 2 })
  for (let i = 0; i < 60 && !s.fall; i++) ride(w, s, 1, { drive: 1 })
  ride(w, s, 5, {})
  // Out of the water and up on his road again (places/runner).
  s.fall!.him = { ...s.fall!.him, at: [30, 8, 30] }
  s.ride.at = [30, 7.4, 30]
  ride(w, s, 1, {})
  expect(Math.hypot(...sub(eyeOf(w, s).at, s.fall!.him.at))).toBeLessThan(12)
})

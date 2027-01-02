import { expect, it } from 'vitest'
import { box, WORLD } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import type { Eye, Input, Lens, MapDef, Site, State, V3, World } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { beginFall } from './fall'
import { park } from './park'
import { cheeseOf } from './skid'
import { capHigh } from './splat'

// What two art directors would never let out of the house (2027-01-01): "the best moment of the ride ends in its worst picture", each time through one thing that stands between him and the lens.

const field = (build: (site: Site) => void): World =>
  buildNow({ ...park, id: 'free', half: 90, sea: null, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build, level: { grass: () => 0 }, start: { at: [0, 0, 0], yaw: 0 } } as MapDef)
function ride(w: World, x: number, n: number, keys: (t: number, s: State) => Input, each: (e: Eye, s: State, t: number) => void): State {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, 0, 0], yaw: 0 } })
  s.saves = 99
  for (let t = 0; t < n; t++) { step(w, s, keys(t, s)); each(eyeOf(w, s), s, t) }
  return s
}
const far = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
const look = (at: V3, s: State): Eye => ({ at, aim: [s.ride.at[0], 2, 0], up: [0, 1, 0], wide: 0.9 })
const wall = (x: number, z: number, half: V3) => (site: Site): void => site.draw((o) => box(o, { ...WORLD, o: [x, half[1], z] }, half, [1, 1, 1]), { solid: true })

// Off the neck of the ox: the eye behind him had only just been given back, whoever gets one keeps it for a second, and in that second it went through the animal's head.
it('makes a cut that a place has set in the very moment for which it is set, and goes back with one', () => {
  const w = field((site) => {
    const lens = (id: string, from: number, to: number, blend: number, at: V3): Omit<Lens, 'id'> & { id: string } => ({ id, at: [(from + to) / 2, 5, 0], half: [(to - from) / 2, 20, 20], blend, eye: (s) => look(at, s) })
    site.lens(lens('soft', -30, -10, 1, [-20, 4, -9]))
    site.lens(lens('cut', -7, 10, 0, [0, 3, 12]))
  })
  let [late, soft, was]: [number, number, Eye | null] = [0, 0, null]
  ride(w, -45, 620, () => ({ drive: 1 }), (e, s) => {
    const x = s.ride.at[0]
    if (x > -6.9 && x < 9.9 && far(e.at, [0, 3, 12]) > 0.5) late++
    // On its way back it is nowhere in between.
    if (was && x > 10.5 && x < 16 && far(e.at, was.at) > 1 && far(e.at, was.at) < 4) soft++
    was = e
  })
  expect(late).toBeLessThan(3)
  expect(soft).toBe(0)
})

it('takes of several places that one offers the one from which one sees him, and stays there', () => {
  const at = (s: State, z: number): V3 => [s.ride.at[0], 3, z], w = field((site) => {
    wall(0, 4, [14, 5, 0.3])(site)
    site.lens({ id: 'two', at: [0, 5, 0], half: [12, 20, 20], blend: 0, eye: (s) => ({ ...look(at(s, 8), s), or: [{ at: at(s, -8), aim: [s.ride.at[0], 2, 0] }], both: true }) })
  })
  let [there, all] = [0, 0]
  ride(w, -40, 620, () => ({ drive: 1 }), (e, s) => { if (Math.abs(s.ride.at[0]) < 11.5) { all++; if (far(e.at, at(s, -8)) < 0.5) there++ } })
  expect(all).toBeGreaterThan(60)
  expect(there / all).toBeGreaterThan(0.95)
})

// At the cairn he lay on a stone four metres over the grass, and the lens went down to a metre over that: for two seconds one saw the underside of his cheese (2027-01-01).
it('stays over him who lies on something high, and does not go down to the ground beside it', () => {
  const w = buildNow({ ...park, id: 'ledge', half: 90, sea: null, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], level: { grass: () => 0 }, start: { at: [0, 6, 0], yaw: 0 }, build: (site: Site) => site.draw((o) => box(o, { ...WORLD, o: [0, 3, 0] }, [60, 3, 2.6], [1, 1, 1]), { solid: true }) } as MapDef), s = create(w, { seed: 1, ride: 'wheel', at: { at: [-20, 6, 0], yaw: 0 } })
  let [under, lies] = [0, 0]
  for (let t = 0; t < 420; t++) {
    step(w, s, { drive: t < 60 ? 1 : 0 })
    if (t === 90) beginFall(w, s, 'squash')
    const e = eyeOf(w, s)
    if (!s.fall || s.fall.still > s.tick || s.fall.him.at[1] < 5) continue
    lies++
    // Heaving it up and hopping onto it he is higher than the lens for a moment; the cheese never is.
    if (e.at[1] < (s.tick < s.fall.heave ? s.fall.him.at : cheeseOf(s, s.fall).at)[1]) under++
  }
  expect(lies).toBeGreaterThan(30)
  expect(under).toBe(0)
})

// After every deep fall it stayed right over him, and the last one saw of it was a helmet from above (2027-01-02).
it('comes down beside him after a deep fall, and sees his face and not his helmet', () => {
  const w = buildNow({ ...park, id: 'cliff', half: 90, sea: null, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], level: { grass: () => 0 }, start: { at: [-30, 24, 0], yaw: 0 }, build: (site: Site) => site.draw((o) => box(o, { ...WORLD, o: [-30, 12, 0] }, [30, 12, 8], [1, 1, 1]), { solid: true }) } as MapDef)
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [-14, 24, 0], yaw: 0 } })
  let last: { beside: number; over: number } | null = null
  for (let t = 1; t < 900; t++) {
    step(w, s, { drive: s.fall ? 0 : 1 })
    const e = eyeOf(w, s), f = s.fall
    if (f && s.tick >= f.still + 30 && s.tick < f.up) last = { beside: Math.hypot(e.at[0] - f.him.at[0], e.at[2] - f.him.at[2]), over: e.at[1] - f.him.at[1] }
    if (last && !f) break
  }
  expect(last).toBeTruthy()
  expect(last!.beside).toBeGreaterThan(4)
  expect(last!.over).toBeLessThan(3)
})

// Of six falls that two art directors looked at three were "a brown ball": his helmet up in the air was cut off by the edge, and as he ran for his wheel one saw his back (2027-01-02). Whoever moves the lens in a fall, the helmet or his wheel finds it out here.
it('has his helmet and his cheese in the picture of a fall, and stands where he looks when he goes for that', () => {
  const w = field(() => {})
  for (const [kind, lean] of [['tip', 1], ['tip', -1], ['bonk', 0], ['drop', 0]] as const) {
    let [flew, cut, gone, runs, back] = [0, 0, 0, 0, 0]
    ride(w, -40, 460, (t) => ({ drive: t < 90 ? 1 : 0 }), (e, s, t) => {
      if (t === 90 && s.ride.kind === 'wheel') { s.ride.lean = 0.3 * lean; beginFall(w, s, kind) }
      const f = s.fall
      if (!f || s.tick >= f.on - 10) return
      const shot = lens(e, 1600, 900), him = f.him.at, it = cheeseOf(s, f).at, high = capHigh(f, s.tick), lid = shot.see([him[0], him[1] + high + 0.5, him[2]]), cheese = shot.see(it)
      if (high) { flew++; if (!lid || lid.y < 0 || lid.y > 900) cut++ }
      if (!cheese || cheese.x < 0 || cheese.x > 1600 || cheese.y < 0 || cheese.y > 900) gone++
      if (s.tick < f.up || s.tick >= f.heave || Math.hypot(it[0] - him[0], it[2] - him[2]) < 1) return
      runs++
      if (Math.cos(Math.atan2(it[2] - him[2], it[0] - him[0]) - Math.atan2(e.at[2] - him[2], e.at[0] - him[0])) < 0) back++
    })
    expect(flew, kind).toBeGreaterThan(20)
    expect(cut, `${kind}: ticks without his helmet`).toBe(0)
    // (For a quarter of a second it may bounce under the edge: to have that in it too the lens had opened so far that he was a speck.)
    expect(gone, `${kind}: ticks without his cheese`).toBeLessThan(15)
    expect(back, `${kind}: ticks of ${runs} from behind`).toBe(0)
  }
})

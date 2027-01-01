import { expect, it } from 'vitest'
import { box, WORLD } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import type { Eye, Input, MapDef, Site, State, V3, World } from '../types'
import { create, step } from './engine'
import { eyeOf } from './eye'
import { beginFall } from './fall'
import { apart, FACE, hides } from './level'
import { park } from './park'
import { sightOf } from './sight'

// What an art director said about forty-four pictures of a ride on the alp (2027-01-01): uphill the lens looks at the floor, wood stands between him and it, and in a fall it drives through his face.

const field = (land: (x: number, z: number) => number = () => 0, build?: (site: Site) => void): World =>
  buildNow({ ...park, id: 'level', half: 90, sea: null, land, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build, level: { grass: () => 0 }, start: { at: [0, 0, 0], yaw: 0 } } as MapDef)
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const down = (e: Eye): number => { const d = sub(e.aim, e.at); return -Math.atan2(d[1], Math.hypot(d[0], d[2])) }
/** From the top of the picture, 0 to 1. */
const horizon = (e: Eye): number => 0.5 - Math.tan(down(e)) / Math.tan(e.wide / 2) / 2
/** He rides with these keys from there along x; `each` gets what one sees, tick by tick. */
function ride(w: World, x: number, n: number, keys: (t: number, s: State) => Input, each: (e: Eye, s: State, t: number) => void): State {
  const s = create(w, { seed: 1, ride: 'wheel', at: { at: [x, w.land ? w.map.land(x, 0) : 0, 0], yaw: 0 } })
  s.saves = 99
  for (let t = 0; t < n; t++) { step(w, s, keys(t, s)); each(eyeOf(w, s), s, t) }
  return s
}

it('keeps the horizon where it is, up a hill and down one', () => {
  for (const steep of [0, 0.25, -0.25]) ride(field((x) => x * steep), -50, 360, () => ({ drive: 1 }), (e, _s, t) => {
    if (t < 90) return
    // Uphill and down it goes along with the hill by a part of it, and no farther.
    expect(horizon(e), `steep ${steep}, tick ${t}`).toBeGreaterThan(0.28)
    expect(horizon(e), `steep ${steep}, tick ${t}`).toBeLessThan(steep > 0 ? 0.56 : 0.46)
    expect(down(e)).toBeLessThan((14.1 * Math.PI) / 180)
  })
})

/** From the top of the picture, 0 to 1, where a point is that lies straight before or over him. */
const high = (e: Eye, p: V3): number => { const d = sub(p, e.at), up = Math.atan2(d[1], Math.hypot(d[0], d[2])) + down(e); return 0.5 - Math.tan(up) / Math.tan(e.wide / 2) / 2 }

// In thirteen of forty-four pictures his wheel reached the lowest tenth or was cut off: uphill the lens had looked for the sky over the hill, and not at him (2027-01-01).
it('has him in the same place of the picture on the level, up a hill and down one, and uphill still sky over it', () => {
  for (const steep of [0, 0.15, 0.25, -0.2]) ride(field((x) => x * steep), -50, 360, () => ({ drive: 1 }), (e, s, t) => {
    if (t < 90) return
    const at = s.ride.at, n = Math.hypot(1, steep), eyes = high(e, [at[0] - (2.9 * steep) / n, at[1] + 2.9 / n, at[2]]), sole = high(e, at), says = `steep ${steep}, tick ${t}`
    expect(eyes, says).toBeGreaterThan(0.33)
    expect(eyes, says).toBeLessThan(0.48)
    expect(sole, says).toBeGreaterThan(0.68)
    expect(sole, says).toBeLessThan(0.86)
    // The edge of the land, far up the hill.
    expect(high(e, [at[0] + 60, (at[0] + 60) * steep, 0]), says).toBeGreaterThan(0.17)
  })
})

// At the cairn he had turned round while it was on its way from there back behind him, and the straight way led two metres past his nose: a mouse with his wheel cut off, as large as the picture (2027-01-01).
it('goes back to him from the eye of a place round him, and not past his nose, also when he turns meanwhile', () => {
  for (const side of [1, -1]) for (const until of [1, 1.5, 2, 2.5]) {
    const w = field(undefined, (site) => site.lens({ id: 'there', at: [0, 5, 0], half: [80, 10, 80], blend: 1.1, eye: (s) => (Math.abs(s.ride.yaw) < until ? { at: [s.ride.at[0] - 7.5, 3, s.ride.at[2] - 2 * side], aim: [s.ride.at[0], 2, s.ride.at[2]], up: [0, 1, 0], wide: 0.9 } : null) }))
    let near = Infinity, was: number | null = null, fast = 0
    ride(w, -40, 420, (t, s) => ({ drive: 1, lean: t > 60 && Math.abs(s.ride.yaw) < 2.9 ? side * 0.8 : 0 }), (e, s) => {
      if (s.fall) return
      const d = sub(e.at, s.ride.at), a = Math.atan2(d[2], d[0]), by = was === null ? 0 : a - was
      near = Math.min(near, Math.hypot(d[0], d[2]))
      fast = Math.max(fast, Math.abs(Math.atan2(Math.sin(by), Math.cos(by))) * 60)
      was = a
    })
    expect(near, `side ${side}, turned by ${until}`).toBeGreaterThan(4.5)
    // Nor does it whip round him: all that turned it at once had been 250 degrees a second.
    expect((fast * 180) / Math.PI, `side ${side}, turned by ${until}`).toBeLessThan(115)
  }
})

it('goes where it sees all of him, and not for a moment too late', () => {
  // A fence beside the road on the side it looks from, and after it a beam across.
  const w = field(undefined, (site) => site.draw((o) => {
    for (let x = -30; x < 10; x += 2.2) box(o, { ...WORLD, o: [x, 2.2, 2.6] }, [0.5, 2.2, 0.12], [1, 1, 1])
    for (const z of [-5, 5]) box(o, { ...WORLD, o: [30, 2.6, z] }, [0.4, 2.6, 0.4], [1, 1, 1])
  }, { solid: true }))
  let [run, most, all] = [0, 0, 0]
  ride(w, -60, 900, () => ({ drive: 1 }), (e, s) => { const hid = hides(s, sightOf(w, s), e.at, [0, 0, 0]) > 0.2; run = hid ? run + 1 : 0; most = Math.max(most, run); if (hid) all++ })
  expect(most / 60).toBeLessThan(0.3)
  expect(all / 900).toBeLessThan(0.05)
})

it('never turns so fast that somebody gets seasick', () => {
  const w = field(undefined, (site) => site.draw((o) => { for (let x = -40; x < 60; x += 14) box(o, { ...WORLD, o: [x, 3, 3.4] }, [1, 3, 0.4], [1, 1, 1]) }, { solid: true }))
  let was: Eye | null = null
  ride(w, -60, 900, (t) => ({ drive: 1, lean: t % 150 < 26 ? 1 : t % 150 > 74 && t % 150 < 100 ? -1 : 0 }), (e, s) => {
    if (was && !s.fall) expect((apart(sub(e.aim, e.at), sub(was.aim, was.at)) * 60 * 180) / Math.PI, `tick ${s.tick}`).toBeLessThan(120)
    was = s.fall ? null : e
  })
})

it('waits for him who falls, from as far off as two wheels and a half', () => {
  const w = field()
  for (const side of [1, -1]) {
    let [fell, near, out] = [-1, Infinity, 0], was: Eye | null = null, turns = 0
    ride(w, -60, 460, (t) => ({ drive: 1, lean: t > 120 && fell < 0 ? side : 0 }), (e, s, t) => {
      if (!s.fall) return
      if (fell < 0) fell = t
      if (t - fell > 72) return
      const d = sub(e.aim, e.at), h = sub(s.fall.him.at, e.at)
      near = Math.min(near, Math.hypot(...h))
      if (apart(d, h) > e.wide / 2) out++
      if (was) turns = Math.max(turns, apart(d, sub(was.aim, was.at)) * 60)
      was = e
    })
    expect(fell, 'he falls').toBeGreaterThan(0)
    expect(near).toBeGreaterThan(4.5)
    expect(out, 'ticks he is out of the picture').toBe(0)
    expect((turns * 180) / Math.PI).toBeLessThan(75)
  }
})

// Whoever gets nowhere is lifted out and falls a few metres farther on: it had turned after him over there, and one saw his feet at the edge of the picture, if anything (a stranger, 2027-01-01).
it('is there at once when he falls where somebody has just set him down', () => {
  const w = field(), s = create(w, { seed: 1, ride: 'wheel', at: { at: [0, 0, 0], yaw: 0 } })
  for (let t = 0; t < 90; t++) { step(w, s, { drive: 1 }); eyeOf(w, s) }
  const [x, , z] = s.ride.at
  s.ride.at = [x - 4.3, 7.8, z + 5.8]
  beginFall(w, s, 'squash')
  for (let t = 0; t < 40; t++) {
    const e = eyeOf(w, s), d = sub(e.aim, e.at), h = sub(s.fall!.him.at, e.at)
    expect(apart(d, h), `${t} ticks after that`).toBeLessThan(e.wide * 0.6)
    step(w, s, {})
  }
})

it('lets his face stand in the air for a third of a second, and his wheel go on', () => {
  const w = field(), at: V3[] = [], it: V3[] = []
  ride(w, -60, 560, (t) => ({ drive: 1, lean: t > 120 && !at.length ? 1 : 0 }), (_e, s) => { if (s.fall) { at.push(s.fall.him.at); it.push(s.fall.show?.at ?? s.fall.thing.at) } })
  const goes = (l: V3[], i: number): number => Math.hypot(...sub(l[i + 1]!, l[i]!)) * 60, waits = Array.from({ length: 17 }, (_, i) => goes(at, FACE.from + i))
  expect(Math.max(...waits)).toBeLessThan(1.2)
  expect(goes(at, FACE.from - 4)).toBeGreaterThan(3)
  expect(goes(at, FACE.from + FACE.stays + 3)).toBeGreaterThan(3)
  expect(goes(it, 24)).toBeGreaterThan(1)
})

// Under the hut of the alp the land has a hole, and the height there is no number. Whoever had fallen off its roof lay in a black picture for two seconds, and the card drew seventeen million triangles (2027-01-01).
it('still sees him when he falls where there is a floor and no land under it', () => {
  const w = field((x, z) => (x > -55 && x < 60 && Math.abs(z) < 40 ? NaN : 0), (site) => site.draw((o) => box(o, { ...WORLD, o: [2.5, -0.5, 0] }, [58, 0.5, 41], [1, 1, 1]), { solid: true }))
  let falls = 0
  ride(w, -60, 640, (t) => ({ drive: 1, lean: t > 120 ? 1 : 0 }), (e, s) => {
    if (s.fall) falls++
    expect([...e.at, ...e.aim, e.wide].every(Number.isFinite), `tick ${s.tick}`).toBe(true)
  })
  expect(falls).toBeGreaterThan(30)
})

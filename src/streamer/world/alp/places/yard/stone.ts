import { add, clamp, dice, mix3, mul, Sink, stamp, type RGB, type V3 } from '../../../../deadwatch/ending/mesh'
import { hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { skin, slab } from './form'
import { paving, type Point } from './lay'

// The ground floor of the hut: field stones, whitewashed once, with an arch in it that somebody taller than a cow has to stoop for. The wall is hut's from y = 46 on.

export const FLOOR = 22.4
/** The way out: from where to where, how high at its sides and in its middle, and how deep the wall is. */
export const DOOR = { from: 9, to: 19, side: 36.6, top: 39.6, in: 41, out: 48.3 } as const
export const ROOM = { x0: -18, x1: 38, z0: -40, z1: 41, spring: 30.4, crown: 41.4 } as const
const LIME: RGB = [0.66, 0.63, 0.56], BARE: RGB = [0.42, 0.4, 0.37], DAMP: RGB = [0.27, 0.29, 0.2], GREY: RGB = [0.52, 0.485, 0.42]

const midX = (DOOR.from + DOOR.to) / 2, halfX = (DOOR.to - DOOR.from) / 2
/** How high the opening is there. */
export const arch = (x: number): number => DOOR.side + (DOOR.top - DOOR.side) * Math.sqrt(Math.max(0, 1 - ((x - midX) / halfX) ** 2))
/** What is left of the lime: it goes first at the foot, where the rain splashes, and in patches. */
const washed = (x: number, y: number, z: number, damp: number): RGB => {
  const patch = hills(x * 0.21 + 3, y * 0.24 + z * 0.17, 61) * 0.55 + hills(x * 0.7, y * 0.8 + z * 0.6, 62) * 0.3, foot = rise(9, 0, y - 22)
  const bare = clamp(rise(0.28, 0.62, patch + foot * 0.55))
  const c = mix3(LIME, mix3(BARE, GREY, dice(Math.floor(x * 0.4) + Math.floor(y * 0.6) * 7)), bare)
  return mul(mix3(c, DAMP, clamp(damp * rise(3.4, 0, y - 22) * (0.8 + 0.6 * patch))), 1 + 0.07 * hills(x * 1.3, y * 1.3 + z, 63))
}
/** How far a stone of the wall stands out. */
const bulge = (x: number, y: number): number => 0.26 * hills(x * 0.32, y * 0.46, 71) + 0.13 * hills(x * 0.9, y * 1.1, 72)

/** A stone that was cut for its place: from the inside of the arch outwards. */
function cut(s: Sink, p: readonly [V3, V3, V3, V3], deep: number, n: number): void {
  const c = mix3(GREY, LIME, 0.25 + 0.3 * dice(n)), mid = mul(add(add(p[0], p[1]), add(p[2], p[3])), 0.25), k = 0.965
  const at = (u: number, v: number): V3 => {
    const q = mix3(mix3(p[0], p[1], u), mix3(p[3], p[2], u), v), w = add(mid, [q[0] - mid[0], q[1] - mid[1], 0], k)
    // Its face is pillowed, its edges are worn.
    const e = Math.min(u, 1 - u, v, 1 - v)
    return [w[0], w[1], q[2] + deep * (0.45 + 0.55 * rise(0, 0.16, e)) + 0.08 * hills(q[0] * 1.6 + n, q[1] * 1.6, n)]
  }
  skin(s, 7, 7, (u, v) => (u === 0 || v === 0 || u === 1 || v === 1 ? add(at(u, v), [0, 0, -deep * 1.4]) : at((u * 7 - 1) / 5, (v * 7 - 1) / 5)), { c: (_u, _v, q) => mul(c, 1 + 0.1 * hills(q[0] * 0.9, q[1] * 0.9, n)), stuff: ALP.rock })
}

export function* walls(site: Site): Generator<void, void, void> {
  // The wall to the south: lime and rubble in three pieces round its door, and in it the stones, each another, as they came out of the brook. Where the lime has held they are only bumps under it.
  const face = (x: number, y: number): V3 => [x, y, DOOR.out + 0.5 * bulge(x, y) + 0.02]
  const wall = (x0: number, x1: number, low: (x: number) => number, nu: number, nv: number) => (s: Sink): void =>
    skin(s, nu, nv, (u, v) => { const x = x0 + (x1 - x0) * u, y = low(x) + (46.4 - low(x)) * v; return face(x, y) }, { c: (_u, _v, p) => mul(washed(p[0], p[1], 48, 1), 0.98), stuff: ALP.wall })
  site.draw(wall(-42.4, DOOR.from - 0.9, () => 20.5, 44, 22), { floor: 'stone', seen: 600 })
  site.draw(wall(DOOR.to + 0.9, 42.4, () => 20.5, 20, 22), { floor: 'stone', seen: 600 })
  site.draw(wall(DOOR.from - 0.9, DOOR.to + 0.9, (x) => arch(clamp(x, DOOR.from, DOOR.to)) + 0.9, 14, 8), { floor: 'stone', seen: 600 })
  yield
  // They lie on their flat sides: so all of it is made in a wall half as long again, and drawn out.
  const FLAT = 1.5, rubble = paving([-42 / FLAT, -46, 42 / FLAT, -21.6], 2.35, 0.2, 31, (u, z) => { const x = u * FLAT; return x > DOOR.from - 3.6 && x < DOOR.to + 3.6 && -z < arch(clamp(x, DOOR.from, DOOR.to)) + 3.2 ? 0 : 1 }).map(({ at, round }) => ({ at: [at[0] * FLAT, at[1]] as Point, round: round.map(([x, z]): Point => [x * FLAT, z]) }))
  for (let i = 0; i < rubble.length; i += 24) {
    site.draw((s) => {
      const flat = new Sink()
      rubble.slice(i, i + 24).forEach(({ at: [x, z], round }, k) => {
        const n = i + k, c = washed(x, -z, 48, 1), bare = clamp((LIME[0] - c[0]) / (LIME[0] - BARE[0])), own: RGB = dice(n) < 0.3 ? [0.5, 0.45, 0.36] : dice(n) < 0.6 ? [0.44, 0.44, 0.43] : [0.54, 0.5, 0.42]
        slab(flat, round, [x, 0.02 + 0.45 * bulge(x, -z), z], 0.06 + 0.22 * bare + 0.08 * dice(n + 4), [0.05 * (dice(n + 1) - 0.5), 0.05 * (dice(n + 2) - 0.5)], mix3(c, mul(own, 0.9), 0.75 * bare), ALP.wall, n)
      })
      stamp(s, flat, { o: [0, 0, DOOR.out - 0.02], x: [1, 0, 0], y: [0, 0, 1], z: [0, -1, 0] })
    }, { floor: 'stone', seen: 420 })
    yield
  }
  yield
  // Plain to bump into.
  site.draw((s) => {
    const g: RGB = [0.5, 0.5, 0.5], q = (x0: number, x1: number, y0: number, y1: number, z: number, n: V3): void => s.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], n, g, 0)
    for (const [z, n] of [[DOOR.out, 1], [DOOR.in, -1]] as const) {
      q(-42.4, DOOR.from, 18, 46.4, z, [0, 0, n])
      q(DOOR.to, 42.4, 18, 46.4, z, [0, 0, n])
      q(DOOR.from, DOOR.to, DOOR.top - 0.4, 46.4, z, [0, 0, n])
    }
    for (const [x, n] of [[DOOR.from, 1], [DOOR.to, -1]] as const) s.quad([x, 18, DOOR.in], [x, 18, DOOR.out], [x, 41, DOOR.out], [x, 41, DOOR.in], [n, 0, 0], g, 0)
  }, { solid: 'only', floor: 'stone' })
  // Round the door it is cut stone: at its sides long ones and short ones in turn, over it an arch of eleven.
  site.draw((s) => {
    let y = 21.6, i = 0
    for (; y < DOOR.side - 0.3; i++) {
      const h = Math.min(2.3 + 0.9 * dice(i + 40), DOOR.side - y)
      for (const [x, k] of [[DOOR.from, -1], [DOOR.to, 1]] as const) {
        const long = (i + (k > 0 ? 1 : 0)) % 2 ? 3.1 : 1.9, z = DOOR.out + 0.1, a: V3 = [x, y, z], b: V3 = [x + k * (long + 0.4 * dice(i * 3 + k)), y, z], up: V3 = [0, h, 0]
        cut(s, k > 0 ? [a, b, add(b, up), add(a, up)] : [b, a, add(a, up), add(b, up)], 0.42, i * 2 + (k > 0 ? 1 : 0) + 90)
      }
      y += h
    }
    const N = 11, p = (j: number, r: number): V3 => { const a = Math.PI * (1 - j / N); return [midX + Math.cos(a) * (halfX + r), DOOR.side + Math.sin(a) * (DOOR.top - DOOR.side + r), DOOR.out + 0.1] }
    for (let j = 0; j < N; j++) cut(s, [p(j, 0), p(j + 1, 0), p(j + 1, j === 5 ? 3 : 2.3), p(j, j === 5 ? 3 : 2.3)].reverse() as unknown as [V3, V3, V3, V3], j === 5 ? 0.62 : 0.42, j + 130)
  }, { floor: 'stone', seen: 400 })
  yield
  // The way through it: its sides and what is over one's head, white, rubbed grey at the height of a hip and a milk can.
  site.draw((s) => {
    const deep = (u: number): number => DOOR.out + 0.3 + (DOOR.in - DOOR.out - 0.6) * u, pale = (_u: number, _v: number, p: V3): RGB => mul(washed(p[0] + 40, p[1], p[2], 0.6), 1 - 0.22 * Math.exp(-(((p[1] - 27) / 2.6) ** 2)))
    skin(s, 5, 9, (u, v) => { const y = 21.5 + (DOOR.side - 21.5) * v; return [DOOR.from + 0.12 * hills(u * 3, y * 0.6, 81) - 0.05, y, deep(u)] }, { c: pale, stuff: ALP.wall })
    skin(s, 5, 9, (u, v) => { const y = 21.5 + (DOOR.side - 21.5) * v; return [DOOR.to - 0.12 * hills(u * 3, y * 0.6, 82) + 0.05, y, deep(u)] }, { c: pale, stuff: ALP.wall, flip: true })
    skin(s, 5, 12, (u, v) => { const a = Math.PI * v; return [midX - Math.cos(a) * halfX, DOOR.side + Math.sin(a) * (DOOR.top - DOOR.side), deep(u)] }, { c: pale, stuff: ALP.wall })
  }, { floor: 'stone', seen: 300 })
  // Its sill, hollow from two hundred years of boots.
  site.draw((s) => {
    const y = (x: number, z: number): number => FLOOR + 0.02 - 0.16 * Math.exp(-(((x - 13.4) / 2.6) ** 2)) - 0.25 * rise(49.2, 50.6, z)
    skin(s, 14, 8, (u, v) => { const x = DOOR.from - 0.7 + (halfX * 2 + 1.4) * u, z = DOOR.in + 0.2 + (50.7 - DOOR.in) * v; return [x, y(x, z) + 0.03 * hills(x * 0.8, z * 0.8, 83), z] }, { c: (_u, _v, p) => mul(GREY, 1 + 0.12 * hills(p[0] * 0.6, p[2] * 0.6, 84)), stuff: ALP.flag, flip: true })
  }, { solid: true, floor: 'stone', seen: 300 })
}

/** The cellar's own stone: what is under one's wheel, the vault and its four arches. */
export function* cellar(site: Site): Generator<void, void, void> {
  const { x0, x1, z0, z1, spring, crown } = ROOM, mid = (x0 + x1) / 2, half = (x1 - x0) / 2
  const inner = (_u: number, _v: number, p: V3): RGB => mul(mix3(washed(p[0] + 90, p[1] * 0.8, p[2], 0.75), [0.36, 0.35, 0.32], 0.6 * rise(31, 41, p[1])), 0.72)
  const stones = paving([x0 - 1, z0 - 1, x1 + 1, z1 + 1.2], 6.4, 0.16, 11)
  for (let i = 0; i < stones.length; i += 24) {
    site.draw((s) => stones.slice(i, i + 24).forEach(({ at, round }, k) => slab(s, round, [at[0], FLOOR - 0.12, at[1]], 0.1, [0.004 * (dice(i + k) - 0.5), 0.004 * (dice(i + k + 9) - 0.5)], mul(GREY, 0.86 + 0.26 * dice(i + k + 3)), ALP.flag, i + k)), { floor: 'stone', seen: 120, flat: true })
    yield
  }
  site.draw((s) => s.quad([x0 - 1.4, FLOOR - 0.02, z0 - 1.4], [x0 - 1.4, FLOOR - 0.02, z1 + 1.4], [x1 + 1.4, FLOOR - 0.02, z1 + 1.4], [x1 + 1.4, FLOOR - 0.02, z0 - 1.4], [0, 1, 0], GREY, 0), { solid: 'only', floor: 'stone' })
  site.draw((s) => s.quad([x0 - 1.4, FLOOR - 0.2, z0 - 1.4], [x0 - 1.4, FLOOR - 0.2, z1 + 1.4], [x1 + 1.4, FLOOR - 0.2, z1 + 1.4], [x1 + 1.4, FLOOR - 0.2, z0 - 1.4], [0, 1, 0], [0.14, 0.12, 0.1], ALP.soil), { seen: 120, flat: true })
  const vault = (z: number, r: number) => (u: number): V3 => {
    // Up one wall, over, and down the other.
    const wall = 0.17
    if (u < wall) return [x0 + r, FLOOR - 0.6 + (spring - FLOOR + 0.6) * (u / wall), z]
    if (u > 1 - wall) return [x1 - r, FLOOR - 0.6 + (spring - FLOOR + 0.6) * ((1 - u) / wall), z]
    const a = Math.PI * (1 - (u - wall) / (1 - 2 * wall))
    return [mid + Math.cos(a) * (half - r), spring + Math.sin(a) * (crown - spring - r), z]
  }
  const rough = (p: V3): V3 => { const k = 0.34 * hills(p[2] * 0.24, (p[0] + p[1]) * 0.3, 85) + 0.12 * hills(p[2] * 0.8, (p[0] - p[1]) * 0.8, 86); return [p[0] - Math.sign(p[0] - mid) * k * 0.6, p[1] - (p[1] > spring ? k : 0), p[2]] }
  for (let i = 0; i < 4; i++) {
    const [a, b] = [z0 + ((z1 - z0) * i) / 4, z0 + ((z1 - z0) * (i + 1)) / 4]
    site.draw((s) => skin(s, 34, 7, (u, v) => rough(vault(a + (b - a) * v, 0)(u)), { c: inner, stuff: ALP.wall, flip: true }), { floor: 'stone', seen: 130 })
    yield
  }
  // Its arches: they carry the house.
  for (const z of [-31, -13.5, 4, 21.5]) site.draw((s) => {
    for (const [dz, k] of [[-1, 1], [1, -1]] as const) skin(s, 34, 1, (u, v) => { const p = vault(z + dz, v * 1.1)(u); return p }, { c: (_u, _v, p) => mul(inner(0, 0, p), 0.9), stuff: ALP.wall, flip: k < 0 })
    skin(s, 34, 2, (u, v) => vault(z - 1 + v * 2, 1.1)(u), { c: (_u, _v, p) => mul(inner(0, 0, p), 1.05), stuff: ALP.wall, flip: true })
  }, { floor: 'stone', seen: 130 })
  // Its two ends: the wall with the door from inside, and the one at the back.
  site.draw((s) => {
    const top = (x: number): number => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)) + 0.6
    const end = (a: number, b: number, low: (x: number) => number, z: number, flip: boolean, nu: number): void =>
      skin(s, nu, 9, (u, v) => { const x = a + (b - a) * u, y = low(x) + Math.max(0.05, top(x) - low(x)) * v; return [x, y, z + (flip ? -1 : 1) * 0.6 * bulge(x + 60, y)] }, { c: inner, stuff: ALP.wall, flip })
    end(x0 - 0.5, DOOR.from, () => FLOOR - 0.6, z1, true, 14)
    end(DOOR.to, x1 + 0.5, () => FLOOR - 0.6, z1, true, 10)
    end(DOOR.from, DOOR.to, arch, z1, true, 12)
    end(x0 - 0.5, x1 + 0.5, () => FLOOR - 0.6, z0, false, 24)
  }, { floor: 'stone', seen: 130 })
  site.draw((s) => {
    const g: RGB = [0.5, 0.5, 0.5]
    s.quad([x0 - 1, 20, z0], [x1 + 1, 20, z0], [x1 + 1, 43, z0], [x0 - 1, 43, z0], [0, 0, 1], g, 0)
    for (const [x, n] of [[x0, 1], [x1, -1]] as const) s.quad([x, 20, z0], [x, 20, z1], [x, 33, z1], [x, 33, z0], [n, 0, 0], g, 0)
    // What is over one's head, for the eye.
    skin(s, 10, 1, (u, v) => vault(z0 + (z1 - z0) * v, 0)(0.17 + 0.66 * u), { c: g, stuff: 0, flip: true })
  }, { solid: 'only', floor: 'stone' })
}

/** The stones of the yard: whole before the door, fewer the farther from it, and where they end the grass has them. */
export const YARD: { at: Point; round: Point[] }[] = paving([-52, 49.4, 56, 92], 6.2, 0.62, 5, (x, z) => {
  const out = Math.max(0, z - 76 + 6 * hills(x / 13, 2, 9)) / 14 + Math.max(0, Math.abs(x - 4) - 40 + 5 * hills(z / 9, 4, 9)) / 14
  return x > 8 && x < 20 && z < 52.6 ? 0 : 1.05 - out
})
export function* yard(site: Site): Generator<void, void, void> {
  // Moss at the bottom of every joint; so low over the ground that grass goes on growing through it (draw/cover.ts).
  site.draw((s) => skin(s, 54, 22, (u, v) => { const x = -53 + 110 * u, z = 49.5 + 43 * v; return [x, site.land(x, z) + 0.03, z] }, { c: (_u, _v, p) => mix3([0.24, 0.33, 0.1], [0.3, 0.27, 0.16], rise(-0.1, 0.5, hills(p[0] * 0.3, p[2] * 0.3, 45))), stuff: ALP.moss, flip: true }), { seen: 120, flat: true })
  yield
  const y = (x: number, z: number): number => Math.max(site.land(x, z), 21.4)
  for (let i = 0; i < YARD.length; i += 20) {
    const some = YARD.slice(i, i + 20)
    const lie = (k: number): { up: number; tilt: Point } => ({ up: 0.12 + 0.1 * dice(i + k + 5), tilt: [0.02 * (dice(i + k) - 0.5), 0.02 * (dice(i + k + 9) - 0.5)] })
    site.draw((s) => some.forEach(({ at: [x, z], round }, k) => {
      const { up, tilt } = lie(k), old = dice(i + k + 3), tone: RGB = old < 0.2 ? [0.66, 0.57, 0.43] : old < 0.4 ? [0.55, 0.52, 0.46] : [0.63, 0.57, 0.46]
      slab(s, round, [x, y(x, z), z], up, tilt, mul(tone, 0.9 + 0.22 * dice(i + k + 13)), ALP.flag, i + k)
    }), { floor: 'stone', seen: 260 })
    site.draw((s) => some.forEach(({ at: [x, z], round }, k) => {
      const { up, tilt } = lie(k), h = y(x, z) + up - 0.05, p = (q: Point): V3 => [x + q[0], h + q[0] * tilt[0] + q[1] * tilt[1], z + q[1]]
      s.room(round.length * 3)
      round.forEach((q, m) => { for (const c of [[x, h, z] as V3, p(round[(m + 1) % round.length]!), p(q)]) s.corner(...c, 0, 1, 0, [0.5, 0.5, 0.5], 0) })
    }), { solid: 'only', floor: 'stone' })
    yield
  }
}

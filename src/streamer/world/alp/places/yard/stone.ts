import { add, clamp, dice, mix3, mul, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { hash, hills, rise } from '../../../land/noise'
import type { Site } from '../../../types'
import { ALP } from '../../stuff'
import { skin, slab } from './form'
import { paving, type Point } from './lay'

// The ground floor of the hut: field stones, whitewashed once, with an arch in it that somebody taller than a cow has to stoop for. The wall is hut's from y = 46 on.

export const FLOOR = 22.4
/** The way out: from where to where, how high at its sides and in its middle, and how deep the wall is. */
export const DOOR = { from: 9, to: 19, side: 36.6, top: 39.6, in: 41, out: 48.3 } as const
export const ROOM = { x0: -18, x1: 38, z0: -40, z1: 41, spring: 30.4, crown: 41.4 } as const
const LIMEWASH = ALP.lime
const LIME: RGB = [0.7, 0.68, 0.63], BARE: RGB = [0.42, 0.4, 0.37], DAMP: RGB = [0.27, 0.29, 0.2], GREY: RGB = [0.52, 0.485, 0.42]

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
/** Field stones under many coats of lime: how far one stands out, in metres, at so many metres along the wall and up it, and how light it is there. Between two of them the lime lies deeper, and is darker. */
const COURSE = 2.4
function limed(along: number, up: number, n: number): { out: number; light: number } {
  const t = up / COURSE + 0.3 * hills(along / 9, n, 3), row = Math.floor(t), long = 2.9 + 1.9 * hash(row, n, 5), s = along / long + hash(row, n, 7) + 0.12 * hills(up / 2, along / 5, n), i = Math.floor(s), u = s - i, v = t - row
  const k = rise(0, 0.62, Math.min(Math.min(u, 1 - u) * long, Math.min(v, 1 - v) * COURSE)), own = hash(i, row, n)
  return { out: 0.3 * k + 0.2 * (own - 0.5) * k + 0.05 * hills(along * 1.3, up * 1.3, n), light: 0.66 + 0.34 * k + 0.09 * (own - 0.5) }
}
/** Of a wall or a vault laid by hand: where a point of it lies, so many metres up it and along it, which way it looks there, and how many metres go up it in all. */
interface Laid { at(up: number, along: number): V3; out(up: number, along: number): V3; high: number; from: number | ((row: number) => number); to: number | ((row: number) => number); seed: number; /** Two walls that meet at a corner have courses of the same height: they say the same number here. */ rows?: number; /** A stone is left out. */ free?(up: number, along: number): boolean; /** So fine is one up there, in pieces across it: 6 where one stands before it. */ fine(up: number): number }
/** From where to where each course goes up. */
function rowsOf(high: number, seed: number): { low: number; tall: number }[] {
  const all: { low: number; tall: number }[] = []
  for (let low = 0; low < high - 0.1;) { const t = 1.55 + 1.15 * hash(all.length, seed, 1), tall = high - low - t < 1 ? high - low : t; all.push({ low, tall }); low += tall }
  return all
}
/**
 * The stones of the cellar, one by one, as in the chimney: each rests on the one below, has a face that somebody has struck flat, a few pieces off its edges, and round it a joint as deep as a finger is wide. What is left of the lime lies on them in patches.
 * (Under its many coats of lime the wall had been a row of soft pillows, without one edge and one joint: two art directors, 2027-01-02.)
 */
function courses(site: Site, { at, out, high, from: begins, to: ends, seed, rows = seed, free, fine }: Laid): void {
  for (const [row, { low, tall }] of rowsOf(high, rows).entries()) {
    const from = typeof begins === 'number' ? begins : begins(row), to = typeof ends === 'number' ? ends : ends(row), line = (z: number, n: number): number => (n && n < 99 ? 0.13 * hills(z * 0.35, n * 2.3 + seed, 5) : 0), last = low + tall > high - 0.1, n = fine(low + tall / 2)
    const all: { a: number; b: number; i: number; /** From where to where it goes up, in its course. */ v0: number; v1: number }[] = []
    for (let a = from - 1.4 * hash(row, seed, 2), i = 0, put = 0; a < to - 0.05; put++) {
      const b = a + tall * (0.8 + 1.5 * hash(put, row, seed) ** 1.4), [x0, x1] = [Math.max(a, from), to - b < 0.9 ? to : b], at = 0.36 + 0.28 * hash(put, row, seed + 7)
      // Where nothing as high as the course lay at hand he took two flat ones: a wall of bricks has none.
      if (x1 - x0 > 1.5 && tall > 1.75 && hash(put, row, seed + 6) > 0.72) all.push({ a: x0, b: x1, i: i++, v0: 0, v1: at }, { a: x0, b: x1, i: i++, v0: at, v1: 1 })
      else all.push({ a: x0, b: x1, i: i++, v0: 0, v1: 1 })
      a = x1
    }
    const floor = low, lower = row, upper = last ? 99 : row + 1
    for (let g = 0; g < all.length; g += 10) site.draw((s) => {
      for (const { a, b, i, v0: below, v1: above } of all.slice(g, g + 10)) {
        if (b - a < 0.3 || free?.(floor + tall / 2, (a + b) / 2)) continue
        const d = (k: number): number => hash(i * 7 + k, row, seed + 31), lime = 0.025 + 0.055 * d(1), far = 0.12 + 0.19 * d(2), tilt = [0.2 * (d(3) - 0.5), 0.15 * (d(4) - 0.5)] as const, p = 4.4 + 9 * d(5) ** 1.5, lean = 0.5 * (d(6) - 0.5)
        // What has broken off it: two planes that go over a corner and an edge.
        const off = [7, 11].map((k) => { const w = d(k) * 6.2832; return { x: Math.cos(w), y: Math.sin(w), from: 0.5 + 0.45 * d(k + 1), fall: 0.16 + 0.34 * d(k + 2) } })
        const c = mix3(mix3([0.6, 0.545, 0.46], [0.54, 0.505, 0.43], d(20)), [0.58, 0.47, 0.34], d(21) > 0.82 ? 0.6 : 0), own = 0.84 + 0.3 * d(22)
        // Its rows lie close at the rim, for there it turns; the outermost goes back into the wall.
        const ring = (u: number, m: number): number => { const k = Math.round(u * m), q = [0, 0.01, 0.1]; return k < 3 ? q[k]! : m - k < 3 ? 1 - q[m - k]! : 0.1 + (0.8 * (k - 2)) / (m - 4) }
        const m = n > 5 ? 7 : 5, w = n > 5 ? 6 : 5
        const put = (u0: number, v0: number): V3 => {
          const u = ring(u0, m), v = ring(v0, w), deep = u0 < 1e-6 || v0 < 1e-6 || u0 > 1 - 1e-6 || v0 > 1 - 1e-6, x = u * 2 - 1, y = v * 2 - 1, most = Math.max(Math.abs(x), Math.abs(y), 1e-4), k = most * (Math.abs(x) ** p + Math.abs(y) ** p) ** (-1 / p), [x1, y1] = [x * k, y * k]
          const z = (a + b) / 2 + x1 * ((b - a) / 2 - 0.05) + lean * y1 * 0.5 * (Math.abs(x1) < 0.999 ? 1 : 0.6), [g0, g1] = [floor + line(z, lower), floor + tall + line(z, upper)], h0 = g0 + (g1 - g0) * below + lime, h1 = g0 + (g1 - g0) * above - lime * (0.6 + 1.1 * d(8)), up = h0 + (h1 - h0) * (y1 * 0.5 + 0.5)
          let h = far + tilt[0] * x1 + tilt[1] * y1 + 0.05 * hills(x1 * 1.6 + i * 3, y1 * 1.6 + row * 5, seed)
          for (const o of off) h -= o.fall * Math.max(0, x1 * o.x + y1 * o.y - o.from)
          h = deep ? -0.2 : Math.max(0.02, h - 0.09 * rise(0.9, 1, Math.max(Math.abs(x1), Math.abs(y1))))
          return add(at(up, z), out(up, z), h)
        }
        skin(s, m, w, put, { c: (_u, _v, q) => mul(mix3(c, LIME, clamp(1.2 * limeAt(q))), own * (q[1] > 34 ? 1 - 0.3 * rise(34, 41, q[1]) : 1)), stuff: LIMEWASH, flip: true })
      }
    }, { floor: 'stone', seen: 95 })
  }
}
/** Where the wall goes round a corner into the door stand large stones that one sees from both sides, one lying this way and the next that way. So far does that of a course reach along the wall, and so far into the door. */
const CORNERS = 31, turnsAt = (row: number): readonly [wall: number, door: number] => { const k = 0.85 + 0.3 * hash(row, CORNERS, 2); return row % 2 ? [2.75 * k, 1.6 * k] : [1.5 * k, 2.9 * k] }
const FOOT = FLOOR - 0.6, JAMB = DOOR.side - FOOT
/** (With two walls that only ended at one another the corner was a line drawn with a ruler, and the stones a paper on it: an art director, 2027-01-02.) */
function corners(s: Sink): void {
  for (const [jamb, k] of [[DOOR.from, -1], [DOOR.to, 1]] as const) for (const [row, { low, tall }] of rowsOf(ROOM.crown - FOOT, CORNERS).entries()) {
    if (low + tall > JAMB + 0.1) continue
    const d = (i: number): number => hash(row * 7 + i, k + 5, 83), [wall, door] = turnsAt(row), out = 0.16 + 0.1 * d(1), half: V3 = [(wall + out) / 2, tall / 2 - 0.035, (door + out) / 2], mid: V3 = [jamb + (k * (wall - out)) / 2, FOOT + low + tall / 2, DOOR.in + (door - out) / 2]
    const c = mix3([0.6, 0.545, 0.46], [0.54, 0.505, 0.43], d(2)), own = 0.86 + 0.28 * d(3), p = 7 + 6 * d(4)
    const ROWS = [[-1, 0.7], [-1, 0.955], [-0.9, 1], [-0.3, 1.004], [0.35, 1.002], [0.9, 1], [1, 0.95], [1, 0.7]] as const
    skin(s, 24, ROWS.length - 1, (u, v) => {
      const a = (u === 1 ? 0 : u) * 2 * Math.PI, [y, w] = ROWS[Math.round(v * (ROWS.length - 1))]!, x = Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** (2 / p) * w, z = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** (2 / p) * w, rough = 0.05 * hills(x * 1.7 + row * 3, y * 1.5 + z * 1.9, 84 + k)
      return [mid[0] + x * (half[0] + rough), mid[1] + y * half[1], mid[2] + z * (half[2] + rough)]
    }, { c: (_u, _v, q) => mul(mix3(c, LIME, clamp(1.2 * limeAt(q))), own), stuff: LIMEWASH, flip: true })
  }
}
/** How much of its lime a point of the cellar has kept, 0 to 1: in patches, more of it in the vault than at the foot. */
const limeAt = ([x, y, z]: V3): number => rise(0.5, 0.72, 0.5 + 0.36 * hills(x * 0.16 + z * 0.19, y * 0.24, 64) + 0.17 * hills(x * 0.6 + z * 0.7, y * 0.9, 65) + 0.1 * rise(24, 33, y) - 0.05)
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

/** One of those that stand at the side of the door, outside: a block that goes back into the wall, its edges worn round, a corner knocked off here and there. `x0`, `x1`: from where to where, `y`: its foot, `h`: how high. (Each had been a sheet in front of the wall: flat, cut off by a ruler, and drawn out to
 * streaks where it goes into the joint: an art director, 2027-01-02.) */
function jamb(s: Sink, x0: number, x1: number, y: number, h: number, n: number): void {
  const d = (i: number): number => hash(n * 5 + i, 3, 87), c = mix3(GREY, LIME, 0.25 + 0.3 * d(0)), p = 5 + 5 * d(1), half: V3 = [Math.abs(x1 - x0) / 2 - 0.05, h / 2 - 0.04, 0.72], mid: V3 = [(x0 + x1) / 2, y + h / 2, DOOR.out + 0.12 - 0.72 + 0.24 + 0.14 * d(2)]
  const ROWS = [[-1, 0.72], [-1, 0.95], [-0.93, 0.995], [-0.5, 1], [0, 1.006], [0.5, 1], [0.93, 0.995], [1, 0.95], [1, 0.72]] as const, off = [0, 1].map((i) => { const a = 6.2832 * d(4 + i * 3); return { x: Math.cos(a), y: Math.sin(a), from: 0.95 + 0.3 * d(5 + i * 3) } })
  skin(s, 22, ROWS.length - 1, (u, v) => {
    const a = (u === 1 ? 0 : u) * 2 * Math.PI, [q, w] = ROWS[Math.round(v * (ROWS.length - 1))]!, r = (k: number): number => Math.sign(k) * Math.abs(k) ** (2 / p) * w, [x, z] = [r(Math.cos(a)), r(Math.sin(a))]
    // What has broken off: a plane over a corner of its face.
    const lost = z > 0 ? off.reduce((m, o) => m + 0.45 * Math.max(0, x * o.x + q * o.y - o.from), 0) : 0, rough = 0.045 * hills(x * half[0] * 1.3 + n * 3, q * half[1] * 1.3 + z, 88) + 0.02 * hills(x * 5 + n, q * 5 + z * 3, 89)
    return [mid[0] + x * (half[0] + rough) * (1 - 0.25 * lost), mid[1] + q * half[1], mid[2] + z * (half[2] + rough) - lost]
  }, { c: (_u, _v, q) => mul(c, 1 + 0.1 * hills(q[0] * 0.9, q[1] * 0.9, n)), stuff: ALP.rock, flip: true })
}

export function* walls(site: Site): Generator<void, void, void> {
  // The wall to the south, in three pieces round its door. Its stones are the painter's (ALP.wall): courses of them, each another; here is only how the whole of it bulges, and where the lime has held.
  const face = (x: number, y: number): V3 => [x, y, DOOR.out + 0.8 * bulge(x, y) + 0.05]
  const wall = (x0: number, x1: number, low: (x: number) => number, nu: number, nv: number) => (s: Sink): void =>
    skin(s, nu, nv, (u, v) => { const x = x0 + (x1 - x0) * u, y = low(x) + (46.4 - low(x)) * v; return face(x, y) }, { c: (_u, _v, p) => mul(washed(p[0], p[1], 48, 1), 0.98), stuff: ALP.wall })
  site.draw(wall(-42.4, DOOR.from - 0.9, () => 20.5, 44, 22), { floor: 'stone', seen: 600 })
  site.draw(wall(DOOR.to + 0.9, 42.4, () => 20.5, 20, 22), { floor: 'stone', seen: 600 })
  site.draw(wall(DOOR.from - 0.9, DOOR.to + 0.9, (x) => arch(clamp(x, DOOR.from, DOOR.to)) + 0.9, 14, 8), { floor: 'stone', seen: 600 })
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
        const long = (i + (k > 0 ? 1 : 0)) % 2 ? 3.1 : 1.9
        jamb(s, x, x + k * (long + 0.4 * dice(i * 3 + k)), y, h, i * 2 + (k > 0 ? 1 : 0) + 90)
      }
      y += h
    }
    const N = 11, p = (j: number, r: number): V3 => { const a = Math.PI * (1 - j / N); return [midX + Math.cos(a) * (halfX + r), DOOR.side + Math.sin(a) * (DOOR.top - DOOR.side + r), DOOR.out + 0.1] }
    for (let j = 0; j < N; j++) cut(s, [p(j, 0), p(j + 1, 0), p(j + 1, j === 5 ? 3 : 2.3), p(j, j === 5 ? 3 : 2.3)].reverse() as unknown as [V3, V3, V3, V3], j === 5 ? 0.62 : 0.42, j + 130)
  }, { floor: 'stone', seen: 400 })
  yield
  // The way through it: its sides and what is over one's head, white, rubbed grey at the height of a hip and a milk can.
  site.draw((s) => {
    const deep = (u: number): number => DOOR.out + 0.3 + (DOOR.in - DOOR.out - 0.6) * u, rubbed = (y: number): number => 1 - 0.2 * Math.exp(-(((y - 27) / 2.6) ** 2))
    const side = (x: number, k: 1 | -1): void => skin(s, 2, 8, (u, v) => [x, 21.5 + (DOOR.side - 21.5) * v, deep(u)], { c: (_u, _v, p) => mix3([0.36, 0.315, 0.25], [0.52, 0.5, 0.455], limeAt(p)), stuff: LIMEWASH, flip: k < 0 })
    side(DOOR.from, 1)
    side(DOOR.to, -1)
    skin(s, 10, 22, (u, v) => { const a = Math.PI * v; return [midX - Math.cos(a) * halfX, DOOR.side + Math.sin(a) * (DOOR.top - DOOR.side), deep(u)] }, { c: (_u, _v, p) => mul(LIME, limed(p[2], p[0] * 1.4, 15).light * 0.94), stuff: LIMEWASH })
  }, { floor: 'stone', seen: 300 })
  const inward = (row: number): number => DOOR.in + turnsAt(row)[1]
  courses(site, { at: (up, z) => [DOOR.from, FOOT + up, z], out: () => [1, 0, 0], high: JAMB, from: inward, to: DOOR.out - 0.2, seed: 25, rows: CORNERS, fine: () => 6 })
  courses(site, { at: (up, z) => [DOOR.to, FOOT + up, DOOR.in + DOOR.out - 0.2 - z], out: () => [-1, 0, 0], high: JAMB, from: DOOR.in, to: (row) => DOOR.out - 0.2 - turnsAt(row)[1], seed: 27, rows: CORNERS, fine: () => 6 })
  site.draw(corners, { floor: 'stone', seen: 95 })
  // Its sill, hollow from two hundred years of boots.
  site.draw((s) => {
    const y = (x: number, z: number): number => FLOOR + 0.02 - 0.16 * Math.exp(-(((x - 13.4) / 2.6) ** 2)) - 0.25 * rise(49.2, 50.6, z)
    skin(s, 14, 8, (u, v) => { const x = DOOR.from - 0.7 + (halfX * 2 + 1.4) * u, z = DOOR.in + 0.2 + (50.7 - DOOR.in) * v; return [x, y(x, z) + 0.03 * hills(x * 0.8, z * 0.8, 83), z] }, { c: (_u, _v, p) => mul(GREY, 1 + 0.12 * hills(p[0] * 0.6, p[2] * 0.6, 84)), stuff: ALP.flag, flip: true })
  }, { solid: true, floor: 'stone', seen: 300 })
}

/** The flagstones of the cellar. (Laid so that he stands on one of them where he comes down from his shelf, `OUT` in games/alp/bed.ts, and where he stands in the aisle: he had stood over the black joint between two. Two art directors, 2027-01-02.) */
export const CELLAR: { at: Point; round: Point[] }[] = paving([ROOM.x0 - 5, ROOM.z0 - 5, ROOM.x1 + 5, ROOM.z1 + 5], 6.4, 0.16, 105)
/** The cellar's own stone: what is under one's wheel, the vault and its four arches. */
// It is limed over and over again: one still sees the stones under it, but no moss gets hold there.
export function* cellar(site: Site): Generator<void, void, void> {
  const { x0, x1, z0, z1, spring, crown } = ROOM, mid = (x0 + x1) / 2, half = (x1 - x0) / 2
  const inner = (_u: number, _v: number, p: V3): RGB => mul(mix3(washed(p[0] + 90, p[1] * 0.8 + 6, p[2], 0), [0.36, 0.34, 0.31], 0.5 * rise(31, 41, p[1])), 0.84)
  // Under the walls too: a stone whose middle lies behind one is there all the same, and where it was left out he stood on black (2027-01-01).
  // And under the sill, cut off there: between the last of them and the sill he had rolled over black earth.
  const stones = CELLAR.map((it) => ({ ...it, round: it.round.map(([x, z]): Point => [x, Math.min(z, z1 + 0.7)]) })).filter(({ round }) => round.some(([, z]) => z < z1 + 0.5))
  for (let i = 0; i < stones.length; i += 24) {
    site.draw(function* (s) {
      for (const [k, { at, round }] of stones.slice(i, i + 24).entries()) {
        slab(s, round, [at[0], FLOOR - 0.12, at[1]], 0.1, [0.004 * (dice(i + k) - 0.5), 0.004 * (dice(i + k + 9) - 0.5)], mul(GREY, 0.86 + 0.26 * dice(i + k + 3)), ALP.flag, i + k)
        if (k % 8 === 7) yield
      }
    }, { floor: 'stone', seen: 120, flat: true })
    yield
  }
  site.draw((s) => s.quad([x0 - 1.4, FLOOR - 0.02, z0 - 1.4], [x0 - 1.4, FLOOR - 0.02, z1 + 1.4], [x1 + 1.4, FLOOR - 0.02, z1 + 1.4], [x1 + 1.4, FLOOR - 0.02, z0 - 1.4], [0, 1, 0], GREY, 0), { solid: 'only', floor: 'stone' })
  // In the joints lies what a broom has left there in two hundred years: grit and dust, a finger below their edge, here more and there less. Farther down and darker it had been a black gap under his wheel in the very first picture (two art directors, 2027-01-02).
  site.draw((s) => skin(s, 26, 34, (u, v) => { const x = x0 - 1.4 + (x1 - x0 + 2.8) * u, z = z0 - 1.4 + (z1 - z0 + 2.8) * v; return [x, FLOOR - 0.125 + 0.03 * hills(x * 0.7, z * 0.7, 85), z] }, { c: (_u, _v, p) => mul([0.46, 0.385, 0.3], 1 + 0.25 * hills(p[0] * 0.5, p[2] * 0.5, 86)), stuff: ALP.soil, flip: true }), { seen: 120, flat: true })
  const vault = (z: number, r: number) => (u: number): V3 => {
    // Up one wall, over, and down the other.
    const wall = 0.17
    if (u < wall) return [x0 + r, FLOOR - 0.6 + (spring - FLOOR + 0.6) * (u / wall), z]
    if (u > 1 - wall) return [x1 - r, FLOOR - 0.6 + (spring - FLOOR + 0.6) * ((1 - u) / wall), z]
    const a = Math.PI * (1 - (u - wall) / (1 - 2 * wall))
    return [mid + Math.cos(a) * (half - r), spring + Math.sin(a) * (crown - spring - r), z]
  }
  // Once over it, by its own metres.
  const over = Array.from({ length: 241 }, (_, i) => vault(0, 0)(i / 240)), far = over.reduce<number[]>((all, p, i) => [...all, i ? all[i - 1]! + Math.hypot(p[0] - over[i - 1]![0], p[1] - over[i - 1]![1]) : 0], []), round = far.at(-1)!
  const along = (d: number): { p: V3; n: V3 } => {
    let i = Math.min(239, Math.floor((d / round) * 240))
    while (i > 0 && far[i]! > d) i--
    while (i < 239 && far[i + 1]! < d) i++
    const [a, b] = [over[i]!, over[i + 1]!], [x, y] = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(x, y) || 1
    return { p: mix3(a, b, (d - far[i]!) / l), n: [y / l, -x / l, 0] }
  }
  const mortar = (_u: number, _v: number, p: V3): RGB => mix3([0.36, 0.315, 0.25], [0.52, 0.5, 0.455], limeAt(p))
  for (let i = 0; i < 4; i++) site.draw((s) => skin(s, 42, 3, (u, v) => { const { p } = along(round * u); return [p[0], p[1], z0 + ((z1 - z0) * (i + v)) / 4] }, { c: mortar, stuff: LIMEWASH, flip: true }), { floor: 'stone', seen: 95 })
  courses(site, { at: (up, z) => { const { p } = along(up); return [p[0], p[1], z] }, out: (up) => along(up).n, high: round, from: z0, to: z1, seed: 3, fine: (up) => (up < 12 || up > round - 12 ? 6 : 4) })
  yield
  // The stone behind it, plain, and there from any distance: on a weak machine the far end of the vault is not drawn, and there one had looked out into the meadow; nor is it for the far shadow, and without the house over it the sun
  // had shone through it (a stranger, 2027-01-01).
  site.draw((s) => {
    skin(s, 30, 6, (u, v) => vault(z0 - 0.5 + (z1 - z0 + 0.3) * v, -0.7)(u), { c: (u, v, p) => mul(inner(u, v, p), 0.8), stuff: LIMEWASH, flip: true })
    // Behind the wall with the door the sun lies on it, and one looked out past its end through each crack along the arch: there it is as dark as a crack, and has a ring that closes it.
    const dark: RGB = [0.012, 0.011, 0.01]
    skin(s, 30, 1, (u, v) => vault(z1 - 0.2 + 1.1 * v, -0.7)(u), { c: dark, stuff: LIMEWASH, flip: true })
    skin(s, 30, 1, (u, v) => vault(z1 + 0.9, -0.7 + 1.9 * v)(u), { c: dark, stuff: LIMEWASH, flip: true })
  }, { seen: 600 })
  // Its arches: they carry the house.
  for (const z of [-31, -13.5, 4, 21.5]) site.draw((s) => {
    for (const [dz, k] of [[-1, 1], [1, -1]] as const) skin(s, 34, 1, (u, v) => { const p = vault(z + dz, v * 1.1)(u); return p }, { c: (_u, _v, p) => mul(GREY, 0.8 + 0.12 * hills(p[1] * 0.8, p[2] + p[0], 87)), stuff: LIMEWASH, flip: k < 0 })
    skin(s, 34, 2, (u, v) => vault(z - 1 + v * 2, 1.1)(u), { c: (_u, _v, p) => mul(GREY, 0.86 + 0.2 * hills(p[1] * 0.45, p[0] * 0.45, 88)), stuff: LIMEWASH, flip: true })
  }, { floor: 'stone', seen: 130 })
  // Its two ends: the wall with the door from inside, and the one at the back.
  site.draw((s) => {
    const top = (x: number): number => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)) + 0.6
    const end = (a: number, b: number, low: (x: number) => number, z: number, flip: boolean, nu: number): void =>
      skin(s, nu, 6, (u, v) => { const x = a + (b - a) * u, y = low(x) + Math.max(0.05, top(x) - low(x)) * v; return [x, y, z] }, { c: mortar, stuff: LIMEWASH, flip })
    end(x0 - 0.5, DOOR.from, () => FLOOR - 0.6, z1, true, 14)
    end(DOOR.to, x1 + 0.5, () => FLOOR - 0.6, z1, true, 10)
    end(DOOR.from, DOOR.to, arch, z1, true, 12)
    end(x0 - 0.5, x1 + 0.5, () => FLOOR - 0.6, z0, false, 24)
  }, { floor: 'stone', seen: 130 })
  yield
  const vaulted = (x: number): number => spring + (crown - spring) * Math.sqrt(Math.max(0, 1 - ((x - mid) / half) ** 2)), lines = rowsOf(crown - FOOT, CORNERS), beside = (row: number): number => (lines[row]!.low + lines[row]!.tall > JAMB + 0.1 ? 0 : turnsAt(row)[0])
  for (const [from, to] of [[x0 - 0.2, (row: number) => DOOR.from - beside(row)], [(row: number) => DOOR.to + beside(row), x1 + 0.2]] as const) courses(site, { at: (up, x) => [x, FOOT + up, z1], out: () => [0, 0, -1], high: crown - FOOT, from, to, seed: typeof to === 'number' ? 47 : 18, rows: CORNERS, fine: () => 6, free: (up, x) => FOOT + up > vaulted(x) + 1 })
  courses(site, { at: (up, x) => [x, DOOR.top + 0.1 + up, z1], out: () => [0, 0, -1], high: 1.9, from: DOOR.from, to: DOOR.to, seed: 15, fine: () => 4 })
  courses(site, { at: (up, x) => [x0 + x1 - x, FOOT + up, z0], out: () => [0, 0, 1], high: crown - FOOT, from: x0 - 0.2, to: x1 + 0.2, seed: 21, fine: () => 4, free: (up, x) => FOOT + up > vaulted(x) + 1 })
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
  // (What grows in the joints is the ground's own, `paint` and `flora` in index.ts: a sheet of moss laid over it ended in the path as if cut with a ruler.)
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

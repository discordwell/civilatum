import { hills, mix, rise } from '../../../land/noise'
import type { RGB } from '../../../types'
import { INSIDE } from '../../flora/leaves'
import { add, along, axis, beside, clamp, FOOT, FORK, girth, HOLE, HOLLOW, LIMBS, PEEP, ROOM, type Limb, type V3 } from './plan'
import { both, joined, skin, without, type Skin } from './skin'

// The trunk, its roots, the hollow in it, the hole of the owl and the first metres of every limb: one body, said by how far a point is from it (skin.ts).

const DEG = Math.PI / 180
/** Metres of a cube of the net. */
const CELL = 0.4
/** The wood inside of it, at the edge of a hole. */
const HEART: RGB = [0.47, 0.345, 0.225]
/** Metres of a limb that belong to the trunk's own skin. */
export const GROWN = 9

/** Roots: which way they go, how long and how thick they are. They come out of the ground and go down into it again, as the backs of whales do. */
const ROOTS: readonly (readonly [round: number, long: number, thick: number, bend: number])[] = [
  [262, 15, 1.5, 26], [306, 12, 1.3, -22], [352, 17, 1.6, 18], [36, 13, 1.35, -26], [82, 18, 1.7, 20], [122, 14, 1.4, -18], [150, 11, 1.05, -30], [214, 13, 1.15, -26],
]
interface Rod { a: V3; /** From `a` to its other end, and that squared. */ dx: number; dy: number; dz: number; dd: number; ra: number; rb: number; /** Half its length and its thickness. */ reach: number; mid: V3 }
const rod = (a: V3, b: V3, ra: number, rb: number): Rod => ({ a, dx: b[0] - a[0], dy: b[1] - a[1], dz: b[2] - a[2], dd: (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2, ra, rb, mid: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], reach: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 2 + Math.max(ra, rb) })
/** (No Math.hypot in what is asked half a million times: it is ten times as slow.) */
const offRod = ({ a, dx, dy, dz, dd, ra, rb }: Rod, x: number, y: number, z: number): number => {
  const px = x - a[0], py = y - a[1], pz = z - a[2], u = clamp((px * dx + py * dy + pz * dz) / dd), ex = px - dx * u, ey = py - dy * u, ez = pz - dz * u
  return Math.sqrt(ex * ex + ey * ey + ez * ez) - (ra + (rb - ra) * u)
}
/** Which of many reach near a point: asked for once for each cube of two metres and a half. */
function near(all: readonly Rod[], margin: number): (x: number, y: number, z: number) => readonly Rod[] {
  const CUBE = 2.5, had = new Map<number, readonly Rod[]>()
  return (x, y, z) => {
    const i = Math.floor(x / CUBE), j = Math.floor(y / CUBE), k = Math.floor(z / CUBE), key = (i + 256) * 262144 + (j + 256) * 512 + k + 256
    let some = had.get(key)
    if (!some) had.set(key, (some = all.filter((l) => Math.hypot((i + 0.5) * CUBE - l.mid[0], (j + 0.5) * CUBE - l.mid[1], (k + 0.5) * CUBE - l.mid[2]) < l.reach + margin + CUBE * 0.87)))
    return some
  }
}
const rodsOf = (l: Limb): Rod[] => {
  const bits = along(l).filter((b) => b.d < GROWN + 1.4), out: Rod[] = []
  for (let i = 3; i < bits.length; i += 3) out.push(rod(bits[i - 3]!.at, bits[i]!.at, bits[i - 3]!.r, bits[i]!.r))
  return out
}

/** `clear`: a line over which nothing of it may be, for somebody goes along there. */
export function* trunk(land: (x: number, z: number) => number, clear: readonly V3[]): Generator<void, Skin & { /** Which way each corner looks, and its paint; and how old its bark is (`INSIDE`). */ look: Float32Array; age: Float32Array }> {
  const roots: Rod[] = []
  for (const [round, long, thick, bend] of ROOTS) {
    let last: { at: V3; r: number } | null = null
    for (let i = 0; i <= 9; i++) {
      const u = i / 9, a = round + bend * u * u + 5 * Math.sin(u * 7 + round), r = 2 + long * u, [x, , z] = beside(0, a, r), g = land(x, z)
      const t = thick * (1 - 0.8 * u) + 0.12, back = Math.max(0, Math.sin(u * 8.5 + round * 0.1 - 0.6)) * 0.95 * (1 - u)
      const at: V3 = [x, mix(FOOT[1] + 2.4, g - t * 0.62 + back * t, rise(0, 0.34, u)), z]
      if (last) roots.push(rod(last.at, at, last.r, t))
      last = { at, r: t }
    }
  }
  const room_: Rod[] = []
  // Room for his wheel and his ears; higher up less of it, or it would cut into the feet of the limbs.
  for (let i = 2; i < clear.length; i += 2) for (const [up, r] of clear[i]![1] - FOOT[1] < 8.5 ? [[1.42, 1.24], [3.1, 1.25], [4.2, 1.2]] as const : [[1.42, 1.22], [3.2, 1.05]] as const) room_.push(rod(add(clear[i - 2]!, [0, up, 0]), add(clear[i]!, [0, up, 0]), r, r))
  const limbs = near(LIMBS.flatMap(rodsOf), 2.6), under = near(roots, 2.6), over = near(room_, 1.2), [door, hole, peep] = [beside(HOLLOW.h, HOLLOW.round, 3.6), beside(HOLE.h, HOLE.round, 2.7), beside(PEEP.h, PEEP.round, 2.9)]
  const egg = (x: number, y: number, z: number, o: V3, round: number, out: number, high: number, wide: number): number => {
    const c = Math.cos(round * DEG), s = Math.sin(round * DEG), dx = x - o[0], dy = y - o[1], dz = z - o[2], a = (dx * c + dz * s) / out, b = (dz * c - dx * s) / wide, e = dy / high, k = Math.sqrt(a * a + b * b + e * e)
    return (k - 1) * Math.min(out, high, wide)
  }
  const doorAt = (x: number, y: number, z: number): number => egg(x, y, z, door, HOLLOW.round, 3, HOLLOW.high, HOLLOW.wide), peepAt = (x: number, y: number, z: number): number => egg(x, y, z, peep, PEEP.round, 2.3, PEEP.high, PEEP.wide), holeAt = (x: number, y: number, z: number): number => egg(x, y, z, hole, HOLE.round, 2.6, HOLE.high, HOLE.wide)
  const roomAt = (x: number, y: number, z: number): number => { const o = axis(y - FOOT[1]); return egg(x, y, z, [o[0], FOOT[1] + ROOM.h, o[2]], 0, ROOM.wide, ROOM.high, ROOM.wide) }
  const far = (x: number, y: number, z: number): number => {
    const h = y - FOOT[1], o = axis(h), dx = x - o[0], dz = z - o[2], r = Math.sqrt(dx * dx + dz * dz)
    let d = 9
    if (h < FORK + 5) {
      const a = (Math.atan2(dz, dx) / DEG + h * 5) * DEG
      const low = Math.exp(-Math.max(h, 0) / 3.5), ribs = (0.13 + 0.2 * low) * Math.sin(a * 5 + 0.7) + 0.1 * Math.sin(a * 8 + 2.1 + h * 0.2) + 0.12 * hills(a * 2.2, h * 0.5, 3)
      d = (r - girth(h) - ribs) * 0.95
      if (h > FORK - 0.6) d = both(d, h - FORK + 0.6, 1.6)
    }
    let e = 9
    for (const l of limbs(x, y, z)) e = joined(e, offRod(l, x, y, z), 0.45)
    if (e < 9) d = joined(d, e + 0.1 * hills(x * 0.8 + y * 0.3, z * 0.8 - y * 0.5, 8), 1.5)
    if (h < 7) {
      e = 9
      for (const l of under(x, y, z)) e = joined(e, offRod(l, x, y, z) + 0.08 * hills(x * 0.9, z * 0.9, 12), 0.5)
      d = joined(d, e, 1.3)
    }
    // What has rotted out, and the bark that has grown round its edge.
    if (h < 8.5 && r < 7.5) {
      // Between the room in it and the room he has as he rides round it the wood stays an arm thick.
      let wall = 9
      for (const l of over(x, y, z)) wall = Math.min(wall, offRod(l, x, y, z))
      const lip = Math.min(doorAt(x, y, z), peepAt(x, y, z))
      d = without(joined(d, both(Math.abs(lip) - 0.55, d - 0.42, 0.3), 0.3), Math.min(lip, both(roomAt(x, y, z), 0.6 - wall, 0.3)), 0.3)
    }
    if (h > 7 && h < 16 && r < 6) {
      const in_ = holeAt(x, y, z)
      d = without(joined(d, both(Math.abs(in_) - 0.5, d - 0.4, 0.3), 0.3), in_, 0.25)
    }
    if (d < 1.2 && h < FORK + 2) {
      e = 9
      for (const l of over(x, y, z)) e = Math.min(e, offRod(l, x, y, z))
      d = without(d, e, 0.4)
    }
    return d
  }
  const { at, n, order, many } = yield* skin(far, [FOOT[0] - 19, FOOT[1] - 4.5, FOOT[2] - 19], [FOOT[0] + 21, FOOT[1] + 32, FOOT[2] + 21], CELL)
  const look = new Float32Array(n * 6), age = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const [x, y, z] = [at[i * 3]!, at[i * 3 + 1]!, at[i * 3 + 2]!], e = 0.14, d = far(x, y, z)
    const g = [far(x + e, y, z) - d, far(x, y + e, z) - d, far(x, y, z + e) - d], l = Math.hypot(g[0]!, g[1]!, g[2]!) || 1, m: V3 = [g[0]! / l, g[1]! / l, g[2]! / l]
    // In a corner of the wood it is dark.
    const deep = clamp(far(x + m[0] * 0.9, y + m[1] * 0.9, z + m[2] * 0.9) / 0.9, 0.16, 1)
    // Inside it is wood and not bark: warm at the edge, and the deeper in the browner.
    const o = axis(y - FOOT[1]), in_ = Math.min(roomAt(x, y, z), doorAt(x, y, z), peepAt(x, y, z), holeAt(x, y, z)), under_ = girth(y - FOOT[1]) + 0.1 - Math.hypot(x - o[0], z - o[2]), heart = rise(0.14, -0.02, in_) * rise(0.12, 0.6, under_), lies = rise(0, 1.7, under_)
    const c = paint(x, y, z, m, deep, land(x, z)), k = (0.95 + 0.14 * hills(x * 0.5 + z * 0.4, y * 0.3, 24)) * (1 - 0.35 * lies)
    look.set([...m, ...(heart ? mixed(c, [HEART[0] * k, HEART[1] * k, HEART[2] * k], heart) : c)], i * 6)
    age[i] = mix(1, INSIDE[0] + (INSIDE[1] - INSIDE[0]) * lies, heart)
    if (i % 90 === 0) yield
  }
  return { at, n, order, many, look, age }
}

export const mixed = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
/** Bark: grey brown; green with moss where it looks north or up and near the ground, grey and yellow with lichen where the sun gets to it, dark in its corners. */
export function paint(x: number, y: number, z: number, n: V3, deep: number, ground: number): RGB {
  const up = y - ground, one = hills(x * 0.55 + y * 0.31, z * 0.55 - y * 0.27, 21), two = hills(x * 1.7 - y * 0.9, z * 1.7 + y * 1.1, 22), three = hills(x * 0.23 + y * 0.17, z * 0.23 - y * 0.2, 23)
  let c = mixed([0.29, 0.245, 0.21], [0.43, 0.385, 0.34], clamp(0.5 + 0.55 * one + 0.25 * two))
  // The wood of the scar, and whatever else has no bark: silver.
  const lichen = rise(0.15, 0.6, one * 0.6 + two * 0.6 + 0.3 * n[2] - 0.1) * rise(2, 7, up)
  c = mixed(c, [0.52, 0.53, 0.45], lichen * 0.45)
  const moss = clamp(rise(0.12, 0.8, n[1] * 0.8 - n[2] * 0.45 - n[0] * 0.2 + three * 0.5 + 0.45 * (1 - rise(0, 6, up)) - 0.2) + 0.45 * (1 - rise(0.1, 1.3, up)))
  c = mixed(c, mixed([0.2, 0.3, 0.1], [0.36, 0.44, 0.14], clamp(0.5 + two)), moss * 0.8)
  return [c[0] * deep, c[1] * deep, c[2] * deep]
}

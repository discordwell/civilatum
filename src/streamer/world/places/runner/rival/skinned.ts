import { cross, dot, FLOATS, hex, len, mul, sub, unit, type RGB, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { cloth as K, Sculpt } from '../../../draw/sculpt'
import { pattern } from '../../../draw/pattern'
import { kinds, MARK, STEP, type Model } from '../../../hero/bones'

// He as plain triangles, each corner with its colour, for whoever wants to take a picture of him without the graphics card: what draw/fit.ts does to his skin and draw/felt.ts to his colours,
// as far as one sees it in a photograph on cardboard. Nothing of it is drawn as it is.

/** Three rows of numbers a corner: where, which way it looks, what colour; and how much it shines. */
export interface Plain { at: V3; n: V3; c: RGB; shine: number; /** A whisker: it is hardly there. */ loose: boolean; /** What it is of (draw/sculpt.ts `cloth`), and which corner of his skin. */ k: number; i: number }
/** Its axes, where it is, and the four numbers his looks travel in. */
interface Bone { x: V3; y: V3; z: V3; o: V3; act: readonly [number, number, number, number] }
export interface Bones { kind: Model; all: Bone[] }

const COUNT: Readonly<Record<Model, number>> = { mouse: 40, portrait: 4, ears: 4, wheel: 1, whole: 1 }
/** Whoever of his kind stands in a sink (draw/skin.ts `fill`). */
export function bonesIn(s: Sink): Bones[] {
  const d = s.data, out: Bones[] = []
  const at = (i: number): V3 => [d[i]!, d[i + 1]!, d[i + 2]!]
  for (let i = 0; i < s.n;) {
    const v = d[i + 9]!
    if (v > MARK || v <= MARK - kinds.length) {
      i += 3 * FLOATS
      continue
    }
    const kind = kinds[MARK - v]!, all: Bone[] = []
    for (let b = 0; b < COUNT[kind]; b++, i += 6 * FLOATS) {
      const o = at(i), axis = (k: number): V3 => mul(sub(at(i + k * FLOATS), o), 1 / STEP)
      all.push({ o, x: axis(1), y: axis(3), z: axis(4), act: [d[i + 6]!, d[i + 7]!, d[i + 8]!, d[i + FLOATS + 6]!] })
    }
    out.push({ kind, all })
  }
  return out
}

const sq = (x: number): number => x * x
const clamp = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x))
const soft = (a: number, b: number, x: number): number => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t) }
const mix = (a: number, b: number, u: number): number => a + (b - a) * u
const mixed = (a: RGB, b: RGB, u: number): RGB => [mix(a[0], b[0], u), mix(a[1], b[1], u), mix(a[2], b[2], u)]
const into = (f: Bone, [x, y, z]: V3): V3 => [0, 1, 2].map((k) => f.o[k]! + f.x[k]! * x + f.y[k]! * y + f.z[k]! * z) as unknown as V3
/** A point of the world as that bone has it. */
function within({ o, x, y, z }: Bone, p: V3): V3 {
  const d = sub(p, o), a = cross(y, z), b = cross(z, x), c = cross(x, y), det = dot(x, a) || 1e-6
  return [dot(d, a) / det, dot(d, b) / det, dot(d, c) / det]
}
const looks = (f: Bone, n: V3): V3 => {
  const a = cross(f.y, f.z), b = cross(f.z, f.x), c = cross(f.x, f.y)
  return unit([0, 1, 2].map((k) => a[k]! * n[0] + b[k]! * n[1] + c[k]! * n[2]) as unknown as V3)
}
const blend = (f: Bone, g: Bone, u: number): Bone => ({ x: mixed(f.x, g.x, u), y: mixed(f.y, g.y, u), z: mixed(f.z, g.z, u), o: mixed(f.o, g.o, u), act: f.act })

const BROWN: RGB = [0.673, 0.393, 0.228], CREAM: RGB = [1, 0.901, 0.686], ROSE: RGB = [1, 0.514, 0.455], THREAD: RGB = [0.174, 0.065, 0.075]
const OWN: Readonly<Record<number, RGB>> = {
  [K.Paw]: ROSE, [K.Finger]: ROSE, [K.Whisker]: THREAD, [K.Brow]: [0.255, 0.105, 0.061], [K.Stitch]: [1, 0.75, 0.482], [K.Seam]: [1, 0.75, 0.482], [K.Patch]: [0.78, 0.52, 0.3],
  [K.Tape]: [0.28, 0.126, 0.088], [K.Hem]: [0.28, 0.126, 0.088], [K.Hat]: [1, 0.762, 0.068], [K.Cheese]: [1, 0.72, 0.1], [K.Crumb]: [1, 0.66, 0.08],
  [K.Wax]: [0.89, 0.11, 0.06], [K.Glass]: hex(0x1a0d14), [K.Nose]: hex(0x1a1014),
}
function paint(k: number, [x, y, z]: V3, u: number, v: number): RGB {
  const side = Math.abs(z)
  if (k === K.Face) {
    const mask = soft(-0.053, 0.046, 0.009 - y - 0.182 * soft(0.128, 0.366, side)) * soft(0.21, 0.52, x)
    return mixed(mixed(BROWN, CREAM, mask), ROSE, 0.86 * Math.exp(-sq((side - 0.443) * 8) - sq((y + 0.199) * 13)) * soft(0.17, 0.51, x))
  }
  if (k === K.Ear) return mixed(BROWN, mixed([0.892, 0.32, 0.31], [1, 0.63, 0.55], u), (1 - soft(0.79, 0.897, u)) * soft(0.445, 0.51, v))
  if (k === K.Coat) return mixed(BROWN, CREAM, soft(0.277, 0.367, x - y * 0.15))
  if (k === K.Cord) return mixed(BROWN, ROSE, soft(2.9, 5.4, u))
  return OWN[k] ?? BROWN
}
const SHINY: Readonly<Record<number, number>> = { [K.Hat]: 1, [K.Glass]: 0.5, [K.Nose]: 0.7, [K.Wax]: 0.5 }

/** His mouth is a hole in his face, and that the shader cuts: whoever takes the picture lays it onto it. */
const LAID = new Set([K.Mouth, K.Thread, K.Tongue, K.Tooth, K.Badge])

const sewn: (Sculpt | undefined)[] = []
/** The plainest of his three skins; the one in the middle for whoever looks closely. */
export function skinOf(level: 0 | 1): Sculpt {
  const had = sewn[level]
  if (had) return had
  const m = (sewn[level] = new Sculpt(level))
  for (const _ of pattern(m));
  return m
}

/** His whiskers, as they lie when nothing blows (`whisker` in draw/fit.ts): so thin that it takes a few flat strips. */
function whiskers(head: Bone): Plain[] {
  const out: Plain[] = []
  for (const d of [-1, 1]) for (const j of [-1, 0, 1]) {
    const on = (v: number, side: number): Plain => {
      const at: V3 = [0.7 - 0.012 * Math.abs(j) - (0.12 + 0.06 * j) * v - 0.34 * v * v, -0.2 + 0.036 * j - (0.07 + 0.03 * Math.abs(j)) * v + (0.02 + 0.25 * j) * v * v + side * 0.006 * (1 - 0.8 * v), d * (0.266 + 0.012 * j + (1 - 0.07 * Math.abs(j)) * v - 0.08 * v * v)]
      return { at: into(head, at), n: unit(head.x), c: THREAD, shine: 0, loose: true, k: K.Whisker, i: -1 }
    }
    for (let i = 0; i < 6; i++) out.push(on(i / 6, -1), on(i / 6, 1), on((i + 1) / 6, 1), on(i / 6, -1), on((i + 1) / 6, 1), on((i + 1) / 6, -1))
  }
  return out
}

/** Three corners after another. The far side of everything is left out by whoever takes the picture. `close`: his limbs and his soles just as the card bends them now (draw/fit.ts), for whoever looks at his outline (hero/outline.ts); on the photograph they stay as they were. `only`: of him nothing but what hangs on these bones. */
export function plain({ kind, all }: Bones, close = false, only?: (bone: number) => boolean): Plain[] {
  const m = skinOf(close ? 1 : 0), part = m.parts[kind], p = m.p, done = new Map<number, Plain>(), out: Plain[] = [], face = all[0]!.act, extra = all[2]?.act ?? [0, 0, 0, 0], third = all[3]?.act ?? [0, 0, 0, 0]
  const corner = (i: number): Plain => {
    const a = i * 12, b = p[a + 6]!, k = p[a + 7]!, u = p[a + 8]!, v = p[a + 9]!
    let q: V3 = [p[a]!, p[a + 1]!, p[a + 2]!], n: V3 = [p[a + 3]!, p[a + 4]!, p[a + 5]!], f = all[b] ?? all[0]!
    if (k === K.Coat || (b === 4 && (k === K.Patch || k === K.Stitch))) {
      const coil = all[4]!.act[0], swing = third[1], w = 1 + 0.135 * coil - 0.57 * swing
      q = [q[0] * w, q[1] * (1 - 0.22 * coil + swing), q[2] * w]
    }
    if (k === K.Collar) f = blend(all[0]!, all[4]!, clamp(v))
    if (k === K.Finger) {
      const palm = all[b]!.act, point = palm[2] * Math.max(0, 1 - Math.abs(u + palm[0])), grip = mix(palm[1], 0, point), bend = 0.12 + 2.98 * Math.max(0, grip), reach = 0.176 - 0.03 * Math.abs(u) + point * 0.065, t = v * bend
      const [c, d, y] = [Math.cos(t), Math.sin(t), q[1]]
      q = [0.046 + (d * reach) / bend + y * d, 0.021 + ((c - 1) * reach) / bend + y * c, q[2] + u * (0.08 + v * 0.02 - v * 0.19 * Math.min(grip, 0))]
      n = [c * n[0] + d * n[1], c * n[1] - d * n[0], n[2]]
    }
    if (close && kind === 'mouse' && (b === 7 || b === 8)) q = [q[0], q[1] - 0.5 * all[b]!.act[0] * q[0] * q[0] - Math.max(0, q[0] - 0.1) * all[b]!.act[1], q[2] * (1 + all[b]!.act[2] * Math.max(0, q[0] - 0.1) * 5)]
    if (b >= 9 && kind === 'mouse') {
      const j = Math.min(Math.floor(u), b === 21 ? 17 : 1), t = u - j, g0 = all[b + j]!, g1 = all[b + j + 1]!, by = sub(g1.o, g0.o), span = len(by), a0 = mul(unit(g0.x), span), a1 = mul(unit(g1.x), span)
      f = blend(g0, g1, t)
      let o = f.o.map((x, c) => x + t * (1 - t) * ((1 - t) * (a0[c]! - by[c]!) - t * (a1[c]! - by[c]!))) as unknown as V3
      if (b < 21) { const mid = 0.5 - Math.abs(u - 1) * 0.5; o = mixed(o, mixed(all[b]!.o, all[b + 2]!.o, 0.5), mid * mid * (close ? 0.36 : 0.77)) }
      if (close && b < 21) {
        const long = (0.5 * (len(sub(all[b]!.o, all[b + 1]!.o)) + len(sub(all[b + 1]!.o, all[b + 2]!.o)))) / len(all[4]!.x), thin = clamp(Math.sqrt((b < 15 ? 0.46 : 0.3) / Math.max(long, 0.05)), 0.78, 1.12) * (all[b]!.act[0] > 0 ? (1 + all[b]!.act[0] * Math.exp(-sq((u - 0.45) * 2))) * Math.sqrt(clamp(u * 3 + 0.02)) : 1)
        q = [q[0], q[1] * thin, q[2] * thin]
      }
      f = { ...f, o }
    }
    if (b === 0) {
      if (k === K.Glass) { const d = -0.037 + 0.024 * face[1] - 0.047 * face[0]; q = [q[0] + 0.807 * d, q[1], q[2] + 0.59 * Math.sign(q[2]) * d] }
      else if (k === K.Tape) q = mixed(q, within(f, into(all[1]!, [0.223 + (u - 0.5) * 0.088, 0.062, Math.sign(q[2]) * 0.681])), soft(0.13, 0.32, q[1]))
      else if (k === K.Brow) { const lift = 0.034 * face[1] - 0.054 * face[0] + face[1] * (0.5 - v) * 0.084; q = [q[0] - lift * 0.55, q[1] + lift, q[2]] }
    }
    // With something of its own on his head the helmet is not there.
    if ((b === 1 || k === K.Tape) && extra[0] > 0.5) q = [0, 0, 0]
    if (k === K.Ear || k === K.Stitch && (b === 2 || b === 3)) {
      q = [q[0], q[1] - 0.163 * soft(0.084, 0.416, -Math.sign(b - 2.5) * q[2]), q[2]]
      if (extra[0] < 0.5) {
        const lid = all[1]!, [x, y, z] = within(lid, into(f, q))
        let push = Math.sqrt(Math.max(0, 0.524 - sq(x) - sq(Math.max(0, y) * 1.17))) + 0.05 + 0.03 * Math.exp(-sq(y * 14)) - Math.abs(z) + 0.32 * q[0]
        push = 0.5 * (push + Math.sqrt(Math.max(0, push * push + 0.004))) * soft(-0.185, -0.038, y)
        f = { ...f, o: f.o.map((o, c) => o + (lid.z[c]! * Math.sign(z) + lid.x[c]! * 0.26) * push) as unknown as V3 }
      }
    }
    if (b === 1) q = [q[0], q[1], q[2] * (1 - 0.11 * soft(0.036, 0.26, 0.057 - q[0]))]
    return { at: into(f, q), n: looks(f, n), c: paint(k, [p[a]!, p[a + 1]!, p[a + 2]!], u, v), shine: SHINY[k] ?? 0, loose: k === K.Whisker, k, i }
  }
  for (let i = part.start; i < part.start + part.n; i++) {
    const at = m.ix[i]!
    if (LAID.has(p[at * 12 + 7]!) || (only && kind === 'mouse' && !only(p[at * 12 + 6]!))) continue
    let c = done.get(at)
    if (!c) done.set(at, (c = corner(at)))
    out.push(c)
  }
  return kind === 'mouse' && extra[0] < 1.5 && !only ? [...out, ...whiskers(all[0]!)] : out
}
/** Where a point of one of his bones is. */
export const pointOf = into

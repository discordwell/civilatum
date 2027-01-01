import { add, atIn, box, cross, dice, dirIn, facing, hex, mul, sub, tube, turned, unit, WORLD, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { axes } from '../draw/alp/axes'
import { hills } from '../land/noise'
import { flora } from './flora/grows'
import { mown, nothing } from './flora/sown'
import type { MapDef, Paint, Place, Prop, Site } from '../types'
import { alp } from './map'
import { ALP } from './stuff'

// The table: every stuff of the alp (stuff.ts) as the thing it is mostly found on, at its true size, in the light of the morning, and he between them. `?game=streamer&only=world&map=alp.samples&style=alp`. Whoever builds
// looks here what there is, and whoever paints whether it is right. Each has a spot of its own name: `alp.samples` calls them `table.beam`, `table.rock` and so on.

// ---- shapes

/** A skin over a grid of points, as smooth as it is: `f` gives the point at u and v, 0 to 1. Round and closed where its first and its last column are the same. */
export function skin(s: Sink, across: number, up: number, f: (u: number, v: number) => V3, tint: RGB | ((u: number, v: number) => RGB), stuff: number): void {
  const round = Math.hypot(...sub(f(0, 0.5), f(1, 0.5))) < 1e-6, w = across + 1, p: V3[] = [], n: V3[] = []
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) p.push(f(round && i === across ? 0 : i / across, j / up))
  for (let j = 0; j <= up; j++) for (let i = 0; i <= across; i++) {
    const l = round ? (i % across || across) - 1 : Math.max(i - 1, 0), r = round ? (i + 1) % across : Math.min(i + 1, across), b = Math.max(j - 1, 0), t = Math.min(j + 1, up)
    n.push(unit(cross(sub(p[t * w + i]!, p[b * w + i]!), sub(p[j * w + r]!, p[j * w + l]!))))
  }
  if (round) {
    // Round and closed: it looks outwards, whichever way round its points are given.
    let out = 0
    for (let j = 0; j <= up; j++) {
      const o = [0, 1, 2].map((a) => { let sum = 0; for (let i = 0; i < across; i++) sum += p[j * w + i]![a]!; return sum / across }) as unknown as V3
      for (let i = 0; i < across; i++) { const [q, m] = [sub(p[j * w + i]!, o), n[j * w + i]!]; out += q[0] * m[0] + q[1] * m[1] + q[2] * m[2] }
    }
    if (out < 0) n.forEach((m, k) => { n[k] = mul(m, -1) })
  }
  s.room(across * up * 6)
  const of = typeof tint === 'function' ? tint : () => tint
  for (let j = 0; j < up; j++) for (let i = 0; i < across; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
    const k = (j + b) * w + i + a, [x, m] = [p[k]!, n[k]!]
    s.corner(x[0], x[1], x[2], m[0], m[1], m[2], of((i + a) / across, (j + b) / up), stuff)
  }
}
/** Hewn timber, its length along x of the frame: the three are half of each side. No edge is straight, and its ends show the rings. */
export function timber(s: Sink, f: Frame, [long, high, deep]: V3, tint: RGB, stuff: number, seed = 0, rough = 0.035): void {
  const n = Math.max(2, Math.round(long * 1.3))
  tube(s, Array.from({ length: n + 1 }, (_, i) => {
    const u = (i / n) * 2 - 1, end = i === 0 || i === n ? 0.94 : 1
    return { o: atIn(f, [u * long, hills(u * 2, seed, 3) * rough * 2, hills(u * 2, seed + 9, 4) * rough * 2]), x: f.z, z: f.y, rx: deep * end * (1 + hills(i * 0.31, seed, 5) * rough), rz: high * end * (1 + hills(i * 0.31, seed, 6) * rough) }
  }), { c: tint, stuff, segs: 28, square: 7, wave: (a, i) => (Math.sin(a * 2 + seed + i * 0.7) + Math.sin(a * 3 - i * 0.5 + seed * 2)) * rough * 0.4 })
}
/** Something round about an axis: how high, how wide. */
const lathe = (s: Sink, f: Frame, rows: readonly (readonly [y: number, r: number])[], tint: RGB, stuff: number, segs = 36, wave?: (a: number, i: number) => number): void =>
  tube(s, rows.map(([y, r]) => ({ o: atIn(f, [0, y, 0]), x: f.x, z: f.z, rx: r, rz: r })), { c: tint, stuff, segs, wave, caps: false })
/** A lump of stone: `r` half of its sides. Its foot is flat. */
export function lump(s: Sink, f: Frame, [rx, ry, rz]: V3, tint: RGB, stuff: number, seed = 0, much = 0.22, fine = 30): void {
  skin(s, fine, Math.round(fine * 0.6), (u, v) => {
    const a = u * Math.PI * 2, t = v * Math.PI, d: V3 = [Math.sin(t) * Math.cos(a), -Math.cos(t), Math.sin(t) * Math.sin(a)]
    // Cut flat here and there: a stone has faces.
    let k = 1 + much * (hills(d[0] * 1.3 + seed, d[2] * 1.3 + d[1] * 1.7, 11) * 0.8 + hills(d[0] * 3.1 + d[1] * 2.3, d[2] * 3.1 + seed, 12) * 0.35)
    for (let i = 0; i < 6; i++) {
      const m = unit([dice(seed + i * 3) - 0.5, (dice(seed + i * 3 + 1) - 0.4) * 0.9, dice(seed + i * 3 + 2) - 0.5]), at = d[0] * m[0] + d[1] * m[1] + d[2] * m[2]
      if (at > 0.2) k = Math.min(k, 0.86 / at)
    }
    return atIn(f, [d[0] * rx * k, Math.max(d[1] * ry * k, -ry * 0.72), d[2] * rz * k])
  }, tint, stuff)
}
/** A flat stone with as many corners as it likes, its top at the height of the frame. */
export function slab(s: Sink, f: Frame, r: number, thick: number, tint: RGB, stuff: number, seed = 0): void {
  const n = 40, out = (a: number): number => {
    let k = 1.3
    for (let i = 0; i < 6; i++) { const b = ((i + dice(seed + i) * 0.6) / 6) * Math.PI * 2, c = Math.cos(a - b); if (c > 0.1) k = Math.min(k, (0.86 + 0.24 * dice(seed + i + 20)) / c) }
    return r * k + hills(a * 2.5, seed, 13) * 0.08
  }
  const rows: readonly (readonly [y: number, inwards: number])[] = [[-thick, 0.1], [-0.16, 0], [-0.05, 0.05], [0, 0.18], [0.01, 0.6], [0.02, 1.6]]
  skin(s, n, rows.length + 2, (u, v) => {
    const a = u * Math.PI * 2, j = Math.round(v * (rows.length + 2)), [y, inwards] = rows[Math.min(j, rows.length - 1)]!, k = j < rows.length ? Math.max(out(a) - inwards, 0.1) : (out(a) - 1.6) * (j === rows.length ? 0.5 : 0.001)
    const [x, z] = [Math.cos(a) * k, Math.sin(a) * k]
    return atIn(f, [x, y + hills((x + seed) / 1.9, z / 1.9, 14) * 0.05 * Math.min(1, inwards * 3), z])
  }, tint, stuff)
}
const ring = (s: Sink, f: Frame, R: number, r: number, tint: RGB, stuff: number, long = 0): void =>
  skin(s, 14, 28, (u, v) => {
    const a = v * Math.PI * 2, b = u * Math.PI * 2, k = R + r * Math.cos(b)
    return atIn(f, [Math.cos(a) * k + Math.sign(Math.cos(a)) * long, r * Math.sin(b), Math.sin(a) * k])
  }, tint, stuff)

// ---- colours: those of the thing in white daylight

const LARCH = hex(0xb48b58), OLD = hex(0x8f8171), STONE = hex(0x918e88), WARM = hex(0x9a9084), BARK = hex(0x6d5848), EARTH = hex(0x7c6148), MOSS = hex(0x5c7030), BRASS = hex(0xc79a3c), IRON = hex(0x4a4643), TIN = hex(0x9ea3a6)
const STRAW = hex(0xcda95a), ROPE = hex(0xa58c62), WHITE = hex(0xf0ece2), LEAF = hex(0x4d7a2c), STALK = hex(0x6b8f3a), CLAY = hex(0xb0643f), HORN = hex(0xbfae8c), HIDE = hex(0x8a5230), SNOW = hex(0xe8ecf2)

const at = (x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): Frame => turned([x, y, z], yaw, pitch, roll)
/** Every thing on the table: where, how it is seen, and what it is. */
interface Sample { x: number; z: number; /** How far off one stands to look at it, and how high it is. */ far: number; high: number; draw(s: Sink, f: Frame): void; solid?: boolean }
const SAMPLES: Record<string, Sample> = {
  board: { x: -25, z: -15, far: 11, high: 9, solid: true, draw(s, f) {
    for (let i = 0; i < 6; i++) {
      const g: Frame = { o: atIn(f, [(i - 2.5) * 3.04, 4.5 + 0.3 * dice(i) - 0.15, 0.1 * dice(i + 7)]), x: dirIn(f, unit([0.006 * (dice(i + 3) - 0.5), 1, 0])), y: dirIn(f, unit([-1, 0, 0.03 * (dice(i + 5) - 0.5)])), z: f.z }
      // Hewn ones, and two that are nothing but a box: those have their nails by themselves.
      if (i === 1 || i === 4) box(s, g, [4.7, 1.48, 0.21], OLD, ALP.board)
      else timber(s, g, [4.6 + 0.25 * dice(i + 1), 1.48, 0.21], i === 3 ? LARCH : OLD, ALP.board, i * 7, 0.012)
    }
    for (const y of [1.6, 7]) timber(s, { ...f, o: atIn(f, [0, y, -1.1]) }, [9.4, 0.8, 0.8], OLD, ALP.beam, y)
  } },
  shingle: { x: -8.5, z: -16, far: 11, high: 8, solid: true, draw(s, f) {
    // A corner of the roof, set down: rows on laths, on two rafters.
    const g = within(f, turned([0, 5.2, -1], 0, 0.5)), n = g.y
    const p = (x: number, y: number, z: number): V3 => atIn(g, [x, y, z])
    s.quad(p(-6.6, 0, 5.6), p(6.6, 0, 5.6), p(6.6, 0, -6), p(-6.6, 0, -6), n, OLD, ALP.shingle)
    for (const k of [1, -1]) s.quad(p(6.6 * k, 0, -6), p(6.6 * k, 0, 5.6), p(6.6 * k, -0.5, 5.6), p(6.6 * k, -0.5, -6), mul(g.x, k), OLD, ALP.board)
    s.quad(p(-6.6, 0, -6), p(6.6, 0, -6), p(6.6, -0.5, -6), p(-6.6, -0.5, -6), mul(g.z, -1), OLD, ALP.board)
    s.quad(p(-6.6, -0.5, 5.6), p(-6.6, -0.5, -6), p(6.6, -0.5, -6), p(6.6, -0.5, 5.6), mul(n, -1), LARCH, ALP.board)
    // The lowest row hangs over: these are pieces of their own.
    for (let i = 0; i < 6; i++) {
      const w = 1.06 + 0.12 * dice(i)
      timber(s, { o: p(-5.5 + i * 2.2, 0.02 + 0.05 * dice(i + 4), 5.2 + 0.4 * dice(i + 9)), x: dirIn(g, unit([0.02 * (dice(i) - 0.5), 0, 1])), y: g.y, z: dirIn(g, [-1, 0, 0]) }, [1.5, 0.14, w], OLD, ALP.shingle, i * 3, 0.02)
    }
    for (const x of [-4.4, 4.4]) timber(s, { o: p(x, -1.3, 0), x: g.z, y: g.y, z: mul(g.x, -1) }, [6.6, 0.8, 0.7], LARCH, ALP.beam, x)
    timber(s, { ...f, o: atIn(f, [0, 0.8, 3.4]) }, [6.4, 0.8, 0.8], OLD, ALP.beam, 5)
    for (const x of [-5, 5]) timber(s, { o: atIn(f, [x, 3.4, -5]), x: f.y, y: f.x, z: mul(f.z, -1) }, [3.5, 0.8, 0.8], OLD, ALP.beam, x + 2)
  } },
  bark: { x: 9, z: -17, far: 12, high: 12, solid: true, draw(s, f) {
    const toe = (a: number): number => 0.3 * Math.max(0, Math.sin(a * 2.5 + 0.6)) ** 2 + 0.16 * Math.sin(a * 3 + 2)
    lathe(s, f, [[-1, 5.6], [0, 4.7], [0.7, 3.95], [1.6, 3.4], [2.8, 3.1], [4.4, 2.95], [6.5, 2.86], [9, 2.78], [12, 2.7], [16, 2.6], [21, 2.5]], BARK, ALP.bark, 56, (a, i) => toe(a) * Math.max(0, 1 - i / 5) + 0.02 * hills(a * 3, i * 0.7, 5))
    // Where a branch has been.
    const g = facing(atIn(f, [1.1, 6.6, 2.55]), dirIn(f, [0.4, 0.15, 1]))
    tube(s, [{ o: atIn(g, [0, 0, -0.6]), x: g.x, z: g.y, rx: 1, rz: 1 }, { o: atIn(g, [0, 0, 0.5]), x: g.x, z: g.y, rx: 0.72, rz: 0.72 }, { o: atIn(g, [0, 0.05, 1.5]), x: g.x, z: g.y, rx: 0.6, rz: 0.6 }], { c: BARK, stuff: ALP.bark, segs: 20, wave: (a) => 0.04 * Math.sin(a * 3) })
  } },
  wall: { x: 23, z: -15, far: 11, high: 6.5, solid: true, draw(s, f) {
    skin(s, 48, 24, (u, v) => {
      // Once round, a little narrower to the top.
      const a = u * 4, i = Math.min(Math.floor(a), 3), t = a - i, [x, z] = [[1 - 2 * t, 1], [-1, 1 - 2 * t], [-1 + 2 * t, -1], [1, -1 + 2 * t]][i]!, k = 1 - v * 0.05
      const w = hills(u * 23, v * 4, 21) * 0.13
      return atIn(f, [(x! * (6.4 + w)) * k, v * 7.6 - 0.3, z! * (1.9 + w) * k])
    }, STONE, ALP.wall)
    for (let i = 0; i < 6; i++) lump(s, within(f, at(-5.2 + i * 2.1, 7.5, 0.2 * (dice(i) - 0.5), dice(i + 2) * 6)), [1.3 + 0.35 * dice(i + 4), 0.6 + 0.25 * dice(i + 8), 1.75], i % 2 ? STONE : WARM, ALP.rock, i * 5 + 3, 0.16, 22)
  } },
  rock: { x: 38, z: -12, far: 11, high: 6, solid: true, draw(s, f) {
    lump(s, within(f, at(0, 2.2, 0, 0.4)), [5.6, 4.4, 4.4], STONE, ALP.rock, 3, 0.26, 52)
    lump(s, within(f, at(-5.4, 0.7, 2.6, 1.4)), [2, 1.5, 1.7], WARM, ALP.rock, 8, 0.24, 28)
    lump(s, within(f, at(-3.4, 0.3, 4.3, 2.4)), [0.8, 0.6, 0.7], STONE, ALP.rock, 15, 0.24, 20)
  } },
  beam: { x: -21, z: 2, far: 9, high: 4.6, solid: true, draw(s, f) {
    timber(s, within(f, at(0, 3, 0, 0.12)), [7.5, 1.65, 1.65], OLD, ALP.beam, 2)
    timber(s, within(f, at(1.4, 1.2, -4, -0.3)), [6, 1.2, 1.2], LARCH, ALP.beam, 12)
    for (const x of [-5, 5.2]) lump(s, within(f, at(x, 0.6, 0.1, x)), [1.5, 1.1, 1.9], STONE, ALP.rock, x + 30, 0.2, 24)
  } },
  cut: { x: -4, z: 0, far: 8, high: 5, solid: true, draw(s, f) {
    // Three logs, sawn yesterday; one has lain there for longer.
    for (const [x, y, r, k] of [[-2.25, 2.1, 2.2, 0], [2.3, 1.95, 2.05, 1], [0.1, 5.65, 2, 2]] as const) {
      const g = within(f, at(x, y, 0, 0, 0, k * 2.1)), o = (z: number): V3 => atIn(g, [0, 0, z]), wave = (a: number, i: number): number => 0.035 * Math.sin(a * 3 + k) + 0.02 * hills(a * 3 + k * 5, i, 8)
      tube(s, [-3.6, -2.4, -1.2, 0, 1.2, 2.4, 3.55].map((z) => ({ o: o(z), x: g.x, z: g.y, rx: r, rz: r })), { c: BARK, stuff: ALP.bark, segs: 40, wave, caps: false })
      tube(s, [3.55, 3.6].map((z) => ({ o: o(z), x: g.x, z: g.y, rx: r * (z > 3.55 ? 0.945 : 1), rz: r * (z > 3.55 ? 0.945 : 1) })), { c: k === 1 ? OLD : hex(0xc9a473), stuff: ALP.cut, segs: 40, wave })
    }
  } },
  flag: { x: 11, z: 3, far: 8, high: 1, solid: true, draw(s, f) {
    for (const [x, z, r, seed] of [[-3.6, -2.4, 2.7, 1], [2.3, -2.7, 2.9, 7], [-4.1, 3, 2.6, 12], [1.6, 3.1, 2.8, 19], [6.9, 0.6, 2.2, 23]] as const) slab(s, within(f, at(x, 0.32 + 0.05 * dice(seed), z, seed, 0.012 * (dice(seed + 1) - 0.5), 0.02)), r, 0.8, seed % 2 ? STONE : WARM, ALP.flag, seed)
    // What grows between them.
    skin(s, 40, 32, (u, v) => { const [x, z] = [(u - 0.5) * 17, (v - 0.5) * 14], e = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2; return atIn(f, [x, 0.13 + 0.14 * hills(x / 1.1, z / 1.1, 33) - 0.8 * Math.max(0, e - 0.72 + 0.12 * hills(x / 2, z / 2, 5)) * 3, z]) }, MOSS, ALP.moss)
  } },
  moss: { x: 24, z: 1, far: 7, high: 3, draw(s, f) {
    lump(s, within(f, at(0, 0.7, 0, 0.7)), [3.6, 1.7, 2.9], STONE, ALP.rock, 41, 0.2, 40)
    skin(s, 44, 24, (u, v) => {
      const a = u * Math.PI * 2, r = (1 - v) * (3.1 + 0.5 * Math.sin(a * 3 + 1) + 0.3 * Math.sin(a * 7)), [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 0.78], k = 1 - (1 - v) ** 3
      return atIn(f, [x, 1.25 + 1.15 * k + 0.22 * hills(x / 0.9, z / 0.9, 3) * k - 0.1 * r, z])
    }, MOSS, ALP.moss)
  } },
  soil: { x: 35, z: 3, far: 7, high: 2.4, draw(s, f) {
    // A mole has been here in the night.
    skin(s, 44, 26, (u, v) => {
      const a = u * Math.PI * 2, r = (1 - v) * (3.7 + 0.4 * Math.sin(a * 2)), [x, z] = [Math.cos(a) * r, Math.sin(a) * r], h = 2.5 * Math.exp(-((r / 1.9) ** 2)) - 0.15
      return atIn(f, [x, h + (0.2 * hills(x / 0.7, z / 0.7, 9) + 0.12 * hills(x / 0.33, z / 0.33, 10)) * Math.min(1, h * 2 + 0.2), z])
    }, EARTH, ALP.soil)
    for (let i = 0; i < 9; i++) { const a = i * 2.4, r = 2.4 + 1.6 * dice(i); lump(s, within(f, at(Math.cos(a) * r, 0.12, Math.sin(a) * r, i)), [0.22 + 0.22 * dice(i + 3), 0.18 + 0.15 * dice(i + 5), 0.24], EARTH, ALP.soil, i, 0.3, 12) }
  } },
  // The small ones lie on a long board on the other side of the path.
  brass: { x: -34, z: 27, far: 7, high: 5, draw(s, f) {
    // A cow's bell on its strap, from a beam as they hang in the hut.
    timber(s, within(f, at(0, 5.4, 0)), [2.6, 0.32, 0.32], OLD, ALP.beam, 4)
    for (const x of [-2.2, 2.2]) timber(s, { o: atIn(f, [x, 2.6, 0]), x: f.y, y: f.x, z: mul(f.z, -1) }, [2.7, 0.3, 0.3], OLD, ALP.beam, x)
    ring(s, { o: atIn(f, [0, 4.72, 0]), x: f.y, y: f.z, z: f.x }, 0.42, 0.07, IRON, ALP.iron)
    lathe(s, within(f, at(0, 1.2, 0, 0, 0, 0.06)), [[0, 1.12], [0.05, 1.22], [0.22, 1.16], [0.6, 0.98], [1.2, 0.86], [1.8, 0.8], [2.35, 0.7], [2.62, 0.48], [2.72, 0.2], [2.74, 0.01]], BRASS, ALP.brass, 48, (_, i) => (i === 2 || i === 5 ? 0.03 : 0))
    lathe(s, within(f, at(0, 0.75, 0, 0, 0, 0.1)), [[0, 0.01], [0.04, 0.2], [0.2, 0.27], [0.36, 0.2], [0.46, 0.07], [1.6, 0.06]], IRON, ALP.iron, 16)
  } },
  iron: { x: -27, z: 27, far: 6, high: 2, draw(s, f) {
    // A chain, and the shoe of a horse.
    for (let i = 0; i < 6; i++) ring(s, within(f, at(-2.1 + i * 0.86, 0.2 + (i % 2) * 0.12, 0.8 + 0.2 * Math.sin(i * 1.3), 0.25 * Math.sin(i * 2), 0, 0)), 0.3, 0.12, IRON, ALP.iron, 0.24)
    const g = within(f, at(0.4, 0.62, -1.1, 0.3, 1.1))
    skin(s, 12, 34, (u, v) => {
      const a = 0.9 + v * (Math.PI * 2 - 1.8), b = u * Math.PI * 2, w = 0.32 * (1 - 0.35 * Math.abs(v - 0.5) * 2), k = 1.15 + w * Math.sign(Math.cos(b)) * Math.abs(Math.cos(b)) ** 0.5, h = 0.13 * Math.sign(Math.sin(b)) * Math.abs(Math.sin(b)) ** 0.5
      return atIn(g, [Math.sin(a) * k * 0.92, h, Math.cos(a) * k * 1.08])
    }, IRON, ALP.iron)
  } },
  tin: { x: -19, z: 27.5, far: 11, high: 8, solid: true, draw(s, f) {
    lathe(s, f, [[0, 2.1], [0.05, 2.2], [0.35, 2.2], [0.4, 2.1], [2.2, 2.1], [2.26, 2.16], [2.36, 2.16], [2.42, 2.1], [4.6, 2.08], [5, 2], [5.6, 1.62], [6.1, 1.25], [6.5, 1.16], [6.9, 1.2], [6.95, 1.36], [7.1, 1.38], [7.15, 1.2], [7.5, 1.1], [7.7, 0.7], [7.75, 0.34], [8, 0.34], [8.05, 0.01]], TIN, ALP.tin, 48, (a, i) => (i > 3 && i < 9 ? 0.012 * hills(a * 2, i, 9) : 0))
    for (const k of [1, -1]) skin(s, 10, 16, (u, v) => { const a = v * Math.PI, b = u * Math.PI * 2, r = 0.72 + 0.12 * Math.cos(b); return atIn(f, [k * (1.5 + Math.sin(a) * r * 1.15), 5.5 + Math.cos(a) * r, 0.12 * Math.sin(b) * -k]) }, TIN, ALP.tin)
  } },
  straw: { x: -11, z: 27, far: 7, high: 3, draw(s, f) {
    tube(s, [-2.6, -1.6, -0.5, 0, 0.5, 1.6, 2.8].map((x, i) => ({ o: atIn(f, [x, 0.95 + [0.12, 0.05, 0, 0, 0, 0.08, 0.2][i]!, 0]), x: f.z, z: f.y, rx: [1.5, 1.25, 0.98, 0.9, 0.98, 1.3, 1.7][i]!, rz: [1.15, 1.02, 0.86, 0.8, 0.86, 1.05, 1.25][i]! })), { c: STRAW, stuff: ALP.straw, segs: 30, wave: (a, i) => 0.03 * Math.sin(a * 5 + i) })
    for (let i = 0; i < 90; i++) {
      const a = dice(i) * Math.PI * 2, r = 0.95 * Math.sqrt(dice(i + 200)), k = i % 2 ? 1 : -1, o = atIn(f, [k * 2.3, 0.98 + Math.sin(a) * r, Math.cos(a) * r * 1.3]), e = atIn(f, [k * (3 + 0.9 * dice(i + 400)), 1.05 + Math.sin(a) * r * 1.35, Math.cos(a) * r * 1.8])
      tube(s, [o, e].map((o, j) => ({ o, x: f.z, z: f.y, rx: 0.045 - j * 0.012, rz: 0.045 - j * 0.012 })), { c: STRAW, stuff: ALP.stalk, segs: 5 })
    }
    ring(s, { o: atIn(f, [0, 0.95, 0]), x: f.z, y: f.x, z: f.y }, 0.92, 0.1, ROPE, ALP.rope)
  } },
  rope: { x: -3, z: 27, far: 6, high: 2, draw(s, f) {
    // Coiled up and laid down by somebody who does it every evening.
    const n = 260
    skin(s, 12, n, (u, v) => {
      const t = v * 5.2, a = t * Math.PI * 2, k = t < 4.9 ? 1 : 1 + (t - 4.9) * 3, R = (1.75 + 0.14 * Math.sin(Math.floor(t) * 2.3)) * k, b = u * Math.PI * 2, y = 0.26 + Math.min(t, 4.9 - Math.max(0, (t - 4.9) * 14)) * 0.34, c = 0.24
      return atIn(f, [Math.cos(a) * (R + c * Math.cos(b)), Math.max(y, 0.24) + c * Math.sin(b), Math.sin(a) * (R + c * Math.cos(b))])
    }, ROPE, ALP.rope)
  } },
  petal: { x: 5, z: 27, far: 7.5, high: 7, draw(s, f) {
    // A poppy: four petals, thin as paper, and one sees the sun through them.
    const p = (v: number): V3 => atIn(f, [0.5 * Math.sin(v * 2.2), v * 5.6, 0.25 * v])
    tube(s, Array.from({ length: 12 }, (_, i) => ({ o: p(i / 11), x: f.x, z: f.z, rx: 0.13 - i * 0.004, rz: 0.13 - i * 0.004 })), { c: STALK, stuff: ALP.stalk, segs: 10 })
    for (let k = 0; k < 4; k++) {
      const g = within(f, { ...turned([0.4, 5.6, 0.25], (k * Math.PI) / 2 + 0.3, 0.12) }), low = k % 2 ? 0.1 : 0
      for (const back of [0, 1]) skin(s, 22, 14, (u0, v) => {
        const u = back ? 1 - u0 : u0, a = (u - 0.5) * 1.9, r = 0.15 + 2 * v * (1 - 0.22 * (Math.abs(u - 0.5) * 2) ** 3), rim = v ** 3 * 0.12 * hills(u * 7 + k * 5, 1, 3)
        return atIn(g, [Math.sin(a) * r, low + 0.95 * v ** 1.5 * (1 + 0.3 * Math.cos(a)) + rim - back * 0.012, Math.cos(a) * r * 0.92 + rim])
      }, (_, v) => (v < 0.2 ? hex(0x2a1016) : hex(0xc92f1c)), ALP.petal)
    }
    lathe(s, within(f, at(0.4, 5.6, 0.25)), [[0, 0.1], [0.12, 0.3], [0.45, 0.36], [0.62, 0.3], [0.68, 0.02]], hex(0x7a8a45), ALP.skin, 18, (a) => 0.05 * Math.cos(a * 9))
  } },
  leaf: { x: 12, z: 27.5, far: 7, high: 4, draw(s, f) {
    // Of a burdock, against the light, with the drops of the night on it.
    const mid = (v: number): V3 => [0, 0.4 + 4.4 * Math.sin(v * 1.35), -2.2 + 3.6 * v ** 1.8], half = (v: number): number => 1.9 * Math.sin(Math.PI * Math.min(1, v * 0.93 + 0.07) ** 0.72) ** 0.8
    const at_ = (u: number, v: number, off = 0): V3 => { const [x, y, z] = mid(v), k = (u - 0.5) * 2; return atIn(f, [x + k * half(v), y + 0.5 * Math.abs(k) ** 1.4 * half(v) * 0.5 + 0.07 * Math.sin(v * 24) * Math.abs(k) + off, z + 0.05 * Math.cos(v * 22) * k + off]) }
    for (const back of [0, 1]) skin(s, 24, 26, (u, v) => at_(back ? 1 - u : u, 0.02 + v * 0.97, back * -0.015), LEAF, ALP.leaf)
    tube(s, Array.from({ length: 12 }, (_, i) => ({ o: at_(0.5, i / 12, -0.03), x: f.x, z: f.y, rx: 0.16 - i * 0.011, rz: 0.13 - i * 0.009 })), { c: STALK, stuff: ALP.stalk, segs: 8 })
    for (let i = 0; i < 12; i++) { const [u, v, r] = [0.16 + 0.68 * dice(i + 5), 0.25 + 0.6 * dice(i + 50), 0.05 + 0.12 * dice(i + 90) ** 2], o = at_(u, v, r * 0.5); lump(s, { ...f, o }, [r, r * 0.8, r], WHITE, ALP.dew, i, 0, 14) }
  } },
  skin: { x: 19.5, z: 27, far: 7, high: 3.4, draw(s, f) {
    // A pumpkin, and what is left of its stalk.
    skin(s, 72, 26, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI, rib = 1 - 0.1 * Math.abs(Math.cos(a * 5)) ** 4 * Math.sin(t) ** 0.6, r = Math.sin(t) ** 0.82 * 2.35 * rib; return atIn(f, [Math.cos(a) * r, 1.5 - Math.cos(t) * 1.55 * (1 - 0.16 * Math.exp(-((Math.sin(t) * 3) ** 2))), Math.sin(a) * r]) }, hex(0xc8701e), ALP.skin)
    tube(s, [[0, 2.6, 0], [0.05, 3, 0], [0.22, 3.5, 0.05], [0.6, 3.85, 0.1]].map((p, i) => ({ o: atIn(f, p as unknown as V3), x: f.x, z: f.z, rx: [0.46, 0.27, 0.22, 0.26][i]!, rz: [0.46, 0.27, 0.22, 0.26][i]! })), { c: hex(0x8a8350), stuff: ALP.stalk, segs: 15, wave: (a) => 0.14 * Math.cos(a * 5) })
  } },
  shell: { x: 26, z: 27, far: 4.5, high: 1.6, draw(s, f) {
    // A snail's house, larger than life; an egg beside it.
    skin(s, 20, 90, (u, v) => {
      const a = v * Math.PI * 2 * 2.8, k = 0.09 + 0.91 * v ** 2.1, b = u * Math.PI * 2, R = 0.62 * k, r = 0.44 * k
      return atIn(f, [-Math.cos(a) * (R + r * Math.cos(b)) - 0.2, 0.96 + Math.sin(a) * (R + r * Math.cos(b)), 0.5 * (1 - k) + r * Math.sin(b)])
    }, (u, v) => (Math.abs(u - 0.02) < 0.06 || Math.abs(u - 0.25) < 0.05 ? hex(0x6e4526) : v > 0.985 ? hex(0x2a1a10) : hex(0xc8a067)), ALP.shell)
    skin(s, 30, 20, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI, r = Math.sin(t) * (0.38 + 0.05 * Math.cos(t)); return atIn(f, [1.5 - Math.cos(t) * 0.5, 0.4 + Math.cos(a) * r, 0.5 - Math.sin(a) * r]) }, hex(0xe3c7a4), ALP.shell)
  } },
  clay: { x: 32, z: 27, far: 6, high: 3, draw(s, f) {
    lathe(s, f, [[0, 1], [0.05, 1.08], [2.1, 1.5], [2.15, 1.66], [2.75, 1.74], [2.8, 1.7], [2.8, 1.56], [2.5, 1.5], [1.9, 1.36]], CLAY, ALP.clay, 44)
    skin(s, 30, 6, (u, v) => { const a = u * Math.PI * 2, r = 1.42 * (1 - v); return atIn(f, [Math.cos(a) * r, 2.3 + 0.12 * hills(Math.cos(a) * r * 2, Math.sin(a) * r * 2, 4), Math.sin(a) * r]) }, EARTH, ALP.soil)
    // One that has broken lies before it.
    skin(s, 14, 6, (u, v) => { const a = 0.4 + u * 1.5, r = 1.3 + v * 0.35; return atIn(f, [Math.cos(a) * r * 0.8, 0.12 + 0.35 * Math.sin(u * Math.PI) + v * 0.1, 0.5 + Math.sin(a) * r]) }, CLAY, ALP.clay)
  } },
  horn: { x: 38, z: 27, far: 6, high: 3, draw(s, f) {
    skin(s, 22, 30, (u, v) => {
      const a = v * 1.9, b = u * Math.PI * 2, r = 0.6 * (1 - v) ** 0.75 + 0.02, k = 2.6 + r * Math.cos(b)
      return atIn(f, [-2 + 3.4 * Math.sin(a) - (k - 2.6) * Math.sin(a), 0.62 + 2.1 * (1 - Math.cos(a)) + (k - 2.6) * Math.cos(a), 0.5 * v + r * 0.93 * Math.sin(b)])
    }, (_, v) => (v > 0.8 ? hex(0x4a3a2c) : HORN), ALP.horn)
    lump(s, within(f, at(-0.4, 0.55, 1.7)), [0.55, 0.55, 0.55], hex(0x2a170d), ALP.eye, 1, 0, 28)
  } },
  wool: { x: -31, z: 35, far: 6, high: 3, draw(s, f) {
    skin(s, 44, 26, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI, r = 1.35 * (1 + 0.012 * Math.sin(a * 22 + t * 9)); return atIn(f, [Math.sin(t) * Math.cos(a) * r, 1.32 - Math.cos(t) * r, Math.sin(t) * Math.sin(a) * r]) }, hex(0xb8473a), ALP.wool)
    // A fleece, rolled up as it came off the sheep.
    skin(s, 46, 26, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI, x = Math.sin(t) * Math.cos(a), y = -Math.cos(t), z = Math.sin(t) * Math.sin(a), k = 1 + 0.16 * hills(x * 2.3 + 5, z * 2.3 + y, 6) + 0.08 * hills(x * 5, z * 5 + y * 4, 7); return atIn(f, [3 + x * 1.7 * k, 1 + Math.max(y, -0.8) * 1.15 * k, 0.3 + z * 1.35 * k]) }, WHITE, ALP.wool)
  } },
  hide: { x: -21, z: 35, far: 7, high: 3, draw(s, f) {
    // The back of an ox, as he sees it when he rolls by.
    skin(s, 40, 22, (u, v) => { const a = u * Math.PI * 2, t = v * Math.PI; return atIn(f, [-Math.cos(t) * 3.4, 1.1 + Math.cos(a) * Math.sin(t) ** 0.7 * 1.9, -Math.sin(a) * Math.sin(t) ** 0.7 * 1.7]) }, (u) => (Math.abs(u) < 0.07 || Math.abs(u - 1) < 0.07 ? hex(0xd8c6a6) : HIDE), ALP.hide)
  } },
  fur: { x: -11, z: 35, far: 6, high: 2, draw(s, f) {
    tube(s, Array.from({ length: 22 }, (_, i) => { const u = i / 21, a = u * 2.4; return { o: atIn(f, [-2.2 + 4 * u, 0.55 + 0.1 * Math.sin(a * 2), 1.1 * Math.sin(a)]), x: f.y, z: f.z, rx: 0.52 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)) ** 0.5, rz: 0.52 * Math.sin(Math.PI * Math.min(1, u * 0.86 + 0.1)) ** 0.5 } }), { c: hex(0xb06a30), stuff: ALP.fur, segs: 22 })
  } },
  feather: { x: -2, z: 35, far: 5.5, high: 1.6, draw(s, f) {
    const mid = (v: number): V3 => [-2 + 4 * v, 0.25 + 0.75 * Math.sin(v * 2.3), 0.3 * Math.sin(v * 3)], wide = (v: number): number => (v < 0.18 ? 0.02 : 0.66 * Math.sin(Math.PI * Math.min(1, ((v - 0.18) / 0.82) * 0.93 + 0.05)) ** 0.6)
    // One vane from side to side, once from above and once from below; its barbs run out to the tip.
    for (const back of [0, 1]) skin(s, 20, 44, (u0, v) => { const u = (back ? 1 - u0 : u0) * 2 - 1, [x, y, z] = mid(v); return atIn(f, [x - Math.abs(u) * wide(v) * 0.5, y + 0.14 * u * u - back * 0.012, z - u * wide(v)]) }, (_, v) => (v > 0.82 || Math.abs(v - 0.55) < 0.05 ? hex(0x3b2c22) : hex(0xb98a58)), ALP.feather)
    tube(s, Array.from({ length: 20 }, (_, i) => { const u = i / 19; return { o: atIn(f, mid(u)), x: f.y, z: f.z, rx: 0.075 * (1 - u) + 0.012, rz: 0.075 * (1 - u) + 0.012 } }), { c: hex(0xe6d9bf), stuff: ALP.horn, segs: 8 })
  } },
  snow: { x: 8, z: 35, far: 7, high: 2, draw(s, f) {
    skin(s, 40, 14, (u, v) => { const a = u * Math.PI * 2, r = (1 - v) * (3.4 + 0.6 * Math.sin(a * 3) + 0.25 * Math.sin(a * 8)), [x, z] = [Math.cos(a) * r, Math.sin(a) * r * 0.7]; return atIn(f, [x, -0.1 + 1.1 * (1 - (1 - v) ** 5) + 0.16 * hills(x, z, 5) * Math.min(1, v * 4), z]) }, SNOW, ALP.snow)
    for (let i = 0; i < 5; i++) lathe(s, within(f, at(4.4 + i * 0.75, 0, 0.3 * Math.sin(i * 2))), [[0, 0.32], [0.3, 0.3], [1 + dice(i), 0.17], [1.8 + dice(i) * 1.4, 0.02]], SNOW, ALP.ice, 14, (a, j) => 0.1 * hills(a * 2, j + i * 3, 4))
  } },
  glow: { x: 20, z: 35, far: 6, high: 4, draw(s, f) {
    // A lantern: tin, four panes, a flame.
    for (const y of [0.1, 3]) timber(s, within(f, at(0, y, 0)), [1.05, 0.1, 1.05], IRON, ALP.iron, y, 0.005)
    for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]] as const) tube(s, [0.1, 3].map((y) => ({ o: atIn(f, [x * 0.92, y, z * 0.92]), x: f.x, z: f.z, rx: 0.07, rz: 0.07 })), { c: IRON, stuff: ALP.iron, segs: 8 })
    lathe(s, within(f, at(0, 3.1, 0)), [[0, 1.15], [0.6, 0.45], [0.9, 0.4], [1, 0.1]], IRON, ALP.tin, 24)
    lathe(s, within(f, at(0, 0.2, 0)), [[0, 0.4], [1.1, 0.4], [1.14, 0.3], [1.1, 0.02]], hex(0xe9e0c6), ALP.skin, 20)
    lathe(s, within(f, at(0, 1.3, 0)), [[0, 0.02], [0.12, 0.13], [0.3, 0.15], [0.55, 0.08], [0.8, 0.01]], hex(0xffc766), ALP.glow, 12)
  } },
}
function within(f: Frame, g: Frame): Frame { return { o: atIn(f, g.o), x: dirIn(f, g.x), y: dirIn(f, g.y), z: dirIn(f, g.z) } }

/** What is there many times is a Prop: a fence behind it all. */
const post: Prop = {
  id: 'alp.post', solid: true, floor: 'wood',
  draw: (s) => timber(s, { o: [0, 3.6, 0], x: [0, 1, 0], y: [1, 0, 0], z: [0, 0, -1] }, [4.4, 0.62, 0.56], OLD, ALP.beam, 3, 0.05),
}
const rail: Prop = { id: 'alp.rail', solid: true, floor: 'wood', draw: (s) => timber(s, WORLD, [4.9, 0.34, 0.2], OLD, ALP.board, 8, 0.05) }

// ---- where they lie

const table: Place = {
  id: 'table', file: 'table', x: 0, z: 0, rx: 60, rz: 44,
  // One wants to see what lies here.
  flora: [mown(0, 2, 54, 40), nothing(0, 27.2, 46, 3.4), nothing(0, 35, 46, 3.4), nothing(0, -9, 46, 14)],
  *build(site: Site) {
    for (const [name, { x, z, far, draw, solid }] of Object.entries(SAMPLES)) {
      site.draw((s) => draw(s, { ...WORLD, o: [x, site.land(x, z) + (z > 22 ? 0.22 : 0), z] }), { solid: solid || undefined, floor: 'stone', seen: 400 })
      site.spot(name, x, z + far, Math.PI / 2)
      yield
    }
    // The board the small ones lie on.
    for (const z of [27.2, 35]) for (let i = 0; i < 5; i++) site.draw((s) => {
      const x = -36 + i * 18.4, y = site.land(x, z)
      timber(s, { ...WORLD, o: [x, y - 0.02, z + 0.15 * dice(i + z)] }, [9.15, 0.24, 3.1], OLD, ALP.board, i * 3 + z, 0.008)
    }, { solid: true, floor: 'wood', seen: 400 })
    for (let i = 0; i < 11; i++) {
      const x = -46 + i * 9.4 + dice(i), z = -29 - 2 * Math.sin(i * 0.6), next = -29 - 2 * Math.sin((i + 1) * 0.6)
      site.put(post, x, z, { yaw: dice(i + 5) * 6 })
      if (i < 10) for (const y of [3.4, 6.3]) site.put(rail, x + 4.7, (z + next) / 2 + 0.7, { y: y + 0.4 * dice(i + y) - 0.2, yaw: Math.atan2(z - next, 9.4) })
    }
    site.spot('view', 4, 13, Math.PI)
  },
}
const earth: Paint = { floor: 'dirt', tint: [0.62, 0.5, 0.38] }
export const samples: MapDef = {
  id: 'alp.samples', half: 96, sea: null, weather: alp.weather, places: [table], flora, lays: axes,
  land: (x, z) => 20 + 0.5 * hills(x / 21, z / 21, 3) + Math.max(0, -z - 24) * 0.16 + Math.max(0, z - 41) * -0.12 + Math.max(0, Math.abs(x) - 52) * 0.1,
  paint(x, z) {
    const w = hills(x / 7, z / 7, 4)
    // Rock that comes through the turf, and gravel as by the brook.
    if (Math.hypot((x + 44) / 9, (z - 4) / 12) < 1 + 0.3 * w) return { floor: 'stone', tint: [0.56, 0.55, 0.55] }
    if (Math.hypot((x - 47) / 9, (z - 18) / 14) < 1 + 0.3 * w) return { floor: 'stone', tint: [0.66, 0.6, 0.52] }
    return z > -24 + 2 * w && z < 7 + 2 * w && Math.abs(x) < 47 + 2 * w ? earth : { floor: 'grass', tint: w > 0 ? [0.36, 0.56, 0.2] : [0.44, 0.62, 0.22] }
  },
  roads: [{ id: 'table.path', wide: 9, paint: earth, points: [[-62, 14], [-30, 12], [0, 14], [30, 12], [62, 15]] }],
  start: { at: [4, 20.5, 13], yaw: Math.PI },
}

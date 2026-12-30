import { clamp, hex, lerp, mix3, smooth, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, any, blot, drawnAlong, lamina, moved, net, paint, ring, rounded, smoothLine, TAU, tone, turnedOut, worn, type P2 } from './form'
import { small } from './made'

// Small wood: a clothes peg that hung outside for some winters, and two matches.

/** Wood whose grain runs along x: long streaks, silver where the rain was, a little warm where it was not. */
export const grained = (light: RGB, dark: RGB, seed: number, silver = 0) => {
  const wear = worn(light, { under: tone(light, 1.2), rubbed: 0.6, dirt: tone(dark, 0.6), dirty: 0.9, blots: 0.06, size: 0.3, seed, dust: 0.06 })
  return (p: V3, n: V3, deep: number): RGB => {
    const q: V3 = [p[0] * 0.09, p[1], p[2]], c = mix3(wear(p, n, deep), dark, 0.55 * smooth((blot(q, 0.035, seed) - 0.5) / 0.3))
    return mix3(c, [0.56, 0.53, 0.48], silver * smooth((blot(p, 0.3, seed + 4) - 0.3) / 0.4))
  }
}

/** Half of a peg seen from its side, the half above the middle; its jaws are at +x. */
const halfPeg = (far: boolean): P2[] => {
  // A round bite out of its inner edge, from right to left.
  const bite = (x: number, r: number, y: number): P2[] => (far ? [] : Array.from({ length: 6 }, (_, i) => [x - Math.cos(i / 5 * Math.PI) * r, y + Math.sin(i / 5 * Math.PI) * r * 0.9] as const))
  return [[-0.6, 0.1], ...bite(0.03, 0.052, 0.012), ...bite(0.19, 0.026, 0.008), [0.28, 0.008], ...bite(0.405, 0.052, 0.008), [0.59, 0.014], [0.605, 0.03],
    [0.598, 0.072], [0.5, 0.112], [0.36, 0.128], ...(far ? [] : [[0.085, 0.13], [0.07, 0.114], [-0.002, 0.114], [-0.018, 0.131]] as P2[]), [-0.2, 0.146], [-0.42, 0.168], [-0.58, 0.18], [-0.605, 0.165]]
}
/** How far out half a peg goes, and how far in, at x. */
const between = (x: number, way: readonly P2[]): number => {
  const i = Math.max(1, way.findIndex(([to]) => to >= x)), [ax, ay] = way[i - 1]!, [bx, by] = way[i]!
  return lerp(ay, by, clamp((x - ax) / (bx - ax)))
}
const outer = (x: number) => between(x, [[-0.6, 0.181], [-0.42, 0.168], [-0.2, 0.146], [-0.02, 0.131], [0.1, 0.13], [0.36, 0.128], [0.5, 0.112], [0.61, 0.08]])
const inner = (x: number) => between(x, [[-0.6, 0.1], [-0.05, 0.02], [0, 0.062], [0.45, 0.062], [0.48, 0.012], [0.61, 0.012]])
/** What makes it wood: the fibres stand out grey where the rain has washed the soft wood away between them, and run round a knot. */
function fibres(s: Sink, side: number, high: number, foot: number, far: boolean): void {
  const lift = far ? 0.006 : 0.0025, knot = -0.31
  const streak = (i: number, from: number, to: number, wide: number, at: (x: number, v: number) => V3, out: boolean): void => {
    const f = net(far ? 1 : 4, 1, (u, v) => at(lerp(from, to, u), (v - 0.5) * wide * (far ? 1 : 0.25 + 0.75 * Math.sin(u * Math.PI) ** 0.6)))
    paint(s, out ? f : turnedOut(f), any(i, 40) > 0.72 ? hex(0xc4ae8b) : tone(hex(0x6a5138), 0.8 + 0.4 * any(i, 41)))
  }
  for (let i = 0; i < (far ? 4 : 8); i++) {
    const r = (k: number) => any(i + (side > 0 ? 50 : 0), k), lane = far ? (i + 0.7) / 4.4 : (i % 5 + 0.35 + 0.4 * r(1)) / 5, first = i < 5
    // Above, along the grain.
    const from = far ? -0.56 : first ? -0.585 + 0.12 * r(2) : 0.02 + 0.2 * r(2), to = far ? 0.55 : from + (first ? 0.42 : 0.2) + 0.25 * r(3)
    streak(i, from, Math.min(0.585, to), (far ? 0.011 : 0.005) + 0.006 * r(4), (x, w) => [x, foot + high + lift, -side * lerp(inner(x) + 0.012, outer(x) - 0.016, lane) - w], true)
  }
  for (let i = 0; i < (far ? 3 : 8); i++) {
    const r = (k: number) => any(i + (side > 0 ? 70 : 20), k), y = foot + high * (far ? (i + 0.6) / 3.3 : 0.13 + 0.74 * ((i % 4) + 0.3 + 0.5 * r(1)) / 4), handle = i < 4
    const from = far || handle ? -0.59 + (far ? 0 : 0.1 * r(2)) : 0.1 + 0.08 * r(2), to = far ? -0.03 : handle ? -0.04 - 0.12 * r(3) : 0.38 + 0.16 * r(3), aside = side > 0 && !far ? (y > foot + high * 0.5 ? 0.02 : -0.02) : 0
    streak(i + 20, from, to, (far ? 0.012 : 0.006) + 0.006 * r(4), (x, w) => [x, y + aside * Math.exp(-(((x - knot) / 0.05) ** 2)) - side * w, -side * (outer(x) + lift)], true)
  }
  if (side > 0 && !far) for (const [r, c] of [[0.021, 0x5a3f28], [0.011, 0x3b2819]] as const) {
    paint(s, turnedOut(net(9, 1, (u, v) => {
      const x = knot + Math.sin(u * TAU) * r * 1.5 * (1 - v)
      return [x, foot + high * 0.5 + Math.cos(u * TAU) * r * (1 - v), -outer(x) - lift * (r > 0.02 ? 1.3 : 2)]
    }, { round: true })), hex(c))
  }
}
function peg(s: Sink, far: boolean): void {
  const HIGH = 0.17, FOOT = 0.022
  for (const side of [1, -1]) {
    const line = halfPeg(far).map(([x, y]) => [x, y * side] as const)
    const c = grained(hex(0xa89172), hex(0x7d684c), side + 2, 0.75)
    paint(s, moved(lamina(line, { thick: HIGH, soft: far ? 0 : 0.012, steps: far ? 1 : 2 }), ([x, y, z]) => [x, y + HIGH / 2 + FOOT, z]),
      (p, n, deep) => mix3(c(p, n, deep), hex(0x5b4530), Math.abs(n[0]) > 0.8 ? 0.45 : 0), { stuff: STUFF.matt, soft: 35 })
    fibres(s, side, HIGH, FOOT, far)
  }
  const wire = worn(hex(0x6e6660), { under: hex(0x9a948b), dirt: hex(0x6b3a1f), dirty: 1.2, blots: 0.2, size: 0.05, dust: 0.04 }), top = HIGH + FOOT + 0.014
  if (far) {
    paint(s, drawnAlong([[0.034, 0, 0.134], [0.034, top, 0.134], [0.034, top, -0.134], [0.034, 0, -0.134]], ring(0.02, 4)), wire, { stuff: STUFF.metal, soft: 80 })
    return
  }
  // The spring: three turns in the middle, and an arm out of each end that lies over the wood and hooks round it.
  const turns = 3.5, n = 30, coil = Array.from({ length: n + 1 }, (_, i): V3 => {
    const a = (i / n) * turns * TAU + Math.PI / 2
    return [0.03 + Math.cos(a) * 0.043, 0.014 + (i / n) * (top - 0.014), Math.sin(a) * 0.043]
  })
  const hook = (y: number, down: number, z: number): V3[] => smoothLine([[0.032, y, z * 0.06], [0.033, y + down * 0.002, z * 0.1], [0.034, y, z * 0.122], [0.034, y - down * 0.016, z * 0.134], [0.034, y - down * 0.05, z * 0.134], [0.034, y - down * 0.13, z * 0.134]], 8)
  const line = [...hook(0.014, -1, 1).reverse(), ...coil.slice(2, -2), ...hook(top, 1, -1)]
  paint(s, drawnAlong(line, ring(0.0135, 5), { open: true }), wire, { stuff: STUFF.metal, soft: 80 })
}
export const clothesPeg = small('clothesPeg', [1.2, 0.225, 0.37], peg, { floor: 'wood' })

/** A match: a square stick, a drop of red on it. Burnt: thin, black, bent up, ash where the flame stopped. */
function match(s: Sink, far: boolean, burnt: boolean): void {
  const n = far ? 3 : 18, stop = 0.02, lit = (x: number) => (burnt ? smooth((x - stop + 0.03 * Math.sin(x * 90)) / 0.05) : 0)
  const mid = (x: number): V3 => {
    const k = burnt ? Math.max(0, x - stop) : 0
    return [x - k * k * 0.35, 0.024 + k * k * 1.15, 0.0 + k * k * 0.5]
  }
  const line = Array.from({ length: n + 1 }, (_, i) => mid(-0.375 + (i / n) * 0.7))
  const stick = drawnAlong(line, rounded(0.023, 0.022, 0.006, far ? 0 : 1), { size: (u) => 1 - 0.32 * lit(-0.375 + u * 0.7) * (0.8 + 0.4 * blot([u * 0.7, 0, 0], 0.05, 3)) })
  const wood = grained(hex(0xc49a63), hex(0x8d683c), 5), coal = worn(hex(0x231e1d), { under: hex(0x67615c), rubbed: 1.2, blots: 0.4, size: 0.04, dust: 0 })
  // Snapped off by hand at its other end.
  const torn = moved(stick, (p) => (p[0] < -0.37 ? [p[0] + 0.03 * (blot(p, 0.012, 2) - 0.6), p[1], p[2]] : p))
  paint(s, torn, (p, q, deep) => {
    const k = lit(p[0]), ash = burnt ? Math.exp(-(((p[0] - stop - 0.035) / 0.02) ** 2)) : 0, scorch = burnt ? 0.6 * smooth((p[0] - stop + 0.1) / 0.1) : 0
    return mix3(mix3(mix3(wood(p, q, deep), hex(0x5d3a20), scorch * (1 - k)), coal(p, q, deep), k), hex(0xa39c92), 0.6 * ash)
  }, { stuff: STUFF.matt, soft: 35 })
  // The head was dipped: a drop, thicker towards its end.
  const size = burnt ? 0.8 : 1, nose = mid(0.315), a = burnt ? 0.62 : 0
  const drop = net(about(far, 14, 5), far ? 3 : 8, (u, v) => {
    const t = v * Math.PI, r = Math.sin(t) ** 0.8 * (0.039 + 0.007 * Math.cos(t)) * size, x = 0.07 * Math.cos(t) * size
    const p: V3 = [x, Math.sin(u * TAU) * r, -Math.cos(u * TAU) * r], k = 1 + (burnt ? 0.55 : 0.12) * (blot(p, burnt ? 0.02 : 0.03, 7) - 0.5)
    return [nose[0] + (p[0] * Math.cos(a) - p[1] * k * Math.sin(a)), Math.max(burnt ? 0 : 0.001, nose[1] + 0.017 * +!burnt + p[0] * Math.sin(a) + p[1] * k * Math.cos(a)), nose[2] + p[2] * k + p[0] * 0.3 * a]
  }, { round: true })
  const red = hex(0x9c2f24)
  paint(s, turnedOut(drop), burnt ? coal : worn(red, { under: hex(0xb85a42), rubbed: 0.8, dirt: hex(0x3d1512), blots: 0.25, size: 0.03, dust: 0.08 }), { soft: burnt ? 45 : 70 })
}
export const matchStick = small('match', [0.77, 0.085, 0.085], (s, far) => match(s, far, false), { floor: 'wood' })
export const burntMatch = small('burntMatch', [0.72, 0.22, 0.14], (s, far) => match(s, far, true), { floor: 'wood' })

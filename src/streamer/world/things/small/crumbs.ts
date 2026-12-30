import { clamp, hex, mix3, smooth, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUDS, STUFF } from '../../types'
import { inset } from '../../places/plate/shape'
import { about, any, blot, finer, joined, lamina, moved, net, paint, pitted, placed, TAU, turnedOut, welded, worn, type Form, type P2, type Pit } from './form'
import { small } from './made'

// What he had for dinner.

const baked = hex(0xb98548), brown = hex(0x74431f), inside = hex(0xd9bd86)
/** A lump of anything: no two alike, and it lies on what is flat of it. */
function lump(seed: number, size: V3, rough: number, n = 9, m = 6): Form {
  return moved(net(n, m, (u, v) => [Math.sin(v * Math.PI) * Math.sin(u * TAU), -Math.cos(v * Math.PI), Math.sin(v * Math.PI) * Math.cos(u * TAU)], { round: true }), (p) => {
    // Broken, not rolled: some of its sides are planes.
    let k = 1 + rough * (blot(p, 0.55, seed) - 0.5) * 1.5
    for (let i = 0; i < 5; i++) {
      const a = blot([seed * 3 + i, i, 1], 0.7, seed) * 9, b = blot([i, seed, 2], 0.7, seed + 1) * 2 - 1, d = p[0] * Math.cos(a) * 0.8 + p[1] * b + p[2] * Math.sin(a) * 0.8
      if (d * k > 0.66) k = 0.66 / d
    }
    return [p[0] * k * size[0], Math.max(-0.62, p[1] * k) * size[1] + size[1] * 0.62, p[2] * k * size[2]]
  })
}
const crumbly = (seed: number) => {
  const crust = worn(baked, { under: inside, rubbed: 0.7, dirt: brown, dirty: 1, blots: 0.3, size: 0.05, seed, dust: 0 })
  return (p: V3, n: V3, deep: number): RGB => mix3(crust(p, n, deep), inside, 0.5 * smooth((blot(p, 0.06, seed + 5) - 0.5) / 0.2))
}
const yellow = worn(hex(0xd99a26), { under: hex(0xf0c560), rubbed: 0.9, dirt: hex(0x8f5312), dirty: 0.9, blots: 0.12, size: 0.09, dust: 0.05 })

/** Where the oven has pricked it, a finger apart. */
const PRICKS: readonly P2[] = [[-0.27, 0.2], [-0.03, 0.19], [-0.27, -0.03], [-0.03, -0.03], [0.21, -0.04], [-0.27, -0.24], [-0.03, -0.24], [0.21, -0.24]]
const CRACKER = 0.056
/** A corner of a cracker: pale, pricked, puffed up between the pricks and brown on top of that, perforated along the two sides it still has, and in layers where it broke. */
function cracker(s: Sink, far: boolean): void {
  const T = CRACKER, teeth = (n: number, at: (t: number, out: number) => P2): P2[] => Array.from({ length: n }, (_, i) => at((i + 0.5) / n, i % 2 ? 0.007 : -0.007))
  const line: P2[] = far ? [[-0.41, -0.35], [0.42, -0.34], [0.34, -0.08], [0.24, 0.02], [0.16, 0.18], [0, 0.31], [-0.39, 0.35]]
    : [...teeth(17, (t, out) => [-0.41 + t * 0.82, -0.35 + out]), [0.42, -0.31], [0.375, -0.24], [0.39, -0.17], [0.34, -0.13], [0.35, -0.06], [0.29, -0.02], [0.27, 0.05], [0.205, 0.08], [0.2, 0.15], [0.12, 0.17], [0.09, 0.25], [0.03, 0.26], [-0.02, 0.31], [-0.1, 0.305], [-0.15, 0.35], [-0.24, 0.335], [-0.33, 0.36],
      ...teeth(14, (t, out) => [-0.41 + out, 0.35 - t * 0.7])]
  const near = (p: V3) => Math.min(...PRICKS.map(([x, z]) => Math.hypot(p[0] - x, p[2] + z)))
  const puff = (p: V3) => smooth((near(p) - 0.03) / 0.1) * (0.35 + 0.65 * blot([p[0], 0, p[2]], 0.17, 6)) * smooth((0.42 - Math.abs(p[0])) / 0.07) * smooth((0.36 - Math.abs(p[2])) / 0.07)
  const up = (p: V3): V3 => [p[0], p[1] + 0.026 * puff(p) * clamp(p[1] / T), p[2]]
  const broken = (p: V3) => p[0] - p[2] > 0.12 && p[0] > -0.36 && p[2] < 0.32
  const dough = worn(hex(0xdcbd8a), { under: hex(0xeddab4), rubbed: 0.4, dirt: hex(0xb88a4e), dirty: 0.3, blots: 0.07, size: 0.16, dust: 0 })
  const top = (p: V3, n: V3, deep: number): RGB => {
    const hot = smooth((puff(p) - 0.42) / 0.4), rim = broken(p) ? 0 : smooth((Math.max(-p[0] - 0.35, p[2] - 0.29) + 0.02) / 0.08)
    return mix3(dough(p, n, deep), hex(0xa9682c), clamp(0.62 * hot + 0.4 * rim))
  }
  const [face, pits] = pitted(line, T, PRICKS.map((at) => ({ at, r: far ? 0.025 : 0.022, deep: 0.03, n: far ? 4 : 7, rows: 1 })))
  paint(s, moved(finer(welded(face), far ? 0.6 : 0.15), up), top, { soft: 70 })
  paint(s, pits, hex(0x6e4320), { soft: 70 })
  // Its edge: three thin sheets, one over the other. Where it broke they have come apart.
  const rows = far ? [T, 0] : [T, T * 0.72, T * 0.66, T * 0.4, T * 0.34, 0.002], n = line.length
  paint(s, turnedOut(net(n, rows.length - 1, (u, v) => {
    const i = Math.round(u * n) % n, k = Math.round(v * (rows.length - 1)), [x, z] = line[i]!, p: V3 = [x, rows[k]!, -z], in_ = far ? 0 : ((k === 2 || k === 4 ? 0.012 : 0) + (broken(p) ? 0.016 * any(i, k >> 1) : 0)) / Math.hypot(x, z)
    return [x * (1 - in_), rows[k]!, -z * (1 - in_)]
  }, { round: true })), (p, n_, deep) => (broken(p) ? mix3(hex(0xf0dfbd), hex(0xc99c60), 0.55 * blot(p, 0.02, 3)) : mix3(dough(p, n_, deep), hex(0xa9682c), 0.35)), { soft: 45 })
  // Salt. It lies where it fell, half in the dough.
  const grains = far ? 7 : 15
  for (let i = 0; i < grains; i++) {
    const r = (k: number) => any(i, k + 20), p: V3 = [-0.37 + 0.72 * r(1), T, 0.32 - 0.64 * r(2)], k = 0.0085 + 0.007 * r(3)
    if (p[0] - p[2] > 0.06 || near(p) < 0.035) continue
    const y = up(p)[1]
    if (far) paint(s, moved(lamina([[-k, -k], [k, -k], [k, k], [-k, k]], { thick: 0.012 }), (q) => [q[0] * 1.3 + p[0], q[1] + y, q[2] * 1.3 + p[2]]), hex(0xe9e4d6))
    else paint(s, placed(lamina([[-k, -k], [k, -k], [k, k], [-k, k]], { thick: k * 1.7 }), turned([p[0], y + k * 0.35, p[2]], r(4) * 6, r(5) * 0.5 - 0.25, r(6) * 0.5 - 0.25)), hex(0xe9e4d6), { stuff: STUFF.gloss })
  }
}
export const crackerCorner = small('cracker', [0.84, 0.08, 0.72], cracker, { floor: 'dirt' })

/** So many crumbs of all sizes, each lying where `at` says. */
const strewn = (many: number, at: (i: number) => P2) => (s: Sink, far: boolean): void => {
  for (let i = 0; i < many; i++) {
    const r = (k: number) => blot([i * 3.9, k * 5.7, 8.1], 0.8, k), k = 0.022 + 0.062 * r(2) ** 2 * (i < 5 ? 1.3 : 0.7), cheese = i % 5 === 2, [x, z] = at(i)
    const form = lump(i + 2, [k * (0.8 + r(3)), k * (0.6 + 0.5 * r(4)), k * (0.8 + r(5))], 0.5, far ? 4 : i < 5 ? 9 : 7, far ? 2 : i < 5 ? 6 : 4)
    paint(s, placed(form, turned([x, 0, z], i * 2.4)), cheese ? yellow : crumbly(i), { soft: 28 })
  }
}
/** A dozen, as they fall from a chin. */
export const crumbs = small('crumbs', [0.9, 0.11, 0.7], strewn(14, (i) => {
  const a = i * 2.4, d = 0.05 + 0.4 * Math.sqrt(i / 14)
  return [Math.cos(a) * d * 1.05, Math.sin(a) * d * 0.8]
}), { floor: 'dirt' })
/** For the toy plate: what fell between the studs one does not see, and these lie on top of seven of them, the first in the middle. Unturned, or they hang over the gaps. */
const HELD: readonly P2[] = [[0, 0], [1, 0], [0, 1], [-1, 0], [0, -1], [1, 1], [-1, 1]]
export const crumbsOnStuds = small('crumbsOnStuds', [1.2, 0.11, 1.2], strewn(14, (i) => {
  const [u, v] = HELD[i % 7]!, a = i * 2.1
  return [u * STUDS.apart + Math.cos(a) * 0.075, v * STUDS.apart + Math.sin(a) * 0.075]
}), { floor: 'dirt' })

/** Where on the wheel a point's colour is taken from, as STUFF.cheese wants it: plain curd, or the inside of one of its holes, dark on the side that lies in its own shade. */
const curd = (p: V3): RGB => [-0.04 + 0.24 * (blot(p, 0.11, 2) - 0.5), -0.47 + 0.24 * (blot(p, 0.11, 5) - 0.5), 0]
const hollow = (x: number, z: number): RGB => [0.2 + 0.17 * x, 0.085 - 0.17 * z, 0]
/** Off his own wheel: a piece with the rind still on it, and round it the marks of three bites. */
export const cheeseCrumb = small('cheeseCrumb', [0.46, 0.215, 0.4], (s, far) => {
  const TALL = 0.21, R = 0.62, m = far ? 3 : 13
  // The rind is a bow of the wheel; from its two ends the bites run together in a point.
  const bow = (r: number, n = far ? 3 : 9): P2[] => Array.from({ length: n + 1 }, (_, i) => {
    const a = 0.29 - (i / n) * 0.58
    return [0.4 - Math.cos(a) * r, Math.sin(a) * r]
  })
  // Two teeth wide, and between them something stays.
  const bite = (x: number, z: number, r: number, from: number, to: number): P2[] => Array.from({ length: m }, (_, i) => {
    const t = i / (m - 1), a = from + (to - from) * t, k = r - (far ? 0 : 0.012 * (1 - Math.abs(Math.sin(t * Math.PI * 2))) ** 3 * Math.sin(t * Math.PI))
    return [x + Math.cos(a) * k, z + Math.sin(a) * k]
  })
  const line = [...bow(R), ...bite(0.045, -0.24, 0.13, 2.9, 0.65), ...bite(0.29, 0.06, 0.09, 4.05, 2.6), ...bite(0.05, 0.225, 0.135, -0.55, -2.9)]
  const pits: Pit[] = [{ at: [-0.075, 0.015], r: 0.062, deep: 0.05, n: far ? 6 : 14, rows: far ? 1 : 4 }, { at: [0.09, -0.02], r: 0.038, deep: 0.03, n: far ? 5 : 11, rows: far ? 1 : 3 },
    ...(far ? [] : [{ at: [-0.155, -0.1], r: 0.018, deep: 0.014, n: 8, rows: 2 }, { at: [0.02, 0.065], r: 0.014, deep: 0.011, n: 7, rows: 2 }] as Pit[])]
  const soft = 0.012, look = { stuff: STUFF.cheese, soft: 50 }, ins = (by: number) => (by ? inset(line, by) : line)
  // Down its side: a soft edge, and a little further in where the lower teeth met the upper ones.
  const rows = (far ? [[TALL, 0], [0, 0]] : [[TALL, soft], [TALL - soft * 0.3, soft * 0.3], [TALL - soft, 0], [TALL * 0.55, 0.012], [soft, 0], [0, soft * 0.6]]).map(([y, by]) => [y!, ins(by!)] as const), n = line.length
  const [face, hollows] = pitted(rows[0]![1], TALL, pits)
  paint(s, joined(face, turnedOut(net(n, rows.length - 1, (u, v) => {
    const [y, ring_] = rows[Math.round(v * (rows.length - 1))]!, [x, z] = ring_[Math.round(u * n) % n]!
    return [x, y, -z]
  }, { round: true }))), curd, look)
  paint(s, hollows, (p) => {
    const { at: [x, z], r } = pits.reduce((a, b) => (Math.hypot(p[0] - a.at[0], p[2] + a.at[1]) / a.r < Math.hypot(p[0] - b.at[0], p[2] + b.at[1]) / b.r ? a : b))
    return hollow((p[0] - x) / r, (p[2] + z) / r)
  }, look)
  // The rind stands proud of it by its own thickness.
  const strip = [...bow(R + 0.022), ...bow(R - 0.004).reverse()]
  paint(s, moved(lamina(strip, { thick: TALL + 0.008, soft: far ? 0 : 0.009 }), ([x, y, z]) => [x, y + TALL / 2 + 0.004, z]), worn(hex(0xc7211c), { under: hex(0xdd4a3a), rubbed: 0.5, dirt: hex(0x7d1512), dirty: 0.5, blots: 0.08, dust: 0.03 }), { stuff: STUFF.gloss, soft: 45 })
}, { floor: 'dirt' })

/** One of the rings from the bowl: baked, blistered, not quite round, with sugar on it. */
export const cerealRing = small('cerealRing', [0.22, 0.075, 0.2], (s, far) => {
  const form = net(far ? 11 : 22, far ? 5 : 11, (u, v) => {
    const a = u * TAU, b = v * TAU, q: V3 = [Math.sin(a) + Math.cos(b) * 0.4 * Math.sin(a), Math.sin(b) * 0.4, Math.cos(a) + Math.cos(b) * 0.4 * Math.cos(a)]
    const k = 0.034 * (1 + (far ? 0.03 : 0.42 * (blot(q, 0.28, 4) - 0.5) + 0.22 * (blot(q, 0.13, 2) - 0.5))) * (1 + 0.12 * Math.sin(a * 2 + 1)), r = 0.068 + 0.005 * Math.sin(a * 3)
    return [Math.sin(a) * (r + Math.cos(b) * k) * 1.08, Math.max(0, 0.032 + Math.sin(b) * k * 1.05), Math.cos(a) * (r + Math.cos(b) * k)]
  }, { round: true, tube: true })
  const crust = worn(hex(0xbd8138), { under: hex(0xe0b469), rubbed: 1.2, dirt: hex(0x693612), dirty: 1.3, blots: 0.24, size: 0.035, dust: 0 })
  paint(s, form, (p, n, deep) => mix3(crust(p, n, deep), hex(0xe8dcc4), 0.7 * clamp(n[1]) * smooth((blot(p, 0.014, 8) - 0.6) / 0.1)), { soft: 60 })
}, { floor: 'dirt' })

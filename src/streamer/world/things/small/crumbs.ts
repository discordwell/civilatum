import { clamp, hex, mix3, smooth, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, any, blot, lamina, moved, net, paint, placed, TAU, worn, type Form, type P2 } from './form'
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

/** A corner of a cracker: pricked, blistered, brown where the oven was hottest, and in layers where it broke. */
function cracker(s: Sink, far: boolean): void {
  const T = 0.06, line: P2[] = far ? [[-0.4, -0.3], [0.38, -0.34], [0.3, 0.05], [0.05, 0.3], [-0.38, 0.33]]
    : [...Array.from({ length: 9 }, (_, i): P2 => [-0.38 + i * 0.09, -0.33 + 0.007 * Math.cos(i * Math.PI)]), [0.4, -0.29], [0.36, -0.2], [0.385, -0.11], [0.31, -0.04], [0.29, 0.05], [0.19, 0.08], [0.16, 0.17], [0.06, 0.2], [0.02, 0.29], [-0.08, 0.31], [-0.14, 0.35], [-0.24, 0.33], [-0.35, 0.35],
      ...Array.from({ length: 8 }, (_, i): P2 => [-0.4 - 0.007 * Math.cos(i * Math.PI), 0.31 - i * 0.084])]
  const holes = [[-0.24, -0.17], [0, -0.17], [0.24, -0.17], [-0.24, 0.07], [0, 0.07]] as const
  const near = (p: V3) => Math.min(...holes.map(([x, z]) => Math.hypot(p[0] - x, p[2] + z)))
  const bubble = (p: V3) => smooth((blot([p[0], 0, p[2]], 0.12, 3) - 0.45) / 0.35)
  const body = moved(lamina(line, { thick: T, soft: far ? 0 : 0.016, steps: 2, fine: far ? 0 : 0.115, holes: far ? [] : holes.map(([x, y]) => Array.from({ length: 7 }, (_, i) => [x + Math.cos(i / 7 * TAU) * 0.019, y + Math.sin(i / 7 * TAU) * 0.019] as const)) }), (p) => {
    const lift = far ? 0 : (0.034 * bubble(p) - 0.026 * Math.exp(-((near(p) / 0.05) ** 2))) * clamp(p[1] * 40)
    return [p[0], p[1] + T / 2 + lift, p[2]]
  })
  const crust = worn(baked, { under: hex(0xd2a566), rubbed: 0.8, dirt: brown, dirty: 0.7, blots: 0.16, size: 0.08, dust: 0 })
  const broken = (p: V3) => p[0] - p[2] * 0.9 > 0.27 && p[0] < 0.375
  paint(s, body, (p, n, deep) => {
    if (broken(p) && Math.abs(n[1]) < 0.5) return mix3(inside, baked, 0.6 * Math.abs(Math.sin(p[1] * 90 + 5 * blot(p, 0.08))))
    const hot = n[1] > 0.5 ? smooth((bubble(p) - 0.45) / 0.5) * 0.75 : 0, rim = smooth((Math.max(-p[0] - 0.33, p[2] - 0.27) + 0.02) / 0.08) * 0.5
    return mix3(crust(p, n, deep), brown, Math.max(hot, rim, 0.75 * smooth((0.045 - near(p)) / 0.03)))
  }, { soft: 55 })
  if (far) return
  // Salt.
  for (let i = 0; i < 24; i++) {
    const r = (k: number) => any(i, k), x = -0.36 + 0.7 * r(1), z = 0.3 - 0.6 * r(2)
    if (x - z * 0.9 > 0.2 || near([x, 0, z]) < 0.03) continue
    const k = 0.008 + 0.009 * r(3), at = turned([x, T + 0.034 * bubble([x, 0, z]) - 0.003, z], r(4) * 6, 0.4, 0.3)
    paint(s, placed(lamina([[-k, -k], [k, -k], [k, k], [-k, k]], { thick: k * 1.6 }), at), hex(0xe9e4d6), { stuff: STUFF.gloss })
  }
}
export const crackerCorner = small('cracker', [0.82, 0.13, 0.7], cracker, { floor: 'dirt' })

/** A dozen of all sizes, as they fall from a chin. */
export const crumbs = small('crumbs', [0.9, 0.11, 0.7], (s, far) => {
  for (let i = 0; i < (far ? 6 : 14); i++) {
    const r = (k: number) => blot([i * 3.9, k * 5.7, 8.1], 0.8, k), a = i * 2.4, d = 0.05 + 0.4 * Math.sqrt(i / 14), k = 0.022 + 0.062 * r(2) ** 2 * (i < 5 ? 1.3 : 0.7), cheese = i % 5 === 2
    const form = lump(i + 2, [k * (0.8 + r(3)), k * (0.6 + 0.5 * r(4)), k * (0.8 + r(5))], 0.5, about(far, i < 5 ? 9 : 7, 4), about(far, i < 5 ? 6 : 4, 3))
    paint(s, placed(form, turned([Math.cos(a) * d * 1.05, 0, Math.sin(a) * d * 0.8], a)), cheese ? yellow : crumbly(i), { soft: 28 })
  }
}, { floor: 'dirt' })

/** Cheese one has bitten off: a flat side with the rind on it, and half of a hole. */
export const cheeseCrumb = small('cheeseCrumb', [0.36, 0.24, 0.3], (s, far) => {
  const form = lump(7, [0.21, 0.15, 0.17], 0.35, about(far, 28, 6), about(far, 17, 4)), way: V3 = [0.24, 0.7, 0.67], mid: V3 = [0.03, 0.12, 0.075]
  /** How far from the middle of the hole, seen into it. */
  const aside = (p: V3) => {
    const d = [p[0] - mid[0], p[1] - mid[1], p[2] - mid[2]] as const, t = d[0] * way[0] + d[1] * way[1] + d[2] * way[2]
    return t < -0.03 ? 9 : Math.hypot(d[0] - way[0] * t, d[1] - way[1] * t, d[2] - way[2] * t)
  }
  const R = 0.066, depth = (p: V3) => (far ? 0 : Math.sqrt(Math.max(0, R * R - aside(p) ** 2)))
  const pit = new Map<string, number>(), name = (p: V3) => p.map((v) => Math.round(v * 1e4)).join()
  const bitten = moved(form, (p) => {
    const k = depth(p), q: V3 = [p[0] - way[0] * k, p[1] - way[1] * k, p[2] - way[2] * k]
    if (k) pit.set(name(q), k / R)
    return q
  })
  paint(s, bitten, (p, n, deep) => (p[0] < -0.105 ? mix3(hex(0xb0302c), yellow(p, n, deep), 0.15) : mix3(yellow(p, n, deep), hex(0xa85f16), 0.6 * (pit.get(name(p)) ?? 0))), { soft: 40 })
}, { floor: 'dirt' })

/** One of the rings from the bowl: baked, blistered, not quite round, with sugar on it. */
export const cerealRing = small('cerealRing', [0.22, 0.075, 0.2], (s, far) => {
  const form = net(about(far, 22, 7), about(far, 11, 4), (u, v) => {
    const a = u * TAU, b = v * TAU, q: V3 = [Math.sin(a) + Math.cos(b) * 0.4 * Math.sin(a), Math.sin(b) * 0.4, Math.cos(a) + Math.cos(b) * 0.4 * Math.cos(a)]
    const k = 0.034 * (1 + (far ? 0 : 0.42 * (blot(q, 0.28, 4) - 0.5) + 0.22 * (blot(q, 0.13, 2) - 0.5))) * (1 + 0.12 * Math.sin(a * 2 + 1)), r = 0.068 + 0.005 * Math.sin(a * 3)
    return [Math.sin(a) * (r + Math.cos(b) * k) * 1.08, Math.max(0, 0.032 + Math.sin(b) * k * 1.05), Math.cos(a) * (r + Math.cos(b) * k)]
  }, { round: true, tube: true })
  const crust = worn(hex(0xbd8138), { under: hex(0xe0b469), rubbed: 1.2, dirt: hex(0x693612), dirty: 1.3, blots: 0.24, size: 0.035, dust: 0 })
  paint(s, form, (p, n, deep) => mix3(crust(p, n, deep), hex(0xe8dcc4), 0.7 * clamp(n[1]) * smooth((blot(p, 0.014, 8) - 0.6) / 0.1)), { soft: 60 })
}, { floor: 'dirt' })

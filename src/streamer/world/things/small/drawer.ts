import { clamp, hex, lerp, mix3, Sink, smooth, turned, unit, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, blot, drawnAlong, hollow, joined, lamina, moved, net, onPlane, paint, placed, printed, ring, rounded, roundIt, smoothLine, TAU, tone, turnedOn, turnedOut, worn, type P2 } from './form'
import { boxes, laid, small } from './made'

// The second drawer from the top: a battery, a pen's lid, a crayon, a rubber, a die, a memory stick.

const LYING = turned([0, 0, 0], 0, 0, Math.PI / 2)

/** It has leaked at its lower end: the sleeve has come away there, and something has grown. */
function battery(s: Sink, far: boolean): void {
  const n = far ? 8 : 20, tin = worn(hex(0x7b7e7c), { under: hex(0xb0b1ab), dirt: hex(0x4c4031), blots: 0.12, size: 0.1 })
  paint(s, turnedOn((far ? [[0, 0], [0, 0.115], [0.3, 0.115], [0.8, 0.11], [0.8, 0.04], [0.84, 0.035], [0.84, 0]] : [[0.012, 0], [0, 0.085], [0, 0.108], [0.008, 0.115], [0.3, 0.115], [0.78, 0.108], [0.797, 0.107], [0.792, 0.055], [0.796, 0.044], [0.83, 0.041], [0.84, 0.03], [0.84, 0]]) as [number, number][], n), tin, { stuff: STUFF.metal, soft: 42 })
  // The sleeve: dark green, and cream above, with a torn lower edge that stands off.
  const green = worn(hex(0x24483a), { under: hex(0x6b8a72), rubbed: 0.8, dirt: hex(0x1a241d), blots: 0.12, size: 0.2, dust: 0.1 }), cream = worn(hex(0xc9b886), { dirt: hex(0x6a5836), blots: 0.1, size: 0.2, dust: 0.08 })
  const off = (a: number) => Math.exp(-((Math.atan2(Math.sin(a - 0.5), Math.cos(a - 0.5)) / 0.75) ** 2)), foot = (a: number) => 0.02 + off(a) * (0.13 + 0.07 * Math.sin(a * 9) + 0.05 * Math.sin(a * 17 + 1))
  const ups = (low: number) => (far ? [low, 0.589, 0.59, 0.785] : [low, low + 0.035, low + 0.12, 0.589, 0.59, 0.782, 0.79]), sleeve = net(far ? 10 : 30, far ? 3 : 6, (u, v) => {
    const a = u * TAU, low = foot(a), y = ups(low)[Math.round(v * (far ? 3 : 6))]!, r = 0.1205 + (far ? 0 : off(a) * 0.05 * smooth((low + 0.13 - y) / 0.13)) - (y > 0.785 ? 0.007 : 0)
    return [Math.sin(a) * r, y, Math.cos(a) * r]
  }, { round: true })
  const c = (p: V3, q: V3, deep: number) => (p[1] > 0.5898 ? cream : green)(p, q, deep)
  paint(s, sleeve, c, { stuff: STUFF.gloss, soft: 50 })
  const page = (y: number, yaw: number) => roundIt(() => 0.1205, y, yaw)
  printed(s, page(0.39, 0.45), far ? 'POWER' : 'POWER\n(1)', { high: 0.062, fat: 0.8, wobble: 0.3, seed: 2, lift: far ? 0.008 : 0.004, colour: hex(0xd9c890), fine: 0.06, far: far ? 1 : 0 })
  for (const yaw of [0.45, 2.6]) printed(s, page(0.69, yaw), '+', { high: 0.1, fat: 1, wobble: 0.2, lift: far ? 0.008 : 0.004, colour: hex(0x7d2b2a), far: far ? 1 : 0 })
  if (!far) {
    // One sees the paper's inside where it stands off.
    const lip = net(30, 2, (u, v) => sleeve.at[Math.round(v * 2) * 30 + (Math.round(u * 30) % 30)]!, { round: true })
    paint(s, turnedOut(moved(lip, ([x, y, z]) => [x * 0.985, y, z * 0.985])), tone(hex(0xb9ae90), 0.6), { stuff: STUFF.paper })
    printed(s, page(0.27, 2.6), '-', { high: 0.12, fat: 0.9, wobble: 0.2, lift: 0.004, colour: hex(0xd9c890) })
  }
  // White and blue-green, like something from the sea.
  const salt = (p: V3, _n: V3, deep: number): RGB => mix3(mix3(hex(0xcfd3c2), hex(0x4f9d90), smooth((blot(p, 0.045, 3) - 0.42) / 0.25)), hex(0x3f5f55), clamp(deep * 2.5, 0, 0.7))
  for (let i = 0; i < (far ? 2 : 10); i++) {
    const r = (k: number) => blot([i * 5.3, k * 2.9, 1.7], 0.8, k + 2), a = 0.5 + (r(1) - 0.5) * 2.6, k = (far ? 0.034 : 0.024) + 0.036 * r(2) * (1 - Math.abs(a - 0.5) / 2), y = 0.012 + (i % 4) * 0.026 * r(3), d = 0.118 + 0.03 * r(4)
    const lump = net(far ? 4 : 6, far ? 2 : 4, (u, v) => {
      const q: V3 = [Math.sin(v * Math.PI) * Math.sin(u * TAU), -Math.cos(v * Math.PI), Math.sin(v * Math.PI) * Math.cos(u * TAU)], w = k * (0.75 + 0.75 * blot([q[0] + i, q[1], q[2]], 0.55, 6))
      return [Math.sin(a) * d + q[0] * w * 1.1, Math.max(0, y + q[1] * w), Math.cos(a) * d + q[2] * w * 1.1]
    }, { round: true })
    paint(s, lump, salt, { soft: 35 })
  }
}
export const batteryUp = small('battery', [0.3, 0.84, 0.32], battery, { floor: 'metal', solid: boxes([[0, 0.42, 0], [0.11, 0.42, 0.11]]) })
export const batteryLying = small('batteryLying', [0.84, 0.3, 0.32], (s, far) => {
  const part = new Sink()
  battery(part, far)
  laid(s, part, turned([0.42, 0, 0], 0, -0.05, Math.PI / 2))
}, { floor: 'metal' })

/** He thinks with his teeth. */
function lid(s: Sink, far: boolean): void {
  const n = far ? 9 : 20, blue = hex(0x24447a), part = new Sink()
  // Along x: its closed end at 0, its mouth at 0.88.
  const bite = ([x, y, z]: V3): V3 => {
    const flat = Math.exp(-(((x - 0.13) / 0.09) ** 2)), dents = [[0.07, 0.4], [0.13, -0.5], [0.17, 0.9], [0.22, 0.1], [0.1, 2.9], [0.18, 2.5], [0.24, 3.4]].reduce((d, [at, a]) => {
      const t = Math.atan2(y, z) - Math.PI / 2 - a!, turn_ = Math.atan2(Math.sin(t), Math.cos(t))
      return d + Math.exp(-(((x - at!) / 0.02) ** 2) - (turn_ / 0.3) ** 2)
    }, 0), k = 1 - 0.2 * Math.min(1.2, dents)
    return [x, y * (1 - 0.38 * flat) * k, z * (1 + 0.16 * flat) * k]
  }
  const rows = (far ? [[0, 0], [0, 0.05], [0.13, 0.056], [0.3, 0.07], [0.8, 0.084], [0.88, 0.09], [0.88, 0.07], [0.4, 0]] : [[0.012, 0], [0.012, 0.016], [0.002, 0.02], [0, 0.044], [0.01, 0.054], ...Array.from({ length: 11 }, (_, i) => [0.03 + i * 0.026, 0.056 + i * 0.0014]), [0.5, 0.078], [0.8, 0.084], [0.805, 0.089], [0.87, 0.09], [0.88, 0.086], [0.88, 0.076], [0.874, 0.072], [0.4, 0.062], [0.4, 0]]) as [number, number][]
  const wear = worn(blue, { under: hex(0x6d8bb8), rubbed: 0.7, dirt: hex(0x101a30), blots: 0.1, size: 0.12, dust: 0.08 })
  const c = (p: V3, q: V3, deep: number): RGB => {
    // Bent plastic goes pale.
    const pale = clamp(Math.abs(deep) * 6) * smooth((0.32 - p[0]) / 0.1)
    return p[0] < 0.02 && Math.hypot(p[1], p[2]) < 0.017 ? hex(0x14161f) : mix3(wear(p, q, deep), hex(0x9db0cc), pale * 0.75)
  }
  const lathe_ = placed(turnedOn(rows, n), { ...LYING, x: [0, 0, 1], y: [1, 0, 0], z: [0, 1, 0] })
  paint(part, moved(lathe_, bite), c, { stuff: STUFF.gloss, soft: 46 })
  const clip = smoothLine([[0.05, 0.05, 0], [0.09, 0.1, 0], [0.16, 0.118, 0], [0.45, 0.121, 0], [0.64, 0.118, 0], [0.7, 0.103, 0], [0.73, 0.106, 0]], far ? 4 : 18)
  paint(part, drawnAlong(clip, rounded(0.034, 0.011, 0.009, far ? 0 : 2), { size: (u) => [lerp(1.15, 0.72, u), 1] }), wear, { stuff: STUFF.gloss, soft: 50 })
  laid(s, part, turned([-0.44, 0, 0], 0, 0.95, 0))
}
export const penLid = small('penLid', [0.88, 0.2, 0.22], lid, { floor: 'rubber' })

/** Broken in two. One half has rolled away. */
function crayon(s: Sink, far: boolean): void {
  const wax = hex(0xa62c2a), R = 0.066, n = far ? 8 : 18, up = { ...LYING, x: [0, 0, 1] as V3, y: [1, 0, 0] as V3, z: [0, 1, 0] as V3 }
  const skin = worn(wax, { under: hex(0xcf6a58), rubbed: 1, dirt: hex(0x4a1515), dirty: 0.8, blots: 0.12, size: 0.06, dust: 0.08 }), fresh = worn(hex(0xc4554a), { blots: 0.25, size: 0.02, dust: 0 })
  const paper = worn(hex(0xc2a06a), { under: hex(0xe2cfa6), rubbed: 1, dirt: hex(0x6d3f1e), blots: 0.1, size: 0.12, dust: 0.08 }), band = worn(hex(0x57261d), { under: hex(0xa8764f), blots: 0.14, size: 0.1 })
  const half = (tip: boolean): Sink => {
    const part = new Sink(), long = tip ? 0.37 : 0.4
    // The break is at 0, rough; the other end is its point, or its flat foot.
    const rows = (tip ? [[0, 0], [0, 0.03], [0, R * 0.8], [0.004, R], [long - 0.12, R], [long - 0.115, R * 0.86], [long - 0.02, 0.028], [long, 0.02], [long + 0.003, 0]] : [[0, 0], [0, 0.03], [0, R * 0.8], [0.004, R], [long - 0.01, R], [long, R - 0.01], [long, 0]]) as [number, number][]
    const body = moved(turnedOn(rows, n), ([x, y, z]): V3 => {
      // Drawn with, always held the same way: its point is flat on one side.
      const flat = tip && y > long - 0.06 ? 0.55 * clamp((x + 0.03) / 0.06) * clamp((y - long + 0.06) / 0.05) * 0.04 : 0
      return [x - 0, y < 0.005 ? (blot([x, 0, z], 0.026, tip ? 1 : 4) - 0.5) * 0.05 + x * 0.25 : y - flat, z]
    })
    paint(part, placed(body, up), (p, q, deep) => (p[0] < 0.012 ? fresh : skin)(p, q, deep), { soft: 38 })
    const torn = (a: number) => 0.045 + 0.035 * Math.sin(a * 2 + 1) + 0.02 * Math.sin(a * 7) + 0.012 * Math.sin(a * 15), end = tip ? long - 0.15 : long - 0.035
    const sleeve = net(far ? n : 30, far ? 1 : 7, (u, v) => {
      const a = u * TAU, k = Math.round(v * (far ? 1 : 7)), low = torn(a), y = far ? [low, end][k]! : [low, low + 0.012, end - 0.1, end - 0.099, end - 0.06, end - 0.059, end - 0.002, end][k]!, r = R + 0.004 + (!far && k === 0 ? 0.008 * (1 + Math.sin(a * 5)) : 0) - (k === 7 ? 0.004 : 0)
      return [Math.sin(a) * r, y, Math.cos(a) * r]
    }, { round: true })
    paint(part, placed(sleeve, up), (p, q, deep) => (!far && p[0] > end - 0.0995 && p[0] < end - 0.0595 ? band : paper)(p, q, deep), { stuff: STUFF.paper, soft: 50 })
    if (far) paint(part, placed(turnedOn([[end - 0.1, R + 0.008], [end - 0.055, R + 0.008]], n), up), band, { stuff: STUFF.paper, soft: 50 })
    return part
  }
  laid(s, half(true), turned([0.09, 0, 0.02], -0.12, 0.6, 0))
  laid(s, half(false), turned([-0.02, 0, 0.09], Math.PI - 0.62, 2, 0))
  if (!far) for (const [x, z, k] of [[0.03, 0.09, 1.2], [0.07, 0.16, 0.7], [0.0, -0.05, 0.9]] as const) paint(s, moved(turnedOn([[0, 0], [0, 0.012 * k], [0.012 * k, 0.014 * k], [0.02 * k, 0]], 5), ([a, b, d]) => [a + x + b * 0.4, b, d + z]), fresh, { soft: 30 })
}
export const crayonBroken = small('crayon', [0.82, 0.14, 0.38], crayon, { floor: 'rubber' })

/** OOPS: half of it is gone, like most of what it took away. */
function eraser(s: Sink, far: boolean): void {
  const W = 0.155, H = 0.09, n = far ? 1 : 4, gum = worn(hex(0xc9c2b4), { under: hex(0xddd8ca), rubbed: 0.5, dirt: hex(0x5b554f), blots: 0.12, size: 0.14, dust: 0.05 })
  const ends = far ? [0, 0.05, 0.7, 0.86, 0.95, 1] : [0, 0.012, 0.035, 0.07, 0.3, 0.7, 0.78, 0.84, 0.89, 0.93, 0.96, 0.985, 1]
  const line = ends.map((u): V3 => [lerp(-0.35, 0.35, u), H, 0]), size = (u: number): [number, number] => {
    const x = ends[Math.round(u * (ends.length - 1))]!, a = x < 0.07 ? 0.86 + 0.14 * Math.sqrt(Math.max(0, 1 - (1 - x / 0.07) ** 2)) : x > 0.7 ? 0.42 + 0.58 * Math.sqrt(Math.max(0, 1 - ((x - 0.7) / 0.3) ** 2.4)) : 1
    return [a, x < 0.07 ? a : 1 - (1 - a) * 0.9]
  }
  const block = moved(drawnAlong(line, rounded(W, H, 0.028, n), { size }), ([x, y, z]) => [x, Math.max(0, y - 0.16 * smooth((x - 0.12) / 0.24) * smooth((z + 0.16) / 0.3) * clamp((y - 0.03) / 0.12)) - (x > 0.2 ? 0 : 0), z])
  // Where it worked it is grey, and black in its corners.
  paint(s, block, (p, q, deep) => mix3(gum(p, q, deep), hex(0x3c3a3e), 0.8 * smooth((p[0] - 0.2 + 0.16 * (blot(p, 0.07, 4) - 0.5)) / 0.14) * (0.45 + 0.75 * blot(p, 0.05, 7))), { soft: 60 })
  const blue = worn(hex(0x34587f), { under: hex(0xb7b2a2), rubbed: far ? 0 : 1.1, dirt: hex(0x1c2b40), blots: 0.12, size: 0.2, dust: 0.1 })
  const cut = (y: number, z: number) => 0.1 + (far ? 0 : 0.012 * Math.sin(z * 40) + (y > 0.12 && Math.abs(z + 0.05) < 0.03 ? -0.07 : 0))
  const card = drawnAlong([[-0.27, H, 0], [-0.264, H, 0], [-0.26, H, 0], [-0.1, H, 0], [0.02, H, 0], [0.1, H, 0]], rounded(W + 0.007, H + 0.006, 0.022, far ? 1 : 6), { open: true })
  paint(s, moved(card, ([x, y, z]) => [x > 0.05 ? cut(y, z) : x, Math.max(0, y), z]), (p, q, deep) => (p[0] < -0.262 && !far ? hex(0xa59e8c) : blue(p, q, deep)), { stuff: STUFF.card, soft: 40 })
  printed(s, onPlane({ o: [-0.09, 2 * H + 0.006, 0.0], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }), 'OOPS', { high: 0.1, fat: 0.95, wobble: 0.25, seed: 4, lift: far ? 0.007 : 0.004, colour: hex(0xd8cfb8), fine: far ? 0.07 : 0.035, far: far ? 1 : 0, shade: (p) => mix3(hex(0xd8cfb8), hex(0x34587f), smooth((blot(p, 0.07, 9) - 0.42 + (p[0] + 0.1) * 0.9) / 0.16)) })
  if (far) return
  for (const [x, z, a, k] of [[0.45, 0.16, 0.4, 1], [0.52, 0.02, 1.9, 0.7], [0.4, -0.2, 2.6, 0.85], [0.47, 0.27, 1.2, 0.55]] as const) {
    const worm = smoothLine([[-0.05, 0.011, 0], [-0.02, 0.013, 0.012], [0.02, 0.012, -0.006], [0.05, 0.01, 0.008]], 9)
    paint(s, placed(drawnAlong(worm, ring(0.012, 5), { size: (u) => 0.25 + 1.0 * Math.sin(u * Math.PI) ** 0.7, twist: (u) => u * 5 }), turned([x, 0, z], a), k), worn(hex(0x6a6668), { under: hex(0x9a9590), blots: 0.3, size: 0.02, dust: 0 }), { soft: 60 })
  }
}
export const rubberUsed = small('rubber', [0.92, 0.186, 0.5], eraser, { floor: 'rubber' })

/** Old ivory, or what passed for it. Two sides that face each other make seven. */
const PIPS: Readonly<Record<number, readonly P2[]>> = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, 1], [-1, -1], [1, -1]], 5: [[-1, 1], [1, 1], [0, 0], [-1, -1], [1, -1]], 6: [[-1, 1], [-1, 0], [-1, -1], [1, 1], [1, 0], [1, -1]] }
function dice(s: Sink, far: boolean): void {
  const H = 0.135, r = 0.032, old = worn(hex(0xcdb98f), { under: hex(0xe8dcbc), rubbed: 0.5, dirt: hex(0x6b4f2e), blots: 0.09, size: 0.09, dust: 0.07 })
  const faces = [[[0, 1, 0], [1, 0, 0], [0, 0, -1], 5], [[0, 0, 1], [1, 0, 0], [0, 1, 0], 3], [[1, 0, 0], [0, 0, -1], [0, 1, 0], 1], [[-1, 0, 0], [0, 0, 1], [0, 1, 0], 6], [[0, 0, -1], [-1, 0, 0], [0, 1, 0], 4], [[0, -1, 0], [1, 0, 0], [0, 0, 1], 2]] as const
  const steps = far ? [-1, -0.85, 0.85, 1] : [-1, -0.94, -0.87, -0.76, 0.76, 0.87, 0.94, 1], n = steps.length - 1
  const at = (z: V3, x: V3, y: V3, u: number, v: number): V3 => {
    const p = [0, 1, 2].map((k) => (z[k]! + x[k]! * u + y[k]! * v) * H) as unknown as V3
    const inner = p.map((q) => clamp(q, r - H, H - r)) as unknown as V3, d = unit([p[0] - inner[0], p[1] - inner[1], p[2] - inner[2]])
    return [inner[0] + d[0] * r, inner[1] + d[1] * r, inner[2] + d[2] * r]
  }
  const cube = joined(...faces.map(([z, x, y]) => net(n, n, (u, v) => at(z, x, y, steps[Math.round(u * n)]!, steps[Math.round(v * n)]!))))
  // One corner has met the floor before.
  const chip = unit([1, 0.8, 0.9]), chipped = (p: V3): number => p[0] * chip[0] + p[1] * chip[1] + p[2] * chip[2] - 0.186
  paint(s, moved(cube, (p) => {
    const over = chipped(p)
    return [p[0] - Math.max(0, over) * chip[0] * 1.05, H + p[1] - Math.max(0, over) * chip[1] * 1.05, p[2] - Math.max(0, over) * chip[2] * 1.05]
  }), (p, q, deep) => (q[0] * chip[0] + q[1] * chip[1] + q[2] * chip[2] > 0.955 ? hex(0xe6d9b8) : old(p, q, deep)), { stuff: STUFF.gloss, soft: 32 })
  const m = far ? 5 : 10
  for (const [z, x, y, many] of faces) for (const [a, b] of PIPS[many]!) {
    // A pip is a bowl: seen from outside its near wall is dark and its far one catches the light.
    const mid: V3 = [0, 1, 2].map((k) => z[k]! * (H + 0.0015) + (x[k]! * a + y[k]! * b) * 0.068 + (k === 1 ? H : 0)) as unknown as V3
    s.room(m * 9)
    const put = (i: number, w: number) => {
      const t = i / m * TAU, d = [0, 1, 2].map((k) => x[k]! * Math.cos(t) + y[k]! * Math.sin(t)) as unknown as V3
      s.corner(mid[0] + d[0] * w, mid[1] + d[1] * w, mid[2] + d[2] * w, ...unit([z[0] - d[0] * w * 42, z[1] - d[1] * w * 42, z[2] - d[2] * w * 42]), w > 0.02 ? hex(0x5a3c25) : hex(0x2a1d18), STUFF.gloss)
    }
    for (let i = 0; i < m; i++) {
      if (far) {
        put(i, 0)
        put(i, 0.0245)
        put(i + 1, 0.0245)
        continue
      }
      put(i, 0)
      put(i, 0.017)
      put(i + 1, 0.017)
      put(i, 0.017)
      put(i, 0.0245)
      put(i + 1, 0.0245)
      put(i, 0.017)
      put(i + 1, 0.0245)
      put(i + 1, 0.017)
    }
  }
}
export const die = small('die', [0.27, 0.27, 0.27], dice, { floor: 'stone' })

/** final. It is not the only one that says so. */
function stick(s: Sink, far: boolean): void {
  const n = far ? 1 : 3, shell = worn(hex(0x35373f), { under: hex(0x7c7d82), rubbed: 1, dirt: hex(0x16171c), blots: 0.12, size: 0.14, dust: 0.1 }), tin = worn(hex(0x858887), { under: hex(0xb9bab4), dirt: hex(0x4a4238), blots: 0.12, size: 0.08 })
  const box = (from: number, to: number, w: number, h: number, r: number, end: number) => {
    const xs = far ? [from, from + end * 0.6, to - end * 0.6, to] : [from, from + end * 0.3, from + end, to - end, to - end * 0.3, to]
    return drawnAlong(xs.map((x): V3 => [x, 0.066, 0]), rounded(w, h, r, n), { size: (u) => (far ? [0.92, 1, 1, 0.92][Math.round(u * 3)]! : [0.88, 0.96, 1, 1, 0.96, 0.88][Math.round(u * 5)]!) })
  }
  paint(s, box(-0.52, 0.1, 0.13, 0.064, 0.032, 0.03), (p, q, deep) => (Math.abs(p[1] - 0.066) < 0.001 ? hex(0x17181c) : shell(p, q, deep)), { stuff: STUFF.gloss, soft: 40 })
  if (!far) paint(s, moved(drawnAlong(rounded(0.313, 0.1325, 0.045, 5).map(([x, z]): V3 => [x - 0.21, 0.066, z]), ring(0.0035, 4), { loop: true }), (p) => p), hex(0x15161a))
  // The plug: folded tin, open in front, two square windows on top and a blue tongue in it.
  paint(s, moved(hollow([[0.08, 1], [0.32, 1]], 0.1, 0.04, 0.01, 0.007, far ? 0 : 1), ([x, y, z]) => [x, y + 0.066, z]), (p, q, deep) => (Math.abs(p[1] - 0.066) < 0.0338 && Math.abs(p[2]) < 0.0938 ? hex(0x3a3a3c) : tin(p, q, deep)), { stuff: STUFF.metal, soft: 40 })
  if (!far) {
    paint(s, drawnAlong([[0.1, 0.052, 0], [0.305, 0.052, 0]], rounded(0.086, 0.014, 0.004, 1)), hex(0x2f62a0), { stuff: STUFF.gloss })
    for (const z of [-0.045, 0.045]) for (const y of [0.1062, 0.0258]) paint(s, moved(lamina(rounded(0.024, 0.02, 0.003, 1), { thick: 0.001 }), ([a, b, c]) => [a + 0.225, b + y, c + z]), hex(0x1c1c1f))
  }
  const tape = worn(hex(0xcdbd95), { under: hex(0xe3d8ba), dirt: hex(0x7c6646), blots: 0.12, size: 0.07, dust: 0.05 }), W = 0.2
  // Round it from one side to the other; there it lets go.
  const way: V3[] = [[0, 0.05, 0.134], [0, 0.1, 0.133], [0, 0.128, 0.115], [0, 0.133, 0.08], [0, 0.133, 0], [0, 0.133, -0.08], [0, 0.129, -0.115], [0, 0.112, -0.15], [0, 0.118, -0.2], [0, 0.15, -0.235]]
  const ribbon = net(far ? 1 : 6, way.length - 1, (u, v) => {
    const i = Math.round(v * (way.length - 1)), p = way[i]!, rag = i === 0 || i === way.length - 1 ? 0.01 * Math.sin(u * 19 + i) : 0
    return [-0.22 + (u - 0.5) * 2 * W + (v - 0.5) * 0.02, p[1] + 0.003 + rag, p[2]]
  })
  paint(s, ribbon, tape, { stuff: STUFF.paper, soft: 50 })
  if (!far) paint(s, turnedOut(moved(ribbon, ([x, y, z]) => [x, y - 0.002, z])), tone(hex(0xb3a27a), 0.9), { stuff: STUFF.paper, soft: 50 })
  printed(s, onPlane({ o: [-0.22, 0.136, 0.0], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }), 'final', { high: 0.115, fat: 0.75, wobble: 0.6, seed: 9, lift: far ? 0.008 : 0.004, colour: hex(0x2c2a35) })
  // Its cap, beside it, with the open side this way.
  const cap = new Sink()
  paint(cap, hollow(far ? [[0, 1], [0.28, 1]] : [[0, 0.86], [0.01, 0.95], [0.035, 1], [0.28, 1]], 0.13, 0.064, 0.032, 0.016, n), (p, q, deep) => (p[0] < 0.279 && Math.abs(p[2]) < 0.1145 && Math.abs(p[1]) < 0.0485 && p[0] > 0.014 ? hex(0x1b1c20) : shell(p, q, deep)), { stuff: STUFF.gloss, soft: 40 })
  laid(s, cap, turned([0.1, 0, 0.27], -1.15, 0, 0))
}
export const memoryStick = small('memoryStick', [0.86, 0.16, 0.85], stick, { floor: 'rubber' })

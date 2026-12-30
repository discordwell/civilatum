import { clamp, hex, mix3, Sink, smooth, turned, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { STUFF } from '../../types'
import { about, blot, moved, net, paint, placed, printed, TAU, turnedOn, worn, type Form } from './form'
import { laid, small } from './made'
import { grained } from './wood'

// From the jar on his desk: a pencil he never used, one he thought with, what the sharpener left, and a drawing pin.

const APOTHEM = 0.06, SLOPE = 0.21
/** How far out a pencil's skin is, at an angle: six sides, their edges a little round. One side lies below. */
const six = (a: number): number => {
  const t = (((a / TAU) * 6 + 0.5) % 1 + 1) % 1 - 0.5
  return Math.min(APOTHEM / Math.cos(t * TAU / 6), APOTHEM * 1.112)
}
interface Sharp { long: number; tip: number; rows: readonly number[]; dent?: (x: number, a: number) => number }
/** The body from its tail (x = 0) to its point, in rings that follow the edge where the knife left the paint: there the cone comes out of the six sides. */
function whittled(far: boolean, { long, tip, rows, dent = () => 0 }: Sharp): { form: Form; part: (p: V3) => 'paint' | 'wood' | 'lead'; along: (p: V3) => number } {
  const n = far ? 6 : 24, lead = 0.021, steps = [...rows, 1]
  const cone = (x: number) => tip + (long - x) * SLOPE, edge = (r: number) => long - (r - tip) / SLOPE
  const form = net(n, steps.length + 4, (u, v) => {
    const a = u * TAU + (far ? TAU / 12 : TAU / 48), row = Math.round(v * (steps.length + 4)), wide = six(a)
    const at = (x: number, r: number): V3 => {
      const k = r * (1 - dent(x, a))
      return [x, Math.sin(a) * k, -Math.cos(a) * k]
    }
    if (row < steps.length) return at(edge(wide) * steps[row]!, wide)
    const k = row - steps.length
    if (k === 0) return at(edge(wide) + 0.002, cone(edge(wide) + 0.002))
    if (k === 1) return at(edge(lead), lead)
    if (k === 2) return at(edge(lead) + 0.002, lead - 0.0004)
    if (k === 3) return at(long, tip)
    return [long + tip * 0.3, 0, 0]
  }, { round: true })
  return { form, part: (p) => (p[0] >= edge(lead) + 0.001 ? 'lead' : p[0] > edge(six(Math.atan2(p[1], -p[2]))) + 0.001 ? 'wood' : 'paint'), along: (p) => p[0] / edge(six(Math.atan2(p[1], -p[2]))) }
}
const cedar = grained(hex(0xb98654), hex(0x8a5a35), 3), graphite = worn(hex(0x35353a), { under: hex(0x7f8085), blots: 0.3, size: 0.03, dust: 0 })
const lacquer = (c: RGB, seed: number) => worn(c, { under: hex(0xf0c878), rubbed: 0.5, dirt: hex(0x70471c), dirty: 0.7, blots: 0.09, size: 0.4, seed, dust: 0.06 })
/** What is on the six edges is gone first. */
const rubbed = (p: V3, seed: number): number => {
  const t = Math.abs((((Math.atan2(p[1], -p[2]) / TAU) * 6 + 0.5) % 1 + 1) % 1 - 0.5)
  return smooth((t - 0.42) / 0.05) * smooth((blot([p[0], 0, p[2]], 0.12, seed) - 0.52) / 0.16)
}

function wholePencil(s: Sink, far: boolean): void {
  const part = new Sink(), yellow = lacquer(hex(0xd9931f), 1), { form, part: of, along } = whittled(far, { long: 2.78, tip: 0.0035, rows: far ? [0, 0.055, 0.0554, 0.075, 0.0754] : [0, 0.055, 0.0554, 0.075, 0.0754, 0.25, 0.45, 0.65, 0.85] })
  paint(part, form, (p, n, deep) => {
    const what = of(p)
    if (what === 'lead') return graphite(p, n, deep)
    if (what === 'wood') return cedar(p, n, deep)
    const band = along(p) > 0.0552 && along(p) < 0.0752 ? hex(0x7d2b2a) : null
    return mix3(band ? worn(band)(p, n, deep) : yellow(p, n, deep), hex(0xb98654), far ? 0 : rubbed(p, 2))
  }, { stuff: STUFF.gloss, soft: 28 })
  const m = far ? 7 : 18, lie = (f: Form) => placed(f, turned([0, 0, 0], 0, 0, Math.PI / 2))
  // The ferrule, pressed on in two rings; and the rubber, worn down on the side he held it.
  const tin = turnedOn((far ? [[-0.03, 0.068], [0.23, 0.068]] : [[-0.04, 0.062], [-0.036, 0.068], [0.02, 0.068], [0.035, 0.06], [0.05, 0.068], [0.082, 0.068], [0.096, 0.06], [0.11, 0.068], [0.216, 0.07], [0.226, 0.068], [0.222, 0.062]]) as [number, number][], m)
  paint(part, lie(tin), worn(hex(0x7f7a6c), { under: hex(0xb5ae9c), dirt: hex(0x40382c), dirty: 1.2, blots: 0.12, size: 0.1 }), { stuff: STUFF.metal, soft: 42 })
  const gum = moved(turnedOn((far ? [[0.2, 0.06], [0.33, 0.058], [0.35, 0]] : [[0.2, 0.062], [0.3, 0.063], [0.335, 0.054], [0.354, 0.034], [0.36, 0]]) as [number, number][], m), ([x, y, z]) => [x, y - 0.5 * clamp((y - 0.27) / 0.09) * Math.max(0, x + z * 0.4 + 0.02), z])
  paint(part, lie(gum), (p, n, deep) => mix3(worn(hex(0xb8665c), { under: hex(0xd08d80), blots: 0.12, size: 0.06 })(p, n, deep), hex(0x4a4144), 0.6 * smooth((-p[0] - 0.31) / 0.05) * (0.5 + blot(p, 0.03))), { soft: 60 })
  // On its upper face, in silver that has mostly gone.
  if (!far) printed(part, (x, y) => ({ o: [1.05 + x, APOTHEM, -y], x: [1, 0, 0], y: [0, 0, -1], z: [0, 1, 0] }), 'DEADLINE  2B', { high: 0.042, fat: 0.5, wobble: 0.08, lift: 0.002, colour: hex(0x5b3a1c), seed: 4, far: 1, fine: 0.03, shade: (p) => mix3(hex(0x5b3a1c), hex(0xc58722), 0.95 * smooth((blot(p, 0.08, 6) - 0.42) / 0.25)) })
  laid(s, part, turned([-1.21, 0, 0], 0))
}
export const pencil = small('pencil', [3.15, 0.14, 0.14], wholePencil, { floor: 'wood' })

/** Where his teeth were: x, angle, how deep. */
const BITES = Array.from({ length: 26 }, (_, i) => {
  const r = (k: number) => blot([i * 3.7 + k * 11.3, k * 5.1, i * 1.9], 0.7, k)
  return { x: 0.04 + 0.52 * r(1) ** 1.3, a: (i % 2 ? Math.PI : 0) + Math.PI / 2 + (r(2) - 0.5) * 2.6, deep: 0.16 + 0.24 * r(3) }
})
const chewed = (x: number, a: number): number => {
  if (x > 0.66) return 0
  let most = x < 0.05 ? 0.12 * (1 - x / 0.05) : 0
  for (const b of BITES) {
    const da = Math.atan2(Math.sin(a - b.a), Math.cos(a - b.a))
    most = Math.max(most, b.deep * Math.exp(-(((x - b.x) / 0.022) ** 2) - (da / 0.55) ** 2))
  }
  return most
}
function stub(s: Sink, far: boolean): void {
  const part = new Sink(), blue = lacquer(hex(0x2e6a63), 4)
  const rows = far ? [0, 0.06, 0.14, 0.24, 0.36, 0.46] : [0, ...Array.from({ length: 18 }, (_, i) => 0.008 + i * 0.027), 0.6, 0.8]
  const { form, part: of } = whittled(far, { long: 1.42, tip: 0.011, rows, dent: far ? () => 0 : chewed })
  paint(part, form, (p, n, deep) => {
    const what = of(p)
    if (what === 'lead') return graphite(p, n, deep)
    if (what === 'wood') return cedar(p, n, deep)
    const bit = far ? 0.7 * smooth((0.55 - p[0]) / 0.15) * smooth((blot([p[0] * 2, p[1], p[2]], 0.075, 3) - 0.5) / 0.2) : smooth((chewed(p[0], Math.atan2(p[1], -p[2])) - 0.09) / 0.07)
    // Pale where it is freshly bitten, grey in the marks themselves.
    return mix3(mix3(blue(p, n, deep), hex(0xc09a6c), Math.max(bit, rubbed(p, 5) * 0.9)), hex(0x57402c), clamp(deep * 5) * bit)
  }, { stuff: STUFF.gloss, soft: 38 })
  // Its end: wood, a dark dot of lead, a frayed rim.
  paint(part, placed(turnedOn([[-0.002, 0.055], [0.004, 0.05], [0.001, 0.02], [0.004, 0.019], [0.005, 0]], about(far, 14, 6)), turned([0, 0, 0], 0, 0, Math.PI / 2)), (p, n, deep) => (Math.hypot(p[1], p[2]) < 0.021 ? graphite(p, n, deep) : older(cedar(p, n, deep))), { stuff: STUFF.matt })
  laid(s, part, turned([-0.71, 0, 0], 0))
}
const older = (c: RGB): RGB => mix3(c, hex(0x5a4430), 0.35)
export const pencilStub = small('pencilStub', [1.43, 0.14, 0.14], stub, { floor: 'wood' })

/** One turn and a half of what came out of the sharpener: a fan, thin as paper, with a painted edge in scallops. */
function shaved(s: Sink, far: boolean): void {
  const nu = far ? 26 : 58, all = 1.45 * TAU, rows = far ? [0, 0.86, 1] : [0, 0.3, 0.62, 0.86, 0.867, 1]
  const at = (u: number, k: number, up: number): V3 => {
    const a = u * all, scallop = Math.abs(Math.sin(u * 13 * Math.PI)), wide = 0.23 * (1 - 0.35 * u) * (0.86 + 0.14 * scallop), r = 0.05 + 0.03 * u + k * wide
    const y = 0.02 + 0.14 * u + 0.1 * u * u + (1 - k) * (0.13 - 0.05 * u) + 0.012 * Math.sin(a * 3.3) * k + 0.008 * Math.sin(u * 13 * TAU) * k
    return [Math.cos(a) * r * 1.05, y + up, -Math.sin(a) * r]
  }
  const m = rows.length
  // Its upper side out to the edge, and its lower side back. From far away it has only the one.
  const form = far ? net(m - 1, nu, (v, u) => at(u, rows[Math.round(v * (m - 1))]!, 0)) : net(2 * m - 1, nu, (v, u) => {
    const i = Math.round(v * (2 * m - 1))
    return at(u, i < m ? rows[i]! : rows[2 * m - 1 - i]!, i < m ? 0.0035 : -0.0035)
  })
  const wood = grained(hex(0xc79a68), hex(0x9a6d42), 7), yellow = lacquer(hex(0xd9931f), 3)
  paint(s, form, (p, n, deep) => {
    const r = Math.hypot(p[0] / 1.05, p[2])
    // How far out this point is on its own turn: the edge knows best.
    let edge = 0
    for (let i = 0; i < 2; i++) {
      const u = (((-Math.atan2(p[2], p[0] / 1.05) / TAU) % 1 + 1) % 1 + i) / 1.45
      if (u > 1.001) continue
      const q = at(u, 1, 0), wide = Math.hypot(q[0] / 1.05, q[2]) - 0.05 - 0.03 * u, k = (r - 0.05 - 0.03 * u) / wide
      if (Math.abs(at(u, clamp(k), 0)[1] - p[1]) < 0.02) edge = k
    }
    return edge > 0.864 ? yellow(p, n, deep) : wood([p[1], r * 0.4, p[2]], n, deep)
  }, { stuff: STUFF.matt, soft: 60 })
}
export const shaving = small('shaving', [0.5, 0.3, 0.5], (s, far) => {
  const part = new Sink()
  shaved(part, far)
  laid(s, part, turned([0, 0, 0], 0.4, 0.22, -0.1))
}, { floor: 'paper' })

/** A drawing pin: it lies on the edge of its head and on its point, as they all do. */
function pin(s: Sink, far: boolean): void {
  const part = new Sink(), brass = worn(hex(0x94702c), { under: hex(0xc9a55a), rubbed: 0.8, dirt: hex(0x4a3216), blots: 0.16, size: 0.04, dust: 0.05 })
  paint(part, turnedOn((far ? [[0, 0], [0, 0.083], [0.026, 0.066], [0.045, 0]] : [[0.004, 0], [0.004, 0.07], [-0.002, 0.074], [-0.002, 0.08], [0.004, 0.084], [0.011, 0.083], [0.017, 0.077], [0.032, 0.058], [0.042, 0.034], [0.046, 0.012], [0.046, 0]]) as [number, number][], far ? 9 : 26), brass, { stuff: STUFF.metal, soft: 50 })
  paint(part, turnedOn([[-0.15, 0], [-0.147, 0.0015], [-0.1, 0.0095], [0.004, 0.0115]], about(far, 9, 3)), worn(hex(0x7f8487), { under: hex(0xb9bcbb), blots: 0.1 }), { stuff: STUFF.metal, soft: 60 })
  laid(s, part, turned([0.055, 0, 0], 0, 0, Math.PI / 2 - Math.atan2(0.083, 0.15)))
}
export const drawingPin = small('drawingPin', [0.21, 0.165, 0.17], pin, { floor: 'metal' })

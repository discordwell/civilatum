import { along, atIn, dirIn, hex, tube, turned, within, type Frame, type RGB, type Ring, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { block, ink, orange, puff, sides, tri, white } from '../../../roll/props/kit'
import { write } from '../../signs'
import { STUFF, type Prop } from '../../types'
import { PINK } from './bird'

// The giant, 28 m high, in pieces: its body on one leg, the neck, the head and the lower half of its beak. In its own frame
// it faces +x and its foot is at the origin.

const GLOSS = STUFF.gloss
const SEAM = hex(0xe41f76), LIGHT = hex(0xff6bab), MOUTH = hex(0xb3123f), LEG = hex(0x3a2a45), TAPE = hex(0xf6e3ab)
const FLAT = turned([0, 0, 0], 0)

const skin = (points: readonly (readonly [x: number, y: number, r: number, flat?: number])[]): Ring[] =>
  along(points.map(([x, y]): V3 => [x, y, 0]), () => 1, [0, 0, 1]).map((ring, i) => ({ ...ring, rx: points[i]![2] * (points[i]![3] ?? 1), rz: points[i]![2] }))

export const LEGS = 0.8

function body(s: Sink): void {
  tube(s, skin([[-13.2, 15.4, 0.1], [-12, 14.9, 1, 0.8], [-10, 13.9, 2.2, 0.85], [-7.4, 12.8, 3.5, 0.95], [-4.4, 12.1, 4.4], [-1.4, 11.7, 4.75], [1.4, 11.9, 4.3],
    [3.4, 12.7, 3.2], [4.7, 13.7, 2.2], [5.4, 14.8, 1.7]]), { c: PINK, stuff: GLOSS, segs: 20, caps: false })
  // The seam of the mould, all the way round, and a wing of five feathers on each side.
  tube(s, skin([[-13.3, 15.7, 0.05, 1], [-10, 16.05, 0.14], [-6, 16.42, 0.16], [-1.6, 16.5, 0.16], [2, 16.0, 0.14], [4, 15.75, 0.05]]), { c: SEAM, stuff: GLOSS, segs: 5 })
  for (const z of sides) for (let i = 0; i < 5; i++) {
    const y = 14.1 - i * 1.15, from = 1.6 - i * 0.75, to = -7.6 + i * 1.35
    const out = (px: number, py: number, off = 0): V3 => {
      // On the skin of the body: how wide it is there.
      const k = 1 - Math.max(0, Math.abs(px + 1.4) / 13) ** 2.1
      return [px, py, z * (Math.sqrt(Math.max(0.05, 1 - ((py - 12 - Math.max(0, -px - 4) * 0.22) / 4.8) ** 2)) * 4.78 * k + 0.05 + off)]
    }
    const pts = Array.from({ length: 7 }, (_, k) => {
      const u = k / 6
      return [from + (to - from) * u, y + u * u * 1.5, 0.62 * Math.sin(Math.PI * Math.min(0.96, u * 0.85 + 0.12))] as const
    })
    for (let k = 1; k < 7; k++) {
      const [a, b] = [pts[k - 1]!, pts[k]!]
      const quad: [V3, V3, V3, V3] = [out(a[0], a[1] - a[2], 0.02), out(b[0], b[1] - b[2], 0.02), out(b[0], b[1] + b[2], 0.16), out(a[0], a[1] + a[2], 0.16)]
      const c = i % 2 ? SEAM : LIGHT
      if (z > 0) s.quad(quad[0], quad[1], quad[2], quad[3], [0, 0.1, 1], c, GLOSS)
      else s.quad(quad[3], quad[2], quad[1], quad[0], [0, 0.1, -1], c, GLOSS)
    }
  }
  // It stands on one leg.
  tube(s, along([[0, 0.1, 0], [0, 3.6, 0], [0.25, 4.1, 0], [0, 4.7, 0], [-0.3, 8.4, 0]], (u) => (Math.abs(u - 0.5) < 0.05 ? 1.15 : LEGS), [0, 0, 1]), { c: LEG, segs: 12 })
  for (const a of [-0.55, 0, 0.55, Math.PI])
    tube(s, along([[0, 0.55, 0], [Math.cos(a) * 1.7, 0.42, Math.sin(a) * 1.7], [Math.cos(a) * (a > 2 ? 2.2 : 3.4), 0.12, Math.sin(a) * (a > 2 ? 2.2 : 3.4)]], (u) => 0.62 - u * 0.4, [0, 1, 0]), { c: LEG, segs: 7 })
  tape(s)
  // The other one is drawn up, and its foot hangs.
  tube(s, along([[-1.2, 8.2, 1.6], [2.6, 7.4, 1.9], [3.5, 6.9, 1.95], [2.6, 6.3, 1.95], [-1.5, 5.4, 1.8]], (u) => (Math.abs(u - 0.5) < 0.05 ? 1 : 0.62), [0, 1, 0]), { c: LEG, segs: 10 })
  for (const a of [-0.5, 0, 0.5])
    tube(s, along([[-1.5, 5.4, 1.8], [-2.6, 4.6, 1.8 + Math.sin(a) * 0.9], [-3.1, 3.2, 1.8 + Math.sin(a) * 1.7]], (u) => 0.5 - u * 0.34, [0, 0, 1]), { c: LEG, segs: 6 })
}

/** LIGHTHOUSE, on tape round its leg, where one reads it from the pier. */
function tape(s: Sink): void {
  const [r, y] = [LEGS + 0.06, 5.1]
  tube(s, [-0.42, 0.42].map((h) => ({ o: [0, y + h, 0] as V3, x: [1, 0, 0] as V3, z: [0, 0, 1] as V3, rx: r, rz: r })), { c: TAPE, stuff: STUFF.paper, segs: 14, caps: false })
  // A strip of it stands off, so that the word fits.
  const g: Frame = { o: [r + 0.05, y, 0], x: [0, 0, -1], y: [0, 1, 0], z: [1, 0, 0] }
  block(s, g, [2.25, 0.44, 0.03], TAPE, 0.01, STUFF.paper)
  write(s, { ...g, o: [g.o[0] + 0.05, y, 0] }, 'LIGHTHOUSE', { high: 0.52, colour: ink, middle: true })
}

/** How thick the neck is, from its foot (0) to the head (1). */
export const neckAt = (u: number): number => 1.72 - 0.75 * Math.sin(Math.min(1, u * 1.6) * Math.PI / 2) + 0.22 * Math.max(0, u - 0.7)

/** The head: the neck comes in at the origin, from behind. */
function head(s: Sink): void {
  tube(s, skin([[-0.4, -0.12, 1.2], [0.5, 0.2, 1.6], [1.4, 0.6, 2.3]]), { c: PINK, stuff: GLOSS, segs: 16, caps: false })
  puff(s, { ...FLAT, o: [2.7, 1.0, 0] }, [3.55, 3.25, 2.95], PINK, 20, GLOSS, 12)
  // The upper half of the beak: a broad bow, orange, black from its bend on.
  const beak = [[4.6, 0.85, 1.55, 1.5], [5.8, 0.95, 1.25, 1.42], [7.2, 0.95, 0.98, 1.3], [8.4, 0.62, 0.86, 1.12], [9.3, -0.12, 0.72, 0.95], [9.9, -1.05, 0.5, 0.75], [10.15, -1.9, 0.14, 0.4]] as const
  const rings = along(beak.map(([x, y]): V3 => [x, y, 0]), () => 1, [0, 0, 1])
    .map((r, i) => ({ ...r, rx: beak[i]![3], rz: beak[i]![2], c: i < 3 ? orange : ink }))
  tube(s, rings, { c: orange, segs: 16, square: 2.5 })
  // Inside, where one looks in.
  tube(s, along([[4.7, -0.28, 0], [6.6, -0.16, 0], [8.3, -0.24, 0]], (u) => 1.36 - u * 0.4, [0, 0, 1], 0.12), { c: MOUTH, stuff: STUFF.flat, segs: 8 })
  for (const z of sides) {
    puff(s, { ...FLAT, o: [7.1, 1.72, 0.62 * z] }, [0.34, 0.1, 0.12], ink, 6)
    const f = EYES[z < 0 ? 0 : 1]!
    lens(s, f, EYE + 0.11, ink, -0.04)
    lens(s, f, EYE, white, 0)
  }
}
export const EYE = 1.32
/** How far the white of an eye stands out, so far from its middle. */
export const bulge = (d: number): number => (1 - Math.min(1, d / EYE) ** 2) * EYE * 0.16
/** The frame of each eye: z out of it, y up. */
export const EYES: readonly Frame[] = [-1, 1].map((z) => {
  const a = 0.72 * z
  const n: V3 = [Math.cos(a) * 0.94, 0.34, Math.sin(a) * 0.94]
  const x: V3 = [-Math.sin(a), 0, Math.cos(a)]
  const y: V3 = [n[1] * x[2] - n[2] * x[1], n[2] * x[0] - n[0] * x[2], n[0] * x[1] - n[1] * x[0]]
  return { o: [2.7 + n[0] * 3.42, 1.0 + 0.95 + n[1] * 2.6, n[2] * 2.86], x, y: y[1] < 0 ? [-y[0], -y[1], -y[2]] : y, z: n }
})
/** A round that bulges a little. */
function lens(s: Sink, f: Frame, r: number, c: RGB, off: number, stuff: number = STUFF.flat, n = 18): void {
  const at = (k: number, q: number): V3 => atIn(f, [Math.cos((k / n) * Math.PI * 2) * r * q, Math.sin((k / n) * Math.PI * 2) * r * q, off + (1 - q * q) * r * 0.16])
  for (let k = 0; k < n; k++) {
    tri(s, at(0, 0), at(k, 0.6), at(k + 1, 0.6), f.z, c, stuff)
    s.quad(at(k, 0.6), at(k, 1), at(k + 1, 1), at(k + 1, 0.6), f.z, c, stuff)
  }
}

/** Where the lower half of the beak hangs, in the head's frame; the way over it from its tip to where he stands. */
export const HINGE: V3 = [4.5, -0.55, 0]
export const TONGUE: readonly V3[] = [[5.75, -1.5, 0], [5.2, -0.75, 0], [4.4, -0.2, 0], [3.4, 0.08, 0], [2.7, 0.14, 0]]
function jaw(s: Sink): void {
  const line = [[-0.5, -0.2, 0.3, 1.35], [1.2, -0.18, 0.34, 1.42], [2.8, -0.2, 0.34, 1.36], [4.2, -0.5, 0.32, 1.16], [5.1, -1.1, 0.27, 0.9], [5.75, -1.85, 0.12, 0.5]] as const
  const rings = along(line.map(([x, y]): V3 => [x, y, 0]), () => 1, [0, 0, 1]).map((r, i) => ({ ...r, rx: line[i]![3], rz: line[i]![2], c: i < 3 ? orange : ink }))
  tube(s, rings, { c: orange, segs: 14, square: 3 })
  tube(s, along([[-0.3, 0.13, 0], [1.6, 0.17, 0], [3.4, 0.05, 0]], (u) => 1.1 - u * 0.3, [0, 0, 1], 0.09), { c: MOUTH, stuff: STUFF.flat, segs: 10 })
}
function pupil(s: Sink): void {
  lens(s, FLAT, 0.56, ink, 0.05)
  lens(s, { ...FLAT, o: [-0.17, 0.2, 0.09] }, 0.16, white, 0.06, STUFF.flat, 8)
}

export const BODY: Prop = { id: 'coast-giant', draw: body, seen: 1200 }
export const HEAD: Prop = { id: 'coast-giant-head', draw: head, seen: 1200 }
export const JAW: Prop = { id: 'coast-giant-jaw', draw: jaw, seen: 1200 }
export const PUPIL: Prop = { id: 'coast-giant-pupil', draw: pupil, seen: 1200 }

/** The neck through these points, in the frame `g`. */
export function neck(s: Sink, g: Frame, points: readonly V3[]): void {
  const first = dirIn(g, [0, 0, 1])
  const line: V3[] = []
  const get = (i: number): V3 => points[Math.max(0, Math.min(points.length - 1, i))]!
  for (let i = 0; i < points.length - 1; i++) for (let k = 0; k < 3; k++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    const t = k / 3
    line.push(atIn(g, [0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t * t
      + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t * t * t)) as unknown as V3))
  }
  line.push(atIn(g, get(points.length - 1)))
  tube(s, along(line, neckAt, first), { c: PINK, stuff: GLOSS, segs: 14, caps: false })
}
export { within }

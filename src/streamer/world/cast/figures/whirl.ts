import { type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show, type Skin } from '../craft/figure'

// The dust devil: one long strip of tin, painted as sand is, wound up into a funnel as the spring of a toy is, and let go. It stands on its point and turns, and the paint is off
// along both its edges. Nine joints one above the other hold it, so that it bends as it goes.

/** So high it is; and how wide at so many metres up. */
export const HIGH_ = 16
export const wideAt = (y: number): number => 0.75 + (Math.max(0, y) / HIGH_) ** 1.35 * 3.6
const N = 9, names = Array.from({ length: N }, (_, i) => `ring${i}`)
/** Where each joint is. */
export const JOINTS: readonly number[] = names.map((_, i) => ((i / (N - 1)) ** 1.15) * HIGH_)
/** How often it goes round, and how high it is after a part of all of that: closer together below. */
const TURNS = 6.8, up = (t: number): number => HIGH_ * t ** 1.22
const wound = (t: number, out = 0): V3 => { const a = t * TURNS * Math.PI * 2, y = up(t), r = wideAt(y) + out; return [Math.cos(a) * r, y, Math.sin(a) * r] }
const held = (p: V3): readonly [string, string, number] => {
  let i = 0
  while (i < N - 2 && JOINTS[i + 1]! < p[1]) i++
  return [names[i]!, names[i + 1]!, Math.max(0, Math.min(1, (p[1] - JOINTS[i]!) / (JOINTS[i + 1]! - JOINTS[i]!)))]
}
/** Half as wide as the strip is there: each turn lies a little over the next one below it, and the last ends in a point. */
const half = (t: number): number => (0.15 + 1.28 * t ** 0.3) * Math.min(1, (1 - t) * 26 + 0.12)
const strip: Skin<string, 'sand' | 'light' | 'dark'> = {
  stuff: 'tinplate', paint: ['sand', 'light', 'dark'], hold: held,
  line: {
    path: (t) => wound(t), r: 0.035, steps: 340, sides: 16,
    // It leans outwards, as the side of the funnel does.
    flat: (t) => { const a = t * TURNS * Math.PI * 2, k = half(t), lean = leans(t); return [Math.cos(a) * k * lean, k * Math.sqrt(1 - lean * lean), Math.sin(a) * k * lean] },
  },
}
const leans = (t: number): number => 0.12 + 0.3 * t
/** How far across the strip a point lies, -1 to 1, from the turn that is nearest; and how far it stands out of the middle of the sheet. */
const lies = (p: V3): { across: number; out: number } => {
  const a = (Math.atan2(p[2], p[0]) / (Math.PI * 2) + 1) % 1
  let least = { across: 9, out: 0 }
  for (let k = 0; k < TURNS; k++) {
    const t = (k + a) / TURNS
    if (t > 1) break
    const d = (p[1] - up(t)) / (half(t) * Math.sqrt(1 - leans(t) ** 2))
    if (Math.abs(d) < Math.abs(least.across)) least = { across: d, out: Math.hypot(p[0], p[2]) - wideAt(up(t)) - d * half(t) * leans(t) }
  }
  return { ...least, across: Math.max(-1.2, Math.min(1.2, least.across)) }
}
const across = (p: V3): number => lies(p).across
Object.assign(strip, {
  // Printed on it: a light stripe along its upper edge and a dark one along the lower; and a line is pressed into it.
  patch: (p: V3) => 0.36 - across(p), band: (p: V3) => across(p) + 0.42, seam: (p: V3) => across(p) * 0.8, // Nobody prints a sheet of tin on both sides, nor to its very edge.
  worn: (p: V3) => { const l = lies(p); return l.out < 0 ? 1 : 1.4 * Math.max(0, Math.abs(l.across) - 0.74) / 0.12 },
} satisfies Partial<Skin>)
const WHIRL = figure({
  id: 'whirl', cell: 0.42, reach: 17, bones: Object.fromEntries(names.map((n, i) => [n, [0, JOINTS[i]!, 0] as V3])) as Record<string, V3>, paints: { sand: 0xf4a365, light: 0xffc48c, dark: 0xd4834f }, skins: [strip],
})
/** `rings`: a frame for each of `JOINTS`, y along its axis. */
export const whirl = (s: Sink, rings: readonly Frame[]): void => show(s, WHIRL, Object.fromEntries(names.map((n, i) => [n, rings[i]!])))

const LEAF = figure({
  id: 'tinleaf', cell: 0.05, reach: 0.4, bones: { leaf: [0, 0, 0] }, paints: { paint: 0xffbf67 },
  skins: [{ stuff: 'tinplate', paint: 'paint', seam: (p) => p[2], worn: (p) => 0.55 * Math.max(0, (Math.hypot(p[0] / 0.3, p[2] / 0.14) - 0.75) / 0.25), sheet: { at: [0, 0, 0], out: [0, 1, 0], up: [1, 0, 0], outline: [[0, 0.31], [0.055, 0.24], [0.1, 0.16], [0.128, 0.08], [0.14, 0], [0.12, -0.09], [0.09, -0.16], [0, -0.27], [-0.09, -0.16], [-0.12, -0.09], [-0.14, 0], [-0.128, 0.08], [-0.1, 0.16], [-0.055, 0.24]], thick: 0.014, bulge: 0.035 } }],
})
/** Something that goes round with it. */
export const tinLeaf = (s: Sink, f: Frame, colour?: readonly [number, number, number]): void => show(s, LEAF, { leaf: f }, { paints: colour && [colour] })

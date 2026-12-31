import { atIn, dice, hex, mix3, mul, turned, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { LETTERS as LOGO } from '../../../builds/titles/Logo'
import { Distant } from '../../../roll/props/kit'
import { kraft } from '../../things/packing'
import { STUFF, type LooseKind } from '../../types'
import { cutout, round, traced, type P2 } from './shape'

// BIG on CHEESE: nine letters of the logo, as tall as a house, of cheese in its red wax. One goes straight through them.

const wax: RGB = hex(0xe0341f)
const milk: RGB = hex(0xfffbe3)
const crumb = [hex(0xf98a10), hex(0xffd640)]
const cream = [hex(0xffa733), hex(0xffe098)]

export const LETTER = { wide: 4, high: 4.4, thick: 1.2 } as const
/** Into so many straight pieces each curve of the logo goes: at the very first look nobody sees a corner. */
const FINE = 8
type Glyph = keyof typeof LOGO
/** Where the cheese has holes right through, in parts of a letter: across from its left, up from its foot, radius in metres. With its
 * bevel (0.13 m more) a hole has to stay inside the bevel of the edge, or the front tears. */
const HOLES: Partial<Record<Glyph, readonly (readonly [number, number, number])[]>> = {
  C: [[0.21, 0.33, 0.27], [0.31, 0.795, 0.2]], H: [[0.2, 0.24, 0.3], [0.79, 0.68, 0.24]], E: [[0.24, 0.8, 0.26], [0.2, 0.17, 0.2]],
  S: [[0.75, 0.32, 0.26]], B: [[0.18, 0.142, 0.22]], G: [[0.16, 0.42, 0.24]],
}

/** A letter of the logo, its middle at the origin, its front to +x. */
export function letter(s: Sink, c: Glyph, wide: number = LETTER.wide, big = false): void {
  const { d } = LOGO[c]
  const mould = !(s instanceof Distant)
  const all = traced(d, 1, 4, mould && 'CSG'.includes(c) ? 24 : FINE)
  const xs = all[0].map((p) => p[0]), ys = all[0].map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const fit = (p: P2): P2 => [((p[0] - x0) / (x1 - x0) - 0.5) * wide, ((p[1] - y0) / (y1 - y0) - 0.5) * LETTER.high]
  const [outline, ...own] = all.map((r) => r.map(fit))
  const holes = [...own, ...(HOLES[c] ?? []).map(([u, v, r]) =>
    round((u - 0.5) * wide, (v - 0.5) * LETTER.high, r, mould ? 24 : 14, u * 9))]
  // The whole plane has one normal and one linear wash, regardless of how the holes divide it.
  const [bottom, top] = big ? cream : crumb
  const face = (_: number, up: number): RGB => mix3(bottom, top, up / LETTER.high + 0.5)
  cutout(s, turned([0, 0, 0], 0), outline, {
    thick: LETTER.thick, front: face, back: face, edge: wax, holes, bevel: 0.13, mould,
    lip: (x, y) => mix3(face(x, y), milk, 0.55), stuff: STUFF.gloss, side: STUFF.gloss, rear: { c: kraft, stuff: STUFF.liner },
  })
  if (!mould) return
  taped(s, [outline!, ...holes], wide, c.charCodeAt(0))
  if (c === 'H') print(s, face)
}

/** Behind they are cardboard that somebody has glued on, and held with tape until it was dry. The tape is still there. */
function taped(s: Sink, rings: readonly (readonly P2[])[], wide: number, seed: number): void {
  // How far inside a point is, less than nothing outside, and which way the nearest edge runs.
  const depth = (x: number, y: number): readonly [far: number, along: number] => {
    let far = Infinity, along = 0, in_ = false
    for (const r of rings) r.forEach(([a, b], i) => {
      const [c, d] = r[(i + 1) % r.length]!, [u, v] = [c - a, d - b], t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) / (u * u + v * v || 1))), l = Math.hypot(x - a - u * t, y - b - v * t)
      if (l < far) [far, along] = [l, Math.atan2(v, u)]
      if (b > y !== d > y && x < a + (u * (y - b)) / v) in_ = !in_
    })
    return [in_ ? far : -far, along]
  }
  const put: P2[] = [], half = LETTER.thick / 2
  for (let i = 0; i < 160 && put.length < 4; i++) {
    const [x, y] = [(dice(seed + i * 3) - 0.5) * wide, (dice(seed + i * 3 + 1) - 0.5) * LETTER.high], [far, along] = depth(x, y)
    if (far < 0.36 || put.some(([a, b]) => Math.hypot(a - x, b - y) < 1.5)) continue
    put.push([x, y])
    // Across the bar it is on, a little askew, torn off at both ends.
    const f = turned([-half - 0.007, y, -x], 0), a = along + Math.PI / 2 + (dice(seed + i) - 0.5) * 0.5, long = Math.min(0.62, far - 0.03), broad = 0.17
    const p = (u: number, v: number): V3 => atIn(f, [0, u * Math.sin(a) + v * Math.cos(a), -(u * Math.cos(a) - v * Math.sin(a))])
    const n = 5
    for (let k = 0; k < n; k++) {
      const [v, w] = [-broad + (2 * broad * k) / n, -broad + (2 * broad * (k + 1)) / n], end = (j: number, q: number): number => q * (long - 0.05 * (j % 2) - 0.03 * dice(seed + i + j * 7 + q))
      s.quad(p(end(k, -1), v), p(end(k + 1, -1), w), p(end(k + 1, 1), w), p(end(k, 1), v), [-1, 0, 0], TAPE, STUFF.tape)
    }
  }
}
const TAPE: RGB = hex(0xb98f55)

// Just where a thumb picked it up. Broken ridges of oil lie flat on the face.
function print(s: Sink, tint: (x: number, y: number) => RGB) {
  for (let k = 1; k <= 8; k++) {
    const point = (i: number, more = 0): V3 => {
      const a = i * Math.PI / 11 + k * 0.07
      const r = 0.021 * k + more * 0.009 + 0.005 * Math.sin(3 * a + 0.31 * k)
      const y = 1.26 * r * Math.sin(a)
      return [LETTER.thick / 2 + 0.003, 0.15 + y, 1.08 + 0.36 * y + r * Math.cos(a)]
    }
    for (let i = 0; i < 22; i++) {
      if ((k + i * 7) % 17 === 0 || k + i > 26) continue
      const a = point(i), c = mul(tint(-a[2], a[1]), 0.885 + 0.01 * k)
      s.quad(a, point(i + 1), point(i + 1, 1), point(i, 1), [1, 0, 0], c, STUFF.matt)
    }
  }
}

/** The nine of them: C H E E S E, and B I G on top. */
const WORD = [...'CHEESEBIG'] as Glyph[]
const WIDE: Partial<Record<Glyph, number>> = { B: 4.6, I: 2.6, G: 4.8 }
export const KINDS: readonly LooseKind[] = WORD.map((c, i) => {
  const wide = WIDE[c] ?? LETTER.wide
  return {
    id: `letter ${i}`, shape: 'box', half: [LETTER.thick / 2, LETTER.high / 2, wide / 2 - 0.05], mass: 0.35, bounce: 0.25, noise: `letter ${i}`, back: 0,
    draw: (s) => letter(s, c, wide, i > 5),
  }
})
/** The places in the row: how far across from its middle, how high its foot, and how crooked. The last three carry BIG. */
export const ROW: readonly { across: number; up: number; turn: number }[] = [
  ...[-10.7, -6.4, -2.1, 2.1, 6.4, 10.7].map((across, i) => ({ across, up: 0, turn: [0.05, -0.04, 0.03, -0.05, 0.04, -0.03][i] })),
  ...[-4.1, 0.1, 4.4].map((across, i) => ({ across, up: LETTER.high, turn: [-0.04, 0.05, -0.03][i] })),
]

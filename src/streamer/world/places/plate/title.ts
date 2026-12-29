import { hex, mix3, turned, type RGB, type Sink } from '../../../deadwatch/ending/mesh'
import { LETTERS as LOGO } from '../../../builds/titles/Logo'
import { STUFF, type LooseKind, type Site } from '../../types'
import { TOP } from './ground'
import { cutout, round, traced, type P2 } from './shape'

// BIG on CHEESE: nine letters of the logo, as tall as a house, of cheese in its red wax. One goes straight through them.

const wax: RGB = hex(0xe0341f)
const milk: RGB = hex(0xfffbe3)
const crumb: readonly RGB[] = [0xff9a1c, 0xffb924, 0xffd433, 0xffec62].map(hex)
const cream: readonly RGB[] = [0xffdc94, 0xffeec2, 0xfffaee, 0xffffff].map(hex)
const wash = (of: readonly RGB[], u: number): RGB => {
  const k = Math.min(of.length - 1.001, Math.max(0, u * (of.length - 1)))
  const i = Math.floor(k)
  return mix3(of[i], of[i + 1], k - i)
}

export const LETTER = { wide: 4, high: 4.4, thick: 1.2 } as const
type Glyph = keyof typeof LOGO
/** Where the cheese has holes right through, in parts of a letter: across from its left, up from its foot, radius in metres. */
const HOLES: Partial<Record<Glyph, readonly (readonly [number, number, number])[]>> = {
  C: [[0.17, 0.3, 0.27], [0.33, 0.87, 0.2]], H: [[0.2, 0.24, 0.3], [0.79, 0.68, 0.24]], E: [[0.24, 0.8, 0.26], [0.2, 0.17, 0.2]],
  S: [[0.75, 0.32, 0.26]], B: [[0.16, 0.12, 0.22]], G: [[0.16, 0.42, 0.24]],
}

/** A letter of the logo, its middle at the origin, its front to +x. */
export function letter(s: Sink, c: Glyph, wide: number = LETTER.wide, big = false): void {
  const { d } = LOGO[c]
  const all = traced(d, 1, 3)
  const xs = all[0].map((p) => p[0]), ys = all[0].map((p) => p[1])
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const fit = (p: P2): P2 => [((p[0] - x0) / (x1 - x0) - 0.5) * wide, ((p[1] - y0) / (y1 - y0) - 0.5) * LETTER.high]
  const [outline, ...own] = all.map((r) => r.map(fit))
  const holes = [...own, ...(HOLES[c] ?? []).map(([u, v, r]) => round((u - 0.5) * wide, (v - 0.5) * LETTER.high, r, 9, u * 9))]
  const face = (_: number, up: number): RGB => wash(big ? cream : crumb, up / LETTER.high + 0.5)
  cutout(s, turned([0, 0, 0], 0), outline, { thick: LETTER.thick, front: face, back: face, edge: wax, holes, bevel: 0.13, lip: milk, stuff: STUFF.cheese, side: STUFF.gloss })
}

/** Which note of the tune each one is when it comes down: noise asks for `letter 0` to `letter 8`. */
export const kinds: readonly LooseKind[] = [...'CHEESEBIG'].map((c, i) => {
  const big = i > 5
  const wide = big ? { B: 4.6, I: 2.6, G: 4.8 }[c]! : LETTER.wide
  return {
    id: `letter ${i}`, shape: 'box', half: [LETTER.thick / 2, LETTER.high / 2, wide / 2 - 0.05], mass: 0.35, bounce: 0.25, noise: `letter ${i}`, back: 0,
    draw: (s) => letter(s, c as Glyph, wide, big),
  }
})
/** Where each stands: across from the middle of the row, how high its foot, and how crooked. */
export const ROW: readonly { across: number; up: number; turn: number }[] = [
  ...[-10.7, -6.4, -2.1, 2.1, 6.4, 10.7].map((across, i) => ({ across, up: 0, turn: [0.05, -0.04, 0.03, -0.05, 0.04, -0.03][i] })),
  ...[-4.1, 0.1, 4.4].map((across, i) => ({ across, up: LETTER.high, turn: [-0.04, 0.05, -0.03][i] })),
]

/** Sets the title down round (x, z), to be read by somebody who comes along `yaw`. */
export function title(site: Site, x: number, z: number, yaw: number): void {
  const look = yaw + Math.PI
  for (const [i, k] of kinds.entries()) {
    const { across, up, turn } = ROW[i]
    site.loose(k, x + Math.sin(yaw) * across, z + Math.cos(yaw) * across, { abs: true, y: TOP + up + LETTER.high / 2, yaw: look + turn })
  }
}

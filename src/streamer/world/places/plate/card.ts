import { plainly } from '../../draw/kept'
import { kraft, seal } from '../../things/packing'
import { atIn, box, dice, FLOATS, hex, mul, Sink, turned, type Frame, type RGB, type V3 } from '../../../deadwatch/ending/mesh'
import { write } from '../../signs'
import { STUFF } from '../../types'
import { cutout, type P2 } from './shape'

// Cardboard: what CAR GAME (1) is made of. The word is the drawing.

/** Metres: how thick a sheet is. */
export const THICK = 0.25
export const card: RGB = kraft
/** Where it was torn, and what is on its other side. */
export const torn: RGB = hex(0xf6d9ab)
export const rough: RGB = hex(0x908062)
export const marker: RGB = hex(0x2a2230)
const plain = turned([0, 0, 0], 0)

/** The front (or the back) of a thing that faces +x, as a page to write on: x across, y up, z out of it. */
export const page = (f: Frame, at: V3, back = false): Frame => back
  ? { o: atIn(f, at), x: f.z, y: f.y, z: mul(f.x, -1) } : { o: atIn(f, at), x: mul(f.z, -1), y: f.y, z: f.x }

/** A word in marker pen, its middle at the page's: capitals `high` metres; where the sheet is too narrow the last letters are squeezed. */
export function word(s: Sink, f: Frame, text: string, high: number, colour: RGB = marker, wide = Infinity, seed = text.length): void {
  write(s, f, text, { high, colour, seed, fat: 0.62, stuff: colour === marker ? STUFF.marker : undefined, ...(wide < Infinity && { wide, crowd: true }) })
}

/** A hand-torn rectangle: `wide` by `high`, its foot at 0, the middle of it across at 0. */
export function sheet(wide: number, high: number, seed = 1, wild = 0.12): P2[] {
  const out: P2[] = [[-wide / 2, 0], [wide / 2, 0]]
  const edge = (a: P2, b: P2, n: number, k: number): void => {
    for (let i = 1; i < n; i++) {
      const u = i / n + (dice(seed * 31 + k * 7 + i) - 0.5) * 0.3 / n
      const off = (dice(seed * 17 + k * 13 + i * 3) - 0.5) * 2 * wild
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
      const l = Math.hypot(dx, dy)
      out.push([a[0] + dx * u + (dy / l) * off, a[1] + dy * u - (dx / l) * off])
    }
    out.push(b)
  }
  const top = (k: number): number => high + (dice(seed * 5 + k) - 0.5) * 2 * wild
  const [r, l]: P2[] = [[wide / 2 + (dice(seed) - 0.5) * wild, top(1)], [-wide / 2 + (dice(seed + 9) - 0.5) * wild, top(2)]]
  edge([wide / 2, 0], r, Math.max(2, Math.round(high / 2.2)), 1)
  edge(r, l, Math.max(3, Math.round(wide / 1.3)), 2)
  edge(l, [-wide / 2, 0], Math.max(2, Math.round(high / 2.2)), 3)
  out.pop()
  return out
}

/** A cut sheet of it, its foot at the frame's origin. */
export function board(s: Sink, f: Frame, outline: readonly P2[], holes: readonly (readonly P2[])[] = [], tint: RGB = card, thick = THICK): void {
  cutout(s, f, outline, { thick, front: tint, back: mul(tint, 0.93), edge: torn, holes, stuff: STUFF.liner, side: STUFF.card })
}

/** A box, taped shut, its middle at the origin: `half` of its sides. The words go on its four sides. */
export function carton(s: Sink, half: V3, tint: RGB = card, f: Frame = plain): void {
  box(s, f, half, tint, STUFF.card)
  seal(s, f, half)
}

/** In its frame, before it ever falls over. The plain kraft and tape of a flat have room for two coordinates
 * in their tint. A negative third channel says how dark the kraft is, or how thick a cut (surface.ts). */
export function flatPart(draw: (s: Sink) => void): Sink {
  const s = new Sink()
  draw(s)
  const d = s.data
  for (let i = 0; i < s.n; i += FLOATS) {
    const material = plainly(d[i + 9]!)
    if (material === STUFF.liner || material === STUFF.tape) {
      const red = d[i + 6]
      d[i + 6] = Math.abs(d[i + 3]) > 0.5 ? -d[i + 2] : d[i]
      d[i + 7] = d[i + 1]
      d[i + 8] = -red
    } else if (material === STUFF.card) {
      // Each cutout side is one quad. Its first edge runs round the house, its last across the sheet.
      const length = (j: number) => Math.hypot(d[j] - d[i], d[j + 1] - d[i + 1], d[j + 2] - d[i + 2])
      const along = length(i + FLOATS), thick = length(i + 5 * FLOATS)
      for (const k of [0, 1, 2, 3, 4, 5]) {
        const j = i + k * FLOATS
        d[j + 6] = k === 1 || k === 2 || k === 4 ? along : 0
        d[j + 7] = k === 2 || k >= 4 ? thick : 0
        d[j + 8] = -thick
      }
      i += 5 * FLOATS
    }
  }
  return s
}

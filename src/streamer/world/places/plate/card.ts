import { atIn, box, dice, hex, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { write } from '../../../roll/strokes'
import { STUFF } from '../../types'
import { cutout, type P2 } from './shape'

// Cardboard: what CAR GAME (1) is made of. The word is the drawing.

/** Metres: how thick a sheet is. */
export const THICK = 0.25
export const card: RGB = hex(0xcb824d)
/** Where it was torn, and what is on its other side. */
export const torn: RGB = hex(0xf2d3a2)
export const rough: RGB = hex(0xb87343)
export const marker: RGB = hex(0x2a2230)
export const tape: RGB = hex(0xf3dfae)
const plain = turned([0, 0, 0], 0)

/** The front (or the back) of a thing that faces +x, as a page to write on: x across, y up, z out of it. */
export const page = (f: Frame, at: V3, back = false): Frame => back
  ? { o: atIn(f, at), x: f.z, y: f.y, z: mul(f.x, -1) } : { o: atIn(f, at), x: mul(f.z, -1), y: f.y, z: f.x }

/** A word in marker pen, its middle at the page's: capitals `high` metres, squeezed where the sheet is too narrow for it. */
export function word(s: Sink, f: Frame, text: string, high: number, colour: RGB = marker, room = Infinity): void {
  const wide = text.length * 0.95 * high
  const k = Math.min(1, room / wide)
  write(s, { ...f, x: mul(f.x, k) }, [text], high / 6, colour, 0.5)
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
  cutout(s, f, outline, { thick, front: tint, back: mul(tint, 0.93), edge: torn, holes, stuff: STUFF.card, side: STUFF.card })
}

/** A box, taped shut, its middle at the origin: `half` of its sides. The words go on its four sides. */
export function carton(s: Sink, half: V3, tint: RGB = card, f: Frame = plain): void {
  box(s, f, half, tint, STUFF.card)
  const [x, y, z] = half
  for (const k of [-1, 1]) {
    box(s, { ...f, o: atIn(f, [0, k * (y + 0.004), 0]) }, [x * 1.004, 0.006, z * 0.13], tape, STUFF.paper)
    box(s, { ...f, o: atIn(f, [k * (x + 0.004), y * 0.72, 0]) }, [0.006, y * 0.28, z * 0.13], tape, STUFF.paper)
  }
}

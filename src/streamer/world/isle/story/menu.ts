import { hex, Sink, stamp, type Frame } from '../../../deadwatch/ending/mesh'
import { cutout, type P2 } from '../../places/plate/shape'
import { INK, write } from '../../signs'
import { STUFF } from '../../types'

// What the arrow has in mind with the mountain: it clicks with its other side, and a small menu hangs there, as over any bin. That one line is all anybody has to know of it.

export const ROWS = ['Open', 'Rename', 'Empty Trash'] as const
/** Everything is drawn as if the window it belongs to were ten units high: how wide it is and how high a row, how far its rows are from its edge; and its line. */
const H = 10, WIDE = 10.6, ROW = 2, PAD = 0.5, LINE = 0.26
/** Where the arrow's point goes for a row, from the menu's upper left corner, in parts of the window's height. */
export const rowAt = (i: number): P2 => [(WIDE - 1.5) / H, (-PAD - (i + 0.5) * ROW) / H]

const paper = hex(0xfffaf0), chosen = hex(0xffc93a)
const oblong = (l: number, b: number, r: number, t: number, round: number): P2[] => ([[r - round, t - round], [l + round, t - round], [l + round, b + round], [r - round, b + round]] as const)
  .flatMap(([x, y], k) => [0, 1, 2, 3, 4].map((i): P2 => { const a = ((k + i / 4) * Math.PI) / 2; return [x + Math.cos(a) * round, y + Math.sin(a) * round] }))
const front = (w: number): Frame => ({ o: [0, 0, w], x: [0, 0, 1], y: [0, 1, 0], z: [-1, 0, 0] })

const kept = new Map<number, Sink>()
function made(on: number): Sink {
  const s = new Sink(), high = 2 * PAD + ROWS.length * ROW, { screen } = STUFF
  cutout(s, front(0), oblong(0, -high, WIDE, 0, 0.45), { thick: 0.45, front: INK, edge: INK, stuff: screen, side: screen })
  cutout(s, front(0.12), oblong(LINE, LINE - high, WIDE - LINE, -LINE, 0.28), { thick: 0.45, front: paper, edge: paper, stuff: screen, side: screen })
  ROWS.forEach((row, i) => {
    const top = -PAD - i * ROW
    if (i === on) cutout(s, front(0.18), oblong(LINE, top - ROW, WIDE - LINE, top, 0.12), { thick: 0.45, front: chosen, edge: chosen, stuff: screen, side: screen })
    write(s, { o: [0.95, top - 0.36, i === on ? 0.46 : 0.38], x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1] }, row, { high: 1.12, wobble: 0.35, fat: i === on ? 0.76 : 0.6, colour: INK, stuff: screen, middle: false, seed: i + 5 })
  })
  return s
}
/** Its upper left corner is the frame's origin, `high` the height of the window it belongs to; `on`: the row the arrow is at, -1 for none. */
export function menu(sink: Sink, f: Frame, high: number, open: number, on: number): void {
  if (!kept.has(on)) kept.set(on, made(on))
  // It comes down from its upper edge.
  const u = Math.min(1, open)
  stamp(sink, kept.get(on)!, { ...f, y: [f.y[0] * u, f.y[1] * u, f.y[2] * u] }, high / H)
}

import { add, atIn, box, clamp, hex, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { write } from '../../signs'
import { coloured } from './colour'

// A window that asks something, eight metres wide, and stands in the world like a wall.

const FLAT = 3
export const WIDE = 8, HIGH = 4.5
const line: RGB = hex(0x1d1b2c), paper: RGB = [1, 1, 1], blue: RGB = hex(0x2374de), grey: RGB = hex(0xe6e9ef)

export interface Asked { text: string; buttons: readonly [string, string] }
/** The middle of button `i` in the window's own frame: across to the right as one reads, up from its middle. */
export const button = (i: number): readonly [number, number] => [i ? 2.3 : -2.1, -1.35]

type Slab = (x: number, y: number, w: number, h: number, z: number, c: RGB, stuff?: number, tinted?: boolean) => void
/** The empty window, with its bar and its three buttons that do nothing. `big`: how much larger than eight metres. */
function pane(s: Sink, f: Frame, open: number, big = 1): { g: Frame; slab: Slab; whole: boolean } {
  const k = big * (open < 1 ? 1 - (1 - open) ** 3 : 1)
  const g: Frame = { ...f, x: mul(f.x, k), y: mul(f.y, k) }
  const slab: Slab = (x, y, w, h, z, c, stuff = FLAT, tinted = false) => {
    const from = s.n
    const p = (u: number, v: number): V3 => atIn(g, [x + u * w, y + v * h, z])
    s.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.z, c, stuff)
    if (tinted) coloured(s, from)
  }
  // Its shadow side and its edge give it a body.
  box(s, { ...f, o: add(f.o, f.z, -0.12) }, [(WIDE / 2 + 0.09) * k, (HIGH / 2 + 0.09) * k, 0.1], line, FLAT)
  slab(0, 0, WIDE / 2, HIGH / 2, 0, paper)
  slab(0, HIGH / 2 - 0.42, WIDE / 2, 0.42, 0.012, blue, FLAT, true)
  // Close, make large, make small: none of them does anything.
  for (let i = 0; i < 3; i++) {
    slab(WIDE / 2 - 0.45 - i * 0.62, HIGH / 2 - 0.42, 0.23, 0.23, 0.02, paper)
    if (i === 0) for (const a of [1, -1]) {
      const p = (u: number, v: number): V3 => atIn(g, [WIDE / 2 - 0.45 + u, HIGH / 2 - 0.42 + v * a, 0.03])
      s.quad(p(-0.15, -0.1), p(-0.1, -0.15), p(0.15, 0.1), p(0.1, 0.15), f.z, line, FLAT)
    }
  }
  return { g, slab, whole: k >= 0.6 * big }
}

/** Something is on its way from one folder to another: what, how often so far, and how far it is, 0 to 1. */
export function movingWindow(s: Sink, f: Frame, text: string, count: string, u: number, open: number, big: number): void {
  const { g, slab, whole } = pane(s, f, open, big)
  if (!whole) return
  const says = (y: number, what: string, high: number): void =>
    void write(s, { ...g, o: atIn(g, [0, y, 0.02]) }, what, { high, colour: line, wobble: 0.1, wide: 7, lines: 1, fat: 0.6 })
  says(0.75, text, 0.8)
  slab(0, -0.32, 3.2, 0.36, 0.02, line)
  slab(0, -0.32, 3.12, 0.28, 0.03, paper)
  // Its bar goes in lumps, as they do.
  for (let i = 0; i < Math.round(clamp(u) * 12); i++) slab(-3.12 + 0.26 + i * 0.52, -0.32, 0.2, 0.2, 0.04, blue, FLAT, true)
  says(-1.4, count, 0.72)
}

/** `f`: its middle, x to the right as one reads, y up, z towards whoever reads. `open` from 0 to 1; `hot` is the button under the arrow. */
export function osWindow(s: Sink, f: Frame, { text, buttons }: Asked, open: number, hot: number, press = 0): void {
  const { g, slab, whole } = pane(s, f, open)
  if (!whole) return
  write(s, { ...g, o: atIn(g, [-0.1, 0.42, 0.02]) }, text, { high: 0.66, colour: line, wobble: 0.12, wide: 7, lines: 2, fat: 0.6 })
  buttons.forEach((name, i) => {
    const [x, y] = button(i)
    const down = i === hot ? press * 0.05 : 0
    slab(x, y, 1.27, 0.42, 0.02, i === hot ? blue : line, FLAT, i === hot)
    slab(x, y - down, 1.2, 0.36, 0.03, i === hot ? hex(0xd5e5fb) : grey, FLAT, i === hot)
    write(s, { ...g, o: atIn(g, [x, y - down, 0.04]) }, name, { high: 0.42, colour: line, wobble: 0.1, wide: 2.2, lines: 1, fat: 0.6 })
  })
}
/** Where the point of the arrow has to be to be on button `i`. */
export const onButton = (f: Frame, i: number): V3 => atIn(f, [button(i)[0] + 0.25, button(i)[1] - 0.05, 0.25])
export const popped = (t: number): number => clamp(t / 0.16)

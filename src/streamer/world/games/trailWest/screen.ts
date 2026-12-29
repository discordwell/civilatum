import { atIn } from '../../../deadwatch/ending/mesh'
import { frameOf } from '../../ride/cars'
import type { Car, Shot, State, V3 } from '../../types'
import { aboard, pegFrame } from './crew'
import { letters, long } from './letters'
import type { Run } from './run'
import { nameOf, TYPE } from './words'

// What lies over the picture, dot by dot on the same 240 by 150: three numbers at the top, the storyteller's line at the bottom,
// the names of the four, and at the end the list.

export const [WIDE, HIGH] = [240, 150]
/** The streamer's face begins here. */
const FACE = 189
const WHITE = 0xffffff, YELLOW = 0xffff55, BLACK = 0
/** As the pegs are painted (draw/peg.ts). */
export const PAINTS = [0xff5555, 0xffff55, 0x55ff55, 0xff55ff, 0x55ffff, 0xffffff, 0x5555ff, 0xaaaaaa]
type Dot = (x: number, y: number, colour: number) => void

const pad = (v: number, n: number): string => String(Math.round(v)).padStart(n)

export function screen(r: Run, s: State, shot: Shot, dot: Dot): void {
  const box = (x0: number, y0: number, x1: number, y1: number, c: number): void => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) dot(x, y, c) }
  const write = (text: string, x: number, y: number, c: number): void => letters(text, x, y, (a, b) => dot(a, b, c))

  // The numbers.
  box(0, 0, WIDE, 11, BLACK)
  const west = Math.max(0, Math.min(560, 270 - s.ride.at[0]))
  const fuel = `FUEL ${pad(r.fuel, 3)}`
  write(fuel, 4, 2, r.fuel > 100 || r.fuel < 1 ? YELLOW : WHITE)
  write(`WEST ${pad(west, 3)}`, 66, 2, WHITE)
  const riding = r.tower.length + r.team.length || 1
  write(`OXEN ${riding}`, 128, 2, r.now === 'floats' && r.tower.length === r.best && r.best > 1 ? YELLOW : WHITE)
  // A little sun that goes from left to right, an hour at a time.
  box(180, 9, 236, 10, WHITE)
  if (r.hour < 12) {
    const x = 180 + Math.round((r.hour / 11) * 50), y = 8 - Math.round(Math.sin(((r.hour + 0.5) / 12) * Math.PI) * 6)
    box(x + 1, y - 1, x + 5, y + 1, YELLOW)
  }

  names(r, s, shot, dot)
  if (r.list.length) list(r, s, box, write)

  // The line.
  if (!r.line) return
  const { text, tick } = r.line
  const shown = text.slice(0, Math.floor(((s.tick - tick) / 60) * TYPE.speed) + 1)
  box(0, HIGH - 17, FACE, HIGH, BLACK)
  write(shown, 4, HIGH - 12, WHITE)
  if ((s.tick >> 4) % 2) box(5 + long(shown) + 2, HIGH - 12, 5 + long(shown) + 7, HIGH - 5, WHITE)
}

/** Over their heads at the beginning, when one of them does something, and when he falls in. */
function names(r: Run, s: State, shot: Shot, dot: Dot): void {
  const f = frameOf(s.ride as Car)
  const first = s.tick < 330
  const lean = r.now === 'floats' && !r.float.round ? r.float.a : 0
  const put = (who: number, at: V3): void => {
    const p = shot.see(at)
    if (!p) return
    const name = nameOf(s, who)
    const x = Math.round((p.x / shot.w) * WIDE - long(name) / 2), y = Math.round((p.y / shot.h) * HIGH - 8)
    if (x < 1 || x + long(name) > WIDE - 1 || y < 12) return
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) letters(name, x + a, y + b, (i, j) => dot(i, j, BLACK))
    letters(name, x, y, (i, j) => dot(i, j, PAINTS[who % PAINTS.length]!))
  }
  aboard(r.pegs).forEach((p, i) => {
    // One above the other, or nobody can read them.
    if (first) put(p.who, atIn(pegFrame(f, p, i, lean), [0, 1.9 + [1.9, 0.2, 0, 1.6][i]!, 0]))
  })
}

/** At the end: a line every 0.4 s, and then nothing more. */
function list(r: Run, s: State, box: (x0: number, y0: number, x1: number, y1: number, c: number) => void, write: (text: string, x: number, y: number, c: number) => void): void {
  const n = r.list.filter((l) => l.tick <= s.tick).length
  if (!n) return
  box(4, 20, 4 + 6 * 23 + 6, 26 + n * 11, BLACK)
  r.list.slice(0, n).forEach((l, i) => write(l.text, 9, 25 + i * 11, i ? WHITE : YELLOW))
}

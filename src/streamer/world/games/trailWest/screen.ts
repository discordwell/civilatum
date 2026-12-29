import { atIn } from '../../../deadwatch/ending/mesh'
import { frameOf } from '../../ride/cars'
import type { Car, Shot, State, V3 } from '../../types'
import { aboard, pegFrame } from './crew'
import { letters, long } from './letters'
import { loading } from './loading'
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

  loading(r, s, shot, WIDE, HIGH, dot)
  // The numbers.
  box(0, 0, WIDE, 11, BLACK)
  const west = Math.max(0, Math.min(572, 286 - s.ride.at[0]))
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

/** Over their heads at the beginning, each on a line of its own with a thread down to him. */
function names(r: Run, s: State, shot: Shot, dot: Dot): void {
  if (r.off < 2 || r.first > 300) return
  const f = frameOf(s.ride as Car)
  const heads = aboard(r.pegs).flatMap((p, i) => {
    const q = shot.see(atIn(pegFrame(f, p, i, 0, r.room), [0, 2.3, 0]) as V3)
    return q ? [{ who: p.who, x: Math.round((q.x / shot.w) * WIDE), y: Math.round((q.y / shot.h) * HIGH) }] : []
  }).sort((a, b) => b.x - a.x)
  const top = Math.min(...heads.map((h) => h.y)) - 11
  heads.forEach(({ who, x, y }, k) => {
    const name = nameOf(s, who), c = PAINTS[who % PAINTS.length]!
    const [left, row] = [Math.max(2, Math.min(FACE - long(name), x - 3)), top - k * 9]
    if (row < 12) return
    for (let j = row + 8; j < y; j += 2) dot(x, j, c)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) letters(name, left + a, row + b, (i, j) => dot(i, j, BLACK))
    letters(name, left, row, (i, j) => dot(i, j, c))
  })
}

/** At the end: a line every 0.4 s, and then nothing more. */
function list(r: Run, s: State, box: (x0: number, y0: number, x1: number, y1: number, c: number) => void, write: (text: string, x: number, y: number, c: number) => void): void {
  const n = r.list.filter((l) => l.tick <= s.tick).length
  if (!n) return
  const wide = Math.max(...r.list.map((l) => long(l.text))) + 10
  box(WIDE - 6 - wide, 17, WIDE - 6, 22 + n * 11, BLACK)
  r.list.slice(0, n).forEach((l, i) => write(l.text, WIDE - 1 - wide, 22 + i * 11, i ? WHITE : YELLOW))
}

import { atIn } from '../../../deadwatch/ending/mesh'
import { frameOf } from '../../ride/cars'
import { ROWS } from '../../draw/old'
import type { Car, Shot, State, V3 } from '../../types'
import { TINT } from './course'
import { aboard, pegFrame } from './crew'
import { COLOURS } from './draw/peg'
import { letters, long } from './letters'
import { loading } from './loading'
import type { Run } from './run'
import { nameOf, TYPE } from './words'

// What lies over the picture, in the same big dots: three numbers at the top, the storyteller's line at the bottom, the names
// of the four, and at the end the list.

/** How many dots the picture has: as many as the painter gives it (draw/paint.ts), but never fewer than a line of words needs. */
export function dotsOf(w: number, h: number, scale: number): readonly [wide: number, high: number] {
  const dot = Math.max(2, Math.round((h * scale) / ROWS))
  const wide = Math.ceil((w * scale) / dot)
  return wide >= 236 ? [wide, Math.ceil((h * scale) / dot)] : [240, Math.round((240 * h) / w)]
}
/** 0xrrggbb. */
export const ink = (c: readonly number[]): number => c.reduce((n, v) => n * 256 + Math.round(v * 255), 0)
const [WHITE, YELLOW, BLACK] = [ink(TINT.white), ink(TINT.yellow), ink(TINT.black)]
/** As the pegs are painted. */
const PAINTS = COLOURS.map(ink)
type Dot = (x: number, y: number, colour: number) => void

const pad = (v: number, n: number): string => String(Math.round(v)).padStart(n)

/** `floor`: rows at the bottom over which the window has its own buttons. */
export function screen(r: Run, s: State, shot: Shot, [wide, high]: readonly [number, number], dot: Dot, floor = 0): void {
  // The streamer's face begins here.
  const face = Math.floor(wide * 0.7875)
  const box = (x0: number, y0: number, x1: number, y1: number, c: number): void => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) dot(x, y, c) }
  const write = (text: string, x: number, y: number, c: number): void => letters(text, x, y, (a, b) => dot(a, b, c))

  loading(r, s, shot, wide, high, dot, WHITE, BLACK)
  // The numbers.
  box(0, 0, wide, 11, BLACK)
  const west = Math.max(0, Math.min(572, 286 - s.ride.at[0]))
  const fuel = `FUEL ${pad(r.fuel, 3)}`
  write(fuel, 4, 2, r.fuel > 100 || r.fuel < 1 ? YELLOW : WHITE)
  write(`WEST ${pad(west, 3)}`, Math.round(wide * 0.28), 2, WHITE)
  const riding = r.tower.length + r.team.length || 1
  write(`OXEN ${riding}`, Math.round(wide * 0.54), 2, r.now === 'floats' && r.tower.length === r.best && r.best > 1 ? YELLOW : WHITE)
  // A little sun that goes from left to right, an hour at a time.
  box(wide - 60, 9, wide - 4, 10, WHITE)
  if (r.hour < 12) {
    const x = wide - 60 + Math.round((r.hour / 11) * 50), y = 8 - Math.round(Math.sin(((r.hour + 0.5) / 12) * Math.PI) * 6)
    box(x + 1, y - 1, x + 5, y + 1, YELLOW)
  }

  names(r, s, shot, wide, high, face, dot)
  if (r.list.length) list(r, s, wide, box, write)

  // The line.
  if (!r.line) return
  const { text, tick } = r.line
  const shown = text.slice(0, Math.floor(((s.tick - tick) / 60) * TYPE.speed) + 1)
  const low = high - floor
  box(0, low - 17, face, high, BLACK)
  write(shown, 4, low - 12, WHITE)
  if ((s.tick >> 4) % 2) box(5 + long(shown) + 2, low - 12, 5 + long(shown) + 7, low - 5, WHITE)
}

/** Over their heads at the beginning, each on a line of its own with a thread down to him. */
function names(r: Run, s: State, shot: Shot, wide: number, high: number, face: number, dot: Dot): void {
  if (r.off < 2 || r.first > 300) return
  const f = frameOf(s.ride as Car)
  const heads = aboard(r.pegs).flatMap((p, i) => {
    const q = shot.see(atIn(pegFrame(f, p, i, 0, r.room), [0, 2.3, 0]) as V3)
    return q ? [{ who: p.who, x: Math.round((q.x / shot.w) * wide), y: Math.round((q.y / shot.h) * high) }] : []
  }).sort((a, b) => b.x - a.x)
  heads.forEach(({ who, x, y }, k) => {
    const name = nameOf(s, who), c = PAINTS[who % PAINTS.length]!
    const [left, row] = [Math.max(2, Math.min(face - long(name), x - 3)), 13 + (heads.length - 1 - k) * 9]
    if (y < row + 9) return
    for (let j = row + 8; j < y; j += 2) dot(x, j, c)
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]] as const) letters(name, left + a, row + b, (i, j) => dot(i, j, BLACK))
    letters(name, left, row, (i, j) => dot(i, j, c))
  })
}

/** At the end: a line every 0.4 s, and then nothing more. */
function list(r: Run, s: State, wide: number, box: (x0: number, y0: number, x1: number, y1: number, c: number) => void,
  write: (text: string, x: number, y: number, c: number) => void): void {
  const n = r.list.filter((l) => l.tick <= s.tick).length
  if (!n) return
  const room = Math.max(...r.list.map((l) => long(l.text))) + 10
  box(wide - 6 - room, 17, wide - 6, 22 + n * 11, BLACK)
  r.list.slice(0, n).forEach((l, i) => write(l.text, wide - 1 - room, 22 + i * 11, i ? WHITE : YELLOW))
}

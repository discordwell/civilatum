import { atIn } from '../../../deadwatch/ending/mesh'
import { frameOf } from '../../ride/cars'
import { ROWS } from '../../draw/old'
import type { Car, Shot, State, V3 } from '../../types'
import { land, TINT } from './course'
import { aboard, pegFrame } from './crew'
import { COLOURS } from './draw/peg'
import { letters, long, STEP } from './letters'
import { loading, LOADS } from './loading'
import type { Run } from './run'
import { nameOf, START, TYPE } from './words'

// What lies over the picture, in the same big dots: three numbers at the top and the storyteller's line under them, the names of
// the four, and at the end the list. Nothing lies at the foot: there the window has its own buttons, and there the wagon goes round.

/** How many dots the picture has: as many as the painter gives it (draw/paint.ts), but never fewer than a line of words needs. */
export function dotsOf(w: number, h: number, scale: number): readonly [wide: number, high: number] {
  const dot = Math.max(2, Math.round((h * scale) / ROWS))
  const wide = Math.ceil((w * scale) / dot)
  return wide >= 236 ? [wide, Math.ceil((h * scale) / dot)] : [240, Math.round((240 * h) / w)]
}
/** 0xrrggbb. */
export const ink = (c: readonly number[]): number => c.reduce((n, v) => n * 256 + Math.round(v * 255), 0)
const [WHITE, YELLOW, BLACK, RED] = [ink(TINT.white), ink(TINT.yellow), ink(TINT.black), ink(TINT.red)]
/** As the pegs are painted. */
const PAINTS = COLOURS.map(ink)
/** Over the name of the game (town.ts). */
const TITLE: V3 = [247, land(247, -1) + 11, -1]
type Dot = (x: number, y: number, colour: number) => void
type Box = (x0: number, y0: number, x1: number, y1: number, colour: number) => void

const pad = (v: number, n: number): string => String(Math.round(v)).padStart(n)

/** Rows the numbers take, and a line of words. */
const TOP = 11, LINE = 13
/** Until he has found the first key that line is twice as big. */
const bigOf = (text: string): number => (text === START ? 2 : 1)
export function screen(r: Run, s: State, shot: Shot, [wide, high]: readonly [number, number], dot: Dot): void {
  // The streamer's face begins here.
  const face = Math.floor(wide * 0.7875)
  const box: Box = (x0, y0, x1, y1, c) => { for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) dot(x, y, c) }
  const write = (text: string, x: number, y: number, c: number): void => letters(text, x, y, (a, b) => dot(a, b, c))

  loading(r, s, shot, wide, high, dot, WHITE, BLACK)
  const free = TOP + 2 + (r.line ? LINE * bigOf(r.line.text) : 0)
  sticker(r, s, shot, wide, high, free, box, dot)
  // The numbers.
  box(0, 0, wide, TOP, BLACK)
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

  names(r, s, shot, wide, high, face, free, box, dot)
  if (r.list.length) list(r, s, free + 2, box, write)

  // The line.
  if (!r.line) return
  const { text, tick } = r.line
  const shown = text.slice(0, Math.floor(((s.tick - tick) / 60) * TYPE.speed) + 1)
  const big = bigOf(text)
  const end = 4 + big * (long(shown) + 1)
  box(0, TOP, end + 7 * big + 3, TOP + LINE * big, BLACK)
  letters(shown, 4, TOP + 2 * big, (x, y) => dot(x, y, WHITE), big)
  if ((s.tick >> 4) % 2) box(end + big, TOP + 2 * big, end + 6 * big, TOP + 9 * big, WHITE)
}

/** Ticks since he drove into the name of the game, below 0 before that, and how many the sticker flies then. */
const crashed = (r: Run, s: State): number => (r.crash ? s.tick - r.crash : s.ride.at[0] > TITLE[0] ? -1 : FLIES)
const FLIES = 24
/** On the name of the game, askew: what is new. It is there with the picture, and flies away with the first letter he drives into. */
function sticker(r: Run, s: State, shot: Shot, wide: number, high: number, top: number, box: Box, dot: Dot): void {
  const t = Math.max(0, crashed(r, s))
  const q = r.level > 0 && t < FLIES && s.tick >= LOADS.wagon && shot.see(TITLE)
  if (!q) return
  const lines = [`UPDATE ${r.level + 1}.`, `${r.round.update}.`]
  const broad = Math.max(...lines.map(long)) + 8
  const x = Math.max(2, Math.round((q.x / shot.w) * wide - broad / 2)), y = Math.round(Math.max(top + 5, (q.y / shot.h) * high - 11) - 1.2 * t - 0.06 * t * t)
  // Every four letters it is a dot higher.
  const up = (at: number): number => y - Math.floor((at - x) / 24)
  for (let at = x; at < x + broad; at++) {
    box(at, up(at), at + 1, up(at) + 23, WHITE)
    if (at > x && at < x + broad - 1) box(at, up(at) + 1, at + 1, up(at) + 22, RED)
  }
  lines.forEach((text, i) => {
    const from = x + Math.round((broad - long(text)) / 2)
    ;[...text].forEach((c, k) => letters(c, from + k * STEP, up(from + k * STEP + 3) + 3 + i * 9, (a, b) => dot(a, b, WHITE)))
  })
}

/** Over their heads at the beginning, once that is out of the way, each on a line of its own, on black, with a thread down to him. `top`: the first row that is free. */
function names(r: Run, s: State, shot: Shot, wide: number, high: number, face: number, top: number, box: Box, dot: Dot): void {
  if (r.off < 2 || r.first > (r.level ? 400 : 300) || (r.level && crashed(r, s) < FLIES)) return
  const f = frameOf(s.ride as Car)
  const heads = aboard(r.pegs).flatMap((p, i) => {
    const q = shot.see(atIn(pegFrame(f, p, i, 0, r.room), [0, 2.3, 0]) as V3)
    return q ? [{ who: p.who, x: Math.round((q.x / shot.w) * wide), y: Math.round((q.y / shot.h) * high) }] : []
  }).sort((a, b) => b.x - a.x)
  heads.forEach(({ who, x, y }, k) => {
    const name = nameOf(s, who), c = PAINTS[who % PAINTS.length]!
    const [left, row] = [Math.max(2, Math.min(face - long(name), x - 3)), top + (heads.length - 1 - k) * 9]
    if (y < row) return
    for (let j = row + 8; j < y; j += 2) dot(x, j, c)
    box(left - 2, row - 1, left + long(name) + 2, row + 8, BLACK)
    letters(name, left, row, (i, j) => dot(i, j, c))
  })
}

/** At the end: a line every 0.4 s, and then nothing more. On the left, over the sign: on the right stand the streamer's face and what chat holds up over it. */
function list(r: Run, s: State, top: number, box: Box,
  write: (text: string, x: number, y: number, c: number) => void): void {
  const n = r.list.filter((l) => l.tick <= s.tick).length
  if (!n) return
  const room = Math.max(...r.list.map((l) => long(l.text))) + 10
  box(4, top, 4 + room, top + 5 + n * 11, BLACK)
  r.list.slice(0, n).forEach((l, i) => write(l.text, 9, top + 5 + i * 11, i ? WHITE : YELLOW))
}

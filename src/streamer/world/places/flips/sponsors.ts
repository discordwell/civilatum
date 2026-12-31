import { atIn, dice, mix3, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, lathe } from '../../../roll/props/kit'
import { write } from '../../signs'
import { lightOf } from '../../signs/hand'
import { screw } from '../../things/wear'
import { STUFF, type Site } from '../../types'
import { DECK, DOWN, F, kick, PIPE, PIPE_HIGH, PIPE_LIP, RAMP, slide, UP } from './plan'
import { C, closeBy } from './shapes'

// Everything that has a side has a sponsor on it. Nobody has ever heard of one of them. The sides themselves are plywood: sheets, screws, a batten over every joint, and what was glued
// on and torn off again.

const paper: RGB = [1, 0.95, 0.85], teal: RGB = [0.12, 0.56, 0.6], ink = C.ink
type Look = 'paper' | 'cloth' | 'card'
/** One of them, `w` by `h` metres, on the wall whose frame that is (z to whoever reads): its colour, what it says, and a few words below. */
interface Advert { w: number; h: number; back: RGB; text: string; colour: RGB; below?: string; look?: Look; sign?: 'crumb' | 'knee' | 'bolt' | 'soup' | 'star' }
function mark(s: Sink, f: Frame, r: number, what: NonNullable<Advert['sign']>, c: RGB, back: RGB): void {
  const disc = (o: V3, k: number, tint: RGB): void => lathe(s, { o: atIn(f, o), x: f.x, y: f.z, z: mul(f.y, -1) }, [[0, k], [0.01, 0.01]], tint, 20, STUFF.paper, 'none')
  disc([0, 0, 0], r, c)
  if (what === 'crumb') for (const [x, y, k] of [[-0.3, 0.2, 0.24], [0.28, 0.34, 0.14], [0.2, -0.25, 0.3], [-0.35, -0.38, 0.12]] as const) disc([x * r, y * r, 0.02], k * r, back)
  else if (what === 'soup') { disc([0, 0, 0.02], r * 0.7, back); disc([0, 0, 0.035], r * 0.55, C.orange) }
  else {
    const line = what === 'bolt' ? [[0.15, 0.7], [-0.4, -0.05], [-0.02, -0.05], [-0.16, -0.7], [0.42, 0.12], [0.05, 0.12]] : what === 'knee' ? [[-0.15, 0.7], [0.25, 0.7], [0.32, 0.05], [0.1, -0.15], [0.05, -0.7], [-0.3, -0.7], [-0.25, 0]]
      : Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, k = i % 2 ? 0.32 : 0.75; return [Math.cos(a) * k, Math.sin(a) * k] })
    for (let i = 0; i < line.length; i++) { const [a, b] = [line[i]!, line[(i + 1) % line.length]!]; s.room(3); for (const [x, y] of [[0, 0], a, b]) s.corner(...atIn(f, [x! * r, y! * r, 0.02]), ...f.z, back, STUFF.paper) }
  }
}
/** One that hangs somewhere: on which wall, where on it and how crooked, and how far before it. */
export interface Hung { wall: Frame; x?: number; y?: number; roll?: number; ad: Advert; out?: number }
const BEND = 0.72
const board = ({ wall, x = 0, y = 0, roll = 0, out = 0.1 }: Hung): Frame => at(wall, [x, y, out], 0, 0, roll)
const roomOf = (a: Advert): { mid: number; room: number } => { const left = a.sign ? a.h * 0.86 : 0; return { mid: left / 2, room: a.w - left - 0.4 } }
/** What one sees of it from afar. */
function large(s: Sink, h: Hung, seed: number): void {
  const a = h.ad, f = board(h), stuff = STUFF[a.look ?? 'paper'], { mid, room } = roomOf(a)
  // Its lower corner has come loose.
  const p = (u: number, v: number, z = 0): V3 => atIn(f, [u * a.w / 2, v * a.h / 2, z]), k = seed % 2 ? 1 : -1
  s.quad(p(-1, BEND - 1), p(1, BEND - 1), p(1, 1), p(-1, 1), f.z, a.back, stuff)
  s.quad(p(-k, -1), p(k * BEND, -1), p(k * BEND, BEND - 1), p(-k, BEND - 1), f.z, a.back, stuff)
  s.quad(p(k * BEND, -1), p(k, -0.98, 0.34), p(k, BEND - 1), p(k * BEND, BEND - 1), mix3(f.z, mul(f.x, -k), 0.3), mul(a.back, 0.9), stuff)
  if (a.sign) mark(s, at(f, [-a.w / 2 + a.h * 0.48, 0, 0.012]), a.h * 0.34, a.sign, a.colour, a.back)
  write(s, at(f, [mid, a.below ? a.h * 0.12 : 0, 0.016]), a.text, { high: a.h * (a.below ? 0.46 : 0.58), wide: room, lines: 1, middle: true, colour: a.colour, fat: 0.72, seed })
}
/** And what only whoever stands before it sees: the small print, and what holds it. */
function small(s: Sink, h: Hung, seed: number): void {
  const a = h.ad, f = board(h), { mid, room } = roomOf(a)
  if (a.look === 'card') for (const u of [-0.93, 0.93]) for (const v of [-0.86, 0.86]) screw(s, { ...f, o: atIn(f, [0, 0, 0.012]) }, (u * a.w) / 2, (v * a.h) / 2, 0.07)
  else for (const u of [-0.88, 0.88]) { const g = at(f, [(u * a.w) / 2, a.h * 0.47, 0.02], 0, 0, u * 0.4), q = (i: number, j: number): V3 => atIn(g, [i * 0.42, j * 0.13, 0]); s.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), f.z, C.yellow, STUFF.tape) }
  if (a.below) write(s, at(f, [mid, -a.h * 0.28, 0.016]), a.below, { high: a.h * 0.2, wide: room, lines: 1, middle: true, colour: lightOf(a.back) < 0.25 ? paper : ink, seed: seed + 3 })
}
/** Hangs up a few that are near each other. */
export function hang(site: Site, all: readonly Hung[], seen = 120): void {
  site.draw((s) => all.forEach((h, i) => large(s, h, i + 2)), { seen, flat: true })
  const at = all.map((h) => board(h).o), mid = [0, 1, 2].map((k) => at.reduce((n, o) => n + o[k]!, 0) / at.length) as unknown as V3
  closeBy(site, `small print ${mid.map(Math.round)}`, mid, 34, (s) => all.forEach((h, i) => small(s, h, i + 2)))
}
/** So far before a wall is whatever hangs on the struts of the half pipe. */
const STRUTS = 0.34
export const ADS = {
  gravity: { w: 7.4, h: 2.5, back: paper, text: 'GRAVITY', colour: C.red, below: 'proud sponsor since always', look: 'card', sign: 'bolt' },
  knees: { w: 5, h: 1.8, back: C.yellow, text: 'KNEES', colour: ink, below: 'new and used', sign: 'knee' },
  soup: { w: 4.4, h: 1.6, back: teal, text: 'SOUP', colour: paper, sign: 'soup' },
  tape: { w: 4.8, h: 1.7, back: C.orange, text: 'TAPE', colour: ink, below: 'holds most of it' },
  dave: { w: 3, h: 1.8, back: paper, text: 'Dave', colour: C.red, look: 'card' },
  crumbs: { w: 6.4, h: 2.1, back: C.red, text: 'CRUMB & SONS', colour: paper, sign: 'crumb' },
  ouch: { w: 4.6, h: 1.9, back: paper, text: 'OUCH', colour: teal, below: 'insurance (expired)', sign: 'star' },
  milk: { w: 3.6, h: 1.6, back: paper, text: 'MILK', colour: C.blue, sign: 'soup' },
  socks: { w: 4.4, h: 1.7, back: teal, text: 'SOCKS', colour: paper, below: 'one left' },
  glue: { w: 4, h: 1.7, back: C.yellow, text: 'GLUE', colour: C.red, below: 'the rest of it' },
  yours: { w: 4.6, h: 1.7, back: paper, text: 'YOUR AD HERE', colour: ink, below: 'please' },
} as const satisfies Record<string, Advert>

/** The side of a ramp: joints with a batten over each, screws, and scars of what was glued there. `high` metres at `x` along it. */
function plywood(s: Sink, wall: Frame, long: number, high: (x: number) => number, seed: number, step = 2.4): void {
  for (let i = 1; i * step < long; i++) {
    const x = i * step, h = high(x) - 0.16
    if (h < 0.5) continue
    block(s, at(wall, [x, h / 2, 0.03]), [0.11, h / 2, 0.035], mul(C.blue, 0.82), 0.015, STUFF.wood)
    for (let y = 0.3; y < h; y += 0.85) {
      const p = (u: number, v: number): V3 => atIn(wall, [x + u * 0.055, y + v * 0.055, 0.07])
      s.quad(p(0, -1), p(1, 0), p(0, 1), p(-1, 0), wall.z, C.steel, STUFF.metal)
    }
  }
  for (let i = 0; i < long / 2.2; i++) {
    const x = (0.1 + 0.8 * dice(seed + i * 5)) * long, h = high(x)
    if (h < 1.6) continue
    const y = 0.4 + (h - 1.1) * dice(seed + i * 9), w = 0.3 + 0.8 * dice(seed + i * 3), k = 0.18 + 0.5 * dice(seed + i * 7), g = at(wall, [x, y, 0.014 + 0.005 * (i % 9)], 0, 0, (dice(seed + i) - 0.5) * 0.5)
    // Glue and the back of the paper, each a little before the last one: in one plane two of them were a comb.
    const p = (u: number, v: number): V3 => atIn(g, [u * w, v * k, 0]), n = 7
    for (let j = 0; j < n; j++) s.quad(p(-1 + (2 * j) / n, -0.6 - 0.4 * dice(seed + i * 11 + j)), p(-1 + (2 * (j + 1)) / n, -0.6 - 0.4 * dice(seed + i * 11 + j + 1)), p(-1 + (2 * (j + 1)) / n, 0.5 + 0.5 * dice(seed + i * 13 + j + 1)), p(-1 + (2 * j) / n, 0.5 + 0.5 * dice(seed + i * 13 + j)), g.z, i % 3 ? mix3(C.deep, paper, 0.45) : paper, STUFF.crumple)
  }
}

export function setSponsors(site: Site): void {
  const { half } = DOWN
  // z to whoever reads: the walls that look south, then those that look north.
  const south = (x: number, z: number): Frame => turned([x, F, z], 0), north = (x: number, z: number): Frame => turned([x, F, z], Math.PI)
  const y = F + 3
  closeBy(site, 'plywood line', [156, y, DOWN.line + half], 50, (s) => {
    plywood(s, south(DOWN.x0, DOWN.line + half), DOWN.x1 - DOWN.x0, (x) => slide(x).y, 450)
    plywood(s, south(RAMP.x0, RAMP.z + RAMP.half), RAMP.x1 - RAMP.x0, (x) => kick(x).y, 77)
    plywood(s, north(RAMP.x1, RAMP.z - RAMP.half), RAMP.x1 - RAMP.x0, (x) => kick(RAMP.x1 - RAMP.x0 - x).y, 99)
  })
  closeBy(site, 'plywood loop', [150, y, DOWN.loop + half], 50, (s) => plywood(s, south(DOWN.x0, DOWN.loop + half), DOWN.x1 - DOWN.x0, (x) => slide(x).y, 571))
  closeBy(site, 'plywood pipe', [(PIPE.x0 + PIPE.x1) / 2, y, PIPE.z], 45, (s) => {
    plywood(s, south(PIPE.x0, PIPE.z + PIPE_LIP + PIPE.deck), PIPE.x1 - PIPE.x0, () => PIPE_HIGH, 131, 6)
    plywood(s, north(PIPE.x1, PIPE.z - PIPE_LIP - PIPE.deck), PIPE.x1 - PIPE.x0, () => PIPE_HIGH, 171, 6)
  })
  const slope = south(DOWN.x0, DOWN.line + half), beside = turned([UP.x1, F, UP.z0], Math.PI / 2), behind = turned([RAMP.x1, F, RAMP.z], Math.PI / 2)
  const west = turned([PIPE.x0, F, PIPE.z], -Math.PI / 2), wide = PIPE_LIP + PIPE.deck, pipe = north(PIPE.x1, PIPE.z - wide)
  // Beside the way in: down the first slide, up the ramp, and along the way up.
  hang(site, [
    { wall: slope, x: 3.5, y: 5.6, roll: -0.05, ad: ADS.crumbs }, { wall: slope, x: 3.1, y: 2.4, roll: 0.04, ad: ADS.knees }, { wall: south(RAMP.x0, RAMP.z + RAMP.half), x: 9.4, y: 1.5, roll: 0.06, ad: ADS.tape },
    { wall: beside, x: 21.5, y: 2.9, roll: 0.03, ad: ADS.gravity }, { wall: beside, x: 14.2, y: 1.7, roll: -0.04, ad: ADS.dave },
  ], 130)
  // The half pipe's ends, and before its struts.
  hang(site, [{ wall: west, x: 2.6 - wide, y: 2.9, roll: -0.04, ad: ADS.dave }, { wall: west, x: wide - 2.5, y: 2.7, roll: 0.05, ad: ADS.yours }])
  hang(site, [{ wall: pipe, x: 44.7, y: 2.6, roll: 0.02, out: STRUTS, ad: { ...ADS.gravity, w: 5.6, h: 1.9 } }, { wall: pipe, x: 7, y: 2.5, roll: -0.03, out: STRUTS, ad: ADS.soup }, { wall: pipe, x: 15, y: 2.7, roll: 0.03, out: STRUTS, ad: ADS.knees }])
  hang(site, [{ wall: south(PIPE.x0, PIPE.z + wide), x: 30, y: 2.3, roll: -0.02, out: STRUTS, ad: ADS.crumbs }], 80)
  // And for whoever goes along below the deck, or round the ramp.
  hang(site, [
    { wall: north(RAMP.x1, RAMP.z - RAMP.half), x: 2.9, y: 1.9, roll: -0.03, ad: ADS.ouch }, { wall: south(DOWN.x0, DOWN.loop + half), x: 3.2, y: 4.6, roll: 0.03, ad: ADS.soup },
    { wall: turned([DECK.x1 + 0.2, F, -168], Math.PI / 2), y: 5.4, roll: 0.03, ad: { ...ADS.knees, w: 8, h: 2.9 } },
    { wall: behind, y: 2.9, roll: 0.03, out: 0.16, ad: { w: 6, h: 1.24, back: paper, text: 'OTHER SIDE', colour: ink, look: 'card' } },
  ], 100)
  site.draw((s) => {
    for (const u of [-2.6, 0, 2.6]) block(s, at(behind, [u, RAMP.high / 2 - 0.1, 0.05]), [0.13, RAMP.high / 2 - 0.2, 0.06], mul(C.orange, 0.72), 0.02, STUFF.wood)
  }, { seen: 80, flat: true })
}

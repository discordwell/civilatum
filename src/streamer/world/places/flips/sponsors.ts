import { atIn, dice, mix3, mul, turned, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, block, lathe } from '../../../roll/props/kit'
import { write } from '../../signs'
import { screw } from '../../things/wear'
import { STUFF, type Site } from '../../types'
import { DECK, DOWN, F, kick, PIPE, PIPE_HIGH, PIPE_LIP, RAMP, slide, UP } from './plan'
import { C } from './shapes'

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
export function advert(s: Sink, wall: Frame, x: number, y: number, roll: number, a: Advert, seed = 1, out = 0.1): void {
  const f = at(wall, [x, y, out], 0, 0, roll), stuff = STUFF[a.look ?? 'paper']
  // Its lower corner has come loose.
  const p = (u: number, v: number, z = 0): V3 => atIn(f, [u * a.w / 2, v * a.h / 2, z]), k = seed % 2 ? 1 : -1, bend = 0.72
  s.quad(p(-1, bend - 1), p(1, bend - 1), p(1, 1), p(-1, 1), f.z, a.back, stuff)
  s.quad(p(-k, -1), p(k * 0.72, -1), p(k * 0.72, bend - 1), p(-k, bend - 1), k > 0 ? f.z : f.z, a.back, stuff)
  s.quad(p(k * 0.72, -1), p(k, -0.98, 0.34), p(k, bend - 1), p(k * 0.72, bend - 1), mix3(f.z, mul(f.x, -k), 0.3), mul(a.back, 0.9), stuff)
  if (a.look === 'card') for (const u of [-0.93, 0.93]) for (const v of [-0.86, 0.86]) screw(s, { ...f, o: atIn(f, [0, 0, 0.012]) }, (u * a.w) / 2, (v * a.h) / 2, 0.07)
  else for (const u of [-0.88, 0.88]) { const g = at(f, [(u * a.w) / 2, a.h * 0.47, 0.02], 0, 0, u * 0.4), q = (i: number, j: number): V3 => atIn(g, [i * 0.42, j * 0.13, 0]); s.quad(q(-1, -1), q(1, -1), q(1, 1), q(-1, 1), f.z, C.yellow, STUFF.tape) }
  const left = a.sign ? a.h * 0.86 : 0
  if (a.sign) mark(s, at(f, [-a.w / 2 + left * 0.56, 0, 0.012]), a.h * 0.34, a.sign, a.colour, a.back)
  const room = a.w - left - 0.4, mid = left / 2
  write(s, at(f, [mid, a.below ? a.h * 0.12 : 0, 0.016]), a.text, { high: a.h * (a.below ? 0.46 : 0.58), wide: room, lines: 1, middle: true, colour: a.colour, fat: 0.72, seed })
  if (a.below) write(s, at(f, [mid, -a.h * 0.28, 0.016]), a.below, { high: a.h * 0.2, wide: room, lines: 1, middle: true, colour: ink, seed: seed + 3 })
}
/** So far before a wall is whatever hangs on the struts of the half pipe. */
const STRUTS = 0.34
export const ADS = {
  gravity: { w: 7.4, h: 2.5, back: paper, text: 'GRAVITY', colour: C.red, below: 'proud sponsor since always', look: 'card', sign: 'bolt' },
  knees: { w: 5, h: 1.8, back: C.yellow, text: 'KNEES', colour: ink, below: 'new and used', sign: 'knee' },
  soup: { w: 4.4, h: 1.6, back: teal, text: 'SOUP', colour: paper, sign: 'soup' },
  tape: { w: 4.8, h: 1.7, back: C.orange, text: 'TAPE', colour: paper, below: 'holds most of it' },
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
    for (let y = 0.3; y < h; y += 0.85) screw(s, { ...wall, o: atIn(wall, [0, 0, 0.066]) }, x, y, 0.045)
  }
  for (let i = 0; i < long / 2.2; i++) {
    const x = (0.1 + 0.8 * dice(seed + i * 5)) * long, h = high(x)
    if (h < 1.6) continue
    const y = 0.4 + (h - 1.1) * dice(seed + i * 9), w = 0.3 + 0.8 * dice(seed + i * 3), k = 0.18 + 0.5 * dice(seed + i * 7), g = at(wall, [x, y, 0.014], 0, 0, (dice(seed + i) - 0.5) * 0.5)
    // Glue and the back of the paper.
    const p = (u: number, v: number): V3 => atIn(g, [u * w, v * k, 0]), n = 7
    for (let j = 0; j < n; j++) s.quad(p(-1 + (2 * j) / n, -0.6 - 0.4 * dice(seed + i * 11 + j)), p(-1 + (2 * (j + 1)) / n, -0.6 - 0.4 * dice(seed + i * 11 + j + 1)), p(-1 + (2 * (j + 1)) / n, 0.5 + 0.5 * dice(seed + i * 13 + j + 1)), p(-1 + (2 * j) / n, 0.5 + 0.5 * dice(seed + i * 13 + j)), g.z, i % 3 ? mix3(C.deep, paper, 0.45) : paper, STUFF.crumple)
  }
}

export function setSponsors(site: Site): void {
  const { half } = DOWN
  // z to whoever reads: the walls that look south, then those that look north.
  const south = (x: number, z: number): Frame => turned([x, F, z], 0), north = (x: number, z: number): Frame => turned([x, F, z], Math.PI)
  site.draw((s) => {
    for (const z of [DOWN.line, DOWN.loop]) plywood(s, south(DOWN.x0, z + half), DOWN.x1 - DOWN.x0, (x) => slide(x).y, z * -3)
    plywood(s, south(RAMP.x0, RAMP.z + RAMP.half), RAMP.x1 - RAMP.x0, (x) => kick(x).y, 77)
    plywood(s, north(RAMP.x1, RAMP.z - RAMP.half), RAMP.x1 - RAMP.x0, (x) => kick(RAMP.x1 - RAMP.x0 - x).y, 99)
    plywood(s, south(PIPE.x0, PIPE.z + PIPE_LIP + PIPE.deck), PIPE.x1 - PIPE.x0, () => PIPE_HIGH, 131, 6)
    plywood(s, north(PIPE.x1, PIPE.z - PIPE_LIP - PIPE.deck), PIPE.x1 - PIPE.x0, () => PIPE_HIGH, 171, 6)
  }, { seen: 120, flat: true })
  site.draw((s) => {
    const slope = south(DOWN.x0, DOWN.line + half), up = south(RAMP.x0, RAMP.z + RAMP.half), back = north(RAMP.x1, RAMP.z - RAMP.half)
    advert(s, slope, 3.5, 5.6, -0.05, ADS.crumbs, 2)
    advert(s, slope, 3.1, 2.4, 0.04, ADS.knees, 3)
    advert(s, up, 9.4, 1.5, 0.06, ADS.tape, 5)
    advert(s, back, 2.9, 1.9, -0.03, ADS.ouch, 6)
    // Its back is what one sees who has gone round it.
    const behind = turned([RAMP.x1, F, RAMP.z], Math.PI / 2)
    for (const u of [-2.6, 0, 2.6]) block(s, at(behind, [u, RAMP.high / 2 - 0.1, 0.05]), [0.13, RAMP.high / 2 - 0.2, 0.06], mul(C.orange, 0.72), 0.02, STUFF.wood)
    block(s, at(behind, [0, 2.9, 0.12], 0, 0, 0.03), [3, 0.62, 0.05], paper, 0.02, STUFF.card)
    write(s, at(behind, [0, 2.9, 0.18], 0, 0, 0.03), 'OTHER SIDE', { high: 0.86, wide: 5.4, lines: 1, middle: true, colour: ink, fat: 0.75 })
    // Beside the way up, right where one comes in.
    advert(s, turned([UP.x1, F, UP.z0], Math.PI / 2), 21.5, 2.9, 0.03, ADS.gravity, 4)
    advert(s, turned([UP.x1, F, UP.z0], Math.PI / 2), 14.2, 1.7, -0.04, ADS.dave, 13)
  }, { seen: 170, flat: true })
  site.draw((s) => {
    advert(s, south(DOWN.x0, DOWN.loop + half), 3.2, 4.6, 0.03, ADS.soup, 7)
    // The half pipe's ends, first of all the one beside the way in.
    const west = turned([PIPE.x0, F, PIPE.z], -Math.PI / 2), wide = PIPE_LIP + PIPE.deck
    advert(s, west, -(wide - 2.6), 2.9, -0.04, ADS.dave, 8)
    advert(s, west, wide - 2.5, 2.7, 0.05, ADS.yours, 9)
  }, { seen: 130, flat: true })
  site.draw((s) => {
    const pipe = north(PIPE.x1, PIPE.z - PIPE_LIP - PIPE.deck)
    advert(s, pipe, 44.7, 2.6, 0.02, { ...ADS.gravity, w: 5.6, h: 1.9 }, 11, STRUTS)
    advert(s, pipe, 7, 2.5, -0.03, ADS.soup, 12, STRUTS)
    advert(s, pipe, 15, 2.7, 0.03, ADS.knees, 14, STRUTS)
    advert(s, south(PIPE.x0, PIPE.z + PIPE_LIP + PIPE.deck), 30, 2.3, -0.02, ADS.crumbs, 15, STRUTS)
  }, { seen: 130, flat: true })
  site.draw((s) => {
    // And on the deck's wall, for whoever goes along below it.
    advert(s, turned([DECK.x1 + 0.2, F, -168], Math.PI / 2), 0, 5.4, 0.03, { ...ADS.knees, w: 8, h: 2.9 }, 16, 0.12)
  }, { seen: 190, flat: true })
}

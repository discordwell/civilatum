import { add, atIn, turned, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { clamp } from '../../../roll/math'
import { at, block, box, gold, ink, line, metal, piece, puff, red, stroke, white } from '../../cast/paint'
import { paddle } from '../../../roll/props/ramps'
import { blink, breath, squashed } from '../../cast/craft/alive'
import { referee } from '../../cast/jury'
import { F } from '../../places/flips/plan'
import { C } from '../../places/flips/shapes'
import { write } from '../../signs'
import type { Shot, State } from '../../types'
import { leapt, type Juror, type Jury } from './jury'
import { DRAWN, type Wish } from './wish'

// How the jury looks: the cart, the scissors, the platform, and three ducks with paddles.

/** The platform: x along their row to their right... z is where they look. */
const floorOf = (me: Jury): number => Math.min(F + leapt(me), me.at[1] - 1.7)
const platformOf = (me: Jury): Frame => {
  const low = floorOf(me) + 0.9, foot = turned([me.at[0], low, me.at[2]], me.yaw + Math.PI / 2, 0, -me.sway)
  return { ...foot, o: add(foot.o, foot.y, me.at[1] - low) }
}

/** The middle of the paddle that number `i` of them holds up. */
export const paddleAt = (me: Jury, i: number): V3 => atIn(platformOf(me), [(i - 1) * 2.62 - 0.66, 3.23, 0.63])
/** How high a paddle is without its stick, metres. */
export const PADDLE = 1.35

// Everything that keeps its shape is made once and set down as a whole.
type Part = (s: Sink, f: Frame) => void
const made = new Map<string, Part>()
const part = (id: string, build: Part): Part => {
  let p = made.get(id)
  if (!p) made.set(id, p = piece(build))
  return p
}
/** The paddle in his wing: its number in front, and on the back what he would like to see, or another number. */
const signOf = (mark: number, wish: Wish | null, other: number | null): Part => part(`sign ${mark} ${wish} ${other}`, (s, f) => {
  paddle(s, f, Math.max(0, mark))
  if (mark < 0) digits(s, at(f, [0, 2.31, 0.07]), mark)
  if (other !== null) return digits(s, at(f, [0, 2.31, -0.067], Math.PI), other)
  if (!wish) return
  const back = at(f, [0, 2.31, -0.067], Math.PI), on = at(back, [0, 0, 0.02])
  box(s, back, [0.623, 0.625, 0.012], white, 3)
  for (const l of DRAWN[wish]) stroke(s, on, l.p.map(([x, y]) => [x * 0.54, y * 0.54]), 0.07, l.red ? red : ink)
})

/** A number written by hand. */
function digits(s: Sink, f: Frame, n: number): void {
  box(s, f, [0.623, 0.625, 0.012], white, 3)
  write(s, at(f, [0, 0, 0.02]), String(n), { high: 0.86, middle: true, fat: 0.95, wobble: 0.6, seed: 2 })
}

function duck(s: Sink, seat: Frame, d: Juror, model: number, me: Jury, tick: number): void {
  const high = clamp((me.at[1] - F - 12) / 14)
  // High up they hold on to each other: the outer two lean in.
  const lean = (1 - model) * 0.16 * high + Math.sin(tick * 0.13 + model * 2) * 0.04 * high
  const nod = d.act === 'write' ? 0.35 : 0
  const f = d.act === 'fly' ? at(seat, [0, d.hop, 0], tick * 0.05 * (model + 1), tick * 0.11, tick * 0.09 * (model - 1.5)) : d.act === 'lie' ? at(seat, [0.1, d.hop + 0.62, -0.5], 0.3, -1.45, 0) : at(seat, [0, d.hop, 0], 0, 0, lean)
  const flap = d.hop > 0.1 ? Math.abs(Math.sin(tick * 0.7)) : d.up
  const body = at(f, [0, 0, 0], -0.77)
  const wag = d.act === 'write' ? Math.sin(tick * 0.9) * 0.03 : 0
  const live = { now: tick / 60, seed: 40 + model, him: null, me }, calm = d.act !== 'fly' && d.act !== 'lie'
  referee(s, squashed(body, calm ? 0.012 * breath(live.now, live.seed) : 0.1 * Math.sin(tick * 0.9)), at(body, [0.365, 1.26 - nod * 0.16, 0], -0.5 + wag * 3, 0.11 * (model - 1), -0.085 + d.up * 0.14 - nod + me.gaze * 0.85), model, {
    wings: [Math.max(d.up * 0.85, flap * 1.1), flap * 1.1],
    mien: { shut: calm ? blink(live.now, live.seed) : 0, wide: calm ? 0 : 1, open: calm ? 0 : 1, gaze: [d.act === 'write' ? -0.6 : 0, clamp(me.gaze, -1, 1) - nod * 2], ...(model === 2 && { brow: -0.85 + clamp(d.turn) }) },
  })
  if (d.act === 'write') {
    // A little block and a stub of a pencil. He does not show anybody.
    const pad = at(f, [0.12, 0.86, 0.98], 0.1, -0.9)
    block(s, pad, [0.36, 0.44, 0.04], white, 0.02)
    box(s, at(pad, [0, 0.42, 0.03]), [0.37, 0.06, 0.05], ink)
    const p = atIn(pad, [0.2 * Math.sin(tick * 0.9), 0.1 + 0.12 * Math.sin(tick * 0.23), 0.06])
    line(s, { o: p, x: f.x, y: f.y, z: f.z }, [0, 0, 0], [0.16, 0.42, 0.2], 0.05, gold, 6)
    return
  }
  if (d.act === 'ears') {
    for (const k of [-1, 1]) block(s, at(f, [k * 0.72, 1.5, 0.1], 0, 0, k * 0.1), [0.07, 0.55, 0.5], white, 0.03)
    return
  }
  const down = 1 - d.up
  if (d.up < 0.02) {
    // It lies across his knees, and one sees it is there.
    return void block(s, at(f, [0.1, 0.32, 0.98], 0, -1.2), [0.6, 0.6, 0.06], ink, 0.03)
  }
  // Lying on his back he still holds it straight up.
  const hand = d.act === 'lie' ? at(seat, [-0.5, 0.75, 0.2], 0, down * 1.46, 0.2) : at(f, [-0.66, 0.644, 0.53], 0, down * 1.46, 0.14 * d.up)
  signOf(Math.round(d.mark), model === 2 ? me.want : null, model === 2 ? me.back : null)(s, at(hand, [0, 0, 0], d.turn * Math.PI))
}

const CART = piece((s, f) => {
  block(s, at(f, [0, 0.66, 0]), [1.75, 0.32, 1.35], C.yellow, 0.1, 1)
  for (let i = 0; i < 5; i++) box(s, at(f, [-1.4 + i * 0.7, 0.66, 1.36], 0, 0, 0.5), [0.1, 0.3, 0.02], ink)
  for (const x of [-1.2, 1.2]) for (const z of [-1.2, 1.2]) block(s, at(f, [x, 0.36, z]), [0.44, 0.36, 0.2], ink, 0.14)
})
const PLATFORM = piece((s, f) => {
  block(s, f, [4.1, 0.28, 1.6], C.yellow, 0.1, 1)
  for (const x of [-4, -1.4, 1.4, 4]) block(s, at(f, [x, 0.7, -1.5]), [0.07, 0.6, 0.07], ink, 0.02)
  block(s, at(f, [0, 1.3, -1.5]), [4.1, 0.08, 0.08], ink, 0.03)
  // What it says on it, for whoever flies past.
  block(s, at(f, [0, -0.62, 1.52], 0, 0.06), [1.5, 0.5, 0.05], white, 0.03)
  write(s, at(f, [0, -0.5, 1.59], 0, 0.06), 'JURY', { high: 0.5, middle: true, seed: 3 })
  write(s, at(f, [0, -0.93, 1.61], 0, 0.06), 'do not feed', { high: 0.17, middle: true, seed: 5 })
})

export function paint(me: Jury, s: Sink, state: State, _shot: Shot): void {
  const low = floorOf(me)
  const cart = turned([me.at[0], low, me.at[2]], me.yaw + Math.PI / 2)
  CART(s, cart)
  const foot = turned([me.at[0], low + 0.9, me.at[2]], me.yaw + Math.PI / 2, 0, -me.sway)
  const p = platformOf(me)
  const all = me.at[1] - low - 1.2
  const n = Math.max(2, Math.min(9, Math.ceil(all / 3.2))), h = Math.max(0.1, all / n)
  // Each pair of scissors is as wide as the bars are long and it is low.
  const half = Math.min(1.7, Math.sqrt(Math.max(0.35, 4.3 - h * h)) * 0.86), slope = Math.atan2(h, half * 2)
  for (let i = 0; i < n; i++) for (const z of [-0.95, 0.95]) {
    for (const k of [-1, 1]) box(s, at(foot, [0, (i + 0.5) * h, z + k * 0.07], 0, 0, k * slope), [Math.hypot(h, half * 2) / 2, 0.13, 0.06], k > 0 ? C.yellow : ink)
    puff(s, at(foot, [0, (i + 0.5) * h, z + Math.sign(z) * 0.14]), [0.13, 0.13, 0.07], metal, 6)
  }
  PLATFORM(s, p)
  me.ducks.forEach((d, i) => {
    const seat: V3 = [(i - 1) * 2.62, 0.24, 0.1]
    duck(s, at(p, seat), d, i, me, state.tick)
  })
}

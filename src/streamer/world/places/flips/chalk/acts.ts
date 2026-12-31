import { arms, between, CORNERS, hill, soft, stars } from './course'
import { shake, type Pen } from './hand'
import type { Doing } from './him'

// What it does: what he has done a third of a second ago, and when he does nothing for a while, something of its own. Each of these changes a `Doing` that rolls along (him.ts); `t` is in seconds.

/** What it knows of him, from one tick a little while ago. */
export interface Seen { up: number; vy: number; crouch: number; v: number; danger: number; squeak: number; fall: number }

/** As it rolls along at `v` metres a second; `gone`: how far, in its own size. */
export function rolls(d: Doing, { v, up, vy, crouch, danger, squeak }: Seen, gone: number, t: number): void {
  const fast = Math.abs(v)
  d.turn = -gone
  d.legs = fast < 0.7 ? 'stands' : fast < 6.4 ? 'runs' : 'blurs'
  d.stride = gone * 2.4
  d.bend = Math.min(0.3, fast * 0.03) * Math.sign(v || 1) + (fast < 0.7 ? 0.05 * Math.sin(t * 2.2) : 0.04 * Math.sin(gone * 2.4))
  d.ears = Math.min(1, fast * 0.09)
  d.tail = 0.1 + Math.min(0.8, fast * 0.08) + 0.12 * Math.sin(t * 3)
  arms(d, [-0.9 + 0.3 * Math.sin(gone * 2.4), 1.2], [-0.5 - 0.3 * Math.sin(gone * 2.4), 1.1])
  if (fast < 0.7 && t % 3.4 < 0.17) d.eye = 'shut'
  if (crouch > 0.05) { d.crouch = crouch; d.flat = crouch * 0.3; d.ears = -0.7 * crouch; d.mouth = 'grit'; d.eye = 'narrow'; arms(d, [-2.2, 0.5], [-2, 0.4]) }
  if (up > 0.12) {
    d.up = up
    d.off = Math.min(0.5, up * 0.3)
    d.legs = 'hangs'
    d.crouch = -0.2
    d.ears = vy > 0 ? -0.8 : 1; d.tail = vy > 0 ? -0.6 : 1
    d.mouth = 'open'
    if (vy < 0) d.eye = 'wide'
    arms(d, [2.7, 0.3], [0.5, 0.3], 2.1)
  }
  if (danger > 0.3) {
    // All but over: it rows with both arms.
    const k = Math.min(1, danger), w = Math.sin(t * 9)
    d.tilt = 0.24 * k * Math.sin(t * 5.2); d.bend = -0.35 * k * Math.sin(t * 5.2 + 0.7)
    d.eye = 'wide'; d.mouth = 'grit'; d.legs = 'stands'
    arms(d, [2.75 + w * 0.8, 0.3], [0.4 - w * 0.8, 0.3], 2.4)
  }
  if (squeak > 0) { d.mouth = 'open'; d.eye = 'shut'; d.nod = -0.35; d.crouch = -0.25; d.ears = 1; arms(d, [-2.5, 0.5], [-2.2, 0.5], 1.2) }
}
/** The lines a squeak has, before its nose. */
export function cries(p: Pen, d: Doing, t: number): void {
  for (let k = -2; k <= 2; k++) { const a = 0.3 + k * 0.33, r = 0.25 + 0.16 * ((t * 12 + k + 2) % 2), l = k % 2 ? 0.55 : 0.95; p.line([1.45 + Math.cos(a) * r, 3.35 + d.up + Math.sin(a) * r, 1.45 + Math.cos(a) * (r + l), 3.35 + d.up + Math.sin(a) * (r + l)], 2.4, 1, CORNERS) }
}
/** It brakes: back on its heels, the wheel flat, `much` 0 to 1. */
export function brakes(d: Doing, much: number): void { d.bend = -0.5 * much; d.flat = 0.45 * much; d.legs = 'stands'; d.eye = 'shut'; d.mouth = 'grit'; d.ears = -0.6; arms(d, [0.5, 0.3], [0.7, 0.2], 1.3) }
/** Chalk that comes off: where the wheel drags, and a little of it always, down the wall. */
export function dust(p: Pen, x: number, much: number, n: number): void {
  for (let i = 0; i < 3; i++) {
    const [a, b] = [x + 0.9 + i * 0.42 + 0.1 * shake(n, i, 1), 0.2 + 0.24 * i + 0.1 * shake(n, i, 2)]
    if (much > 0.25) p.bow(a, b, 0.2 + 0.09 * i, 0.4 + shake(n, i, 3), 5.4, 1.3, 0.8 * much)
    p.dot(a + 0.3, b + 0.4 + 0.2 * shake(n, i, 4), 0.045, much)
  }
}

/** He fell. `fall`: in which part of it he is, and how far through that: 1 flies, 2 lies there, 3 runs, 4 heaves it up. */
export function falls(p: Pen, d: Doing, fall: number, t: number): void {
  const part = Math.floor(fall), u = fall - part
  // It rolls on a little, and falls over.
  const FAR = 2.5
  d.wheelX = part === 1 ? FAR * (1 - (1 - u) ** 2) : FAR * (part === 4 ? 1 - u : 1)
  d.coin = part === 1 ? soft(u, 0.35, 0.8) : part === 4 ? 1 - soft(u, 0, 0.5) : 1
  d.turn = -d.wheelX * 1.2
  d.bend = 0
  if (part === 1) {
    d.stride = t * 24
    d.heX = 0.4 * u; d.heY = 1.1 * 4 * u * (1 - u) - 2 * u * u - 0.9 * u * 0.3
    d.heTurn = -(Math.PI * 2.5) * u; d.legs = 'hangs'; d.eye = 'wide'; d.mouth = 'open'; d.ears = 1
    arms(d, [2.4 + u * 5, 0.2], [0.6 - u * 5, 0.2], 1.4)
  } else if (part === 2) {
    d.heX = 0.2; d.heY = -2.2; d.heTurn = -Math.PI / 2; d.legs = 'hangs'; d.eye = 'gone'; d.mouth = 'flat'; d.tail = -0.4
    d.stride = t * 30 * (1 - u)
    arms(d, [1.4, 0.1], [1.7, 0.1], 1.3)
    stars(p, 1.6, 1.5, t * 12)
  } else if (part === 3) {
    d.heX = 0.4 + (FAR - 1.6) * u; d.heY = -2; d.legs = 'runs'; d.stride = u * 14; d.bend = 0.3; d.eye = 'wide'; d.ears = 1
    arms(d, [0.3, 0.3], [0.1, 0.3], 1.4)
  } else {
    const hops = soft(u, 0.4, 1)
    d.heX = d.wheelX - 1.2 * (1 - hops); d.heY = -2 * (1 - hops) + 0.7 * hill(u, 0.4, 1); d.legs = hops ? 'hangs' : 'stands'; d.mouth = 'grit'
    arms(d, [0.2, 0.3], [0, 0.3], 1.4)
  }
}

/** It waves from here on, and now and then it tries once more whether it can go on. */
const WAVES = 0.95, AGAIN = 6
/** At the edge of the wall there is no more wall. It brakes; looks what there is; pushes; and then it waves him in, for he can go there. */
export function atTheEdge(d: Doing, since: number): void {
  const t = since < WAVES ? since : 0.25 + ((since - 0.25) % AGAIN)
  if (t < 0.25) { brakes(d, 1 - soft(t, 0.16, 0.25)); d.tilt = -0.3 * hill(t, 0.02, 0.24); return }
  if (t < 0.65) {
    // On its toes, a hand over its eyes.
    const u = soft(t, 0.25, 0.34) * (1 - soft(t, 0.58, 0.65))
    d.bend = 0.85 * u; d.heX = 0.35 * u; d.nod = -0.3 * u; d.legs = 'tiptoe'; d.eye = 'wide'; d.mouth = 'flat'; d.ears = 0.4; d.tail = 1
    arms(d, [0.9, 1.7], [-2.4, 0.4], 1.35)
    return
  }
  if (t < WAVES) {
    // As if there were glass.
    const k = Math.sin((t - 0.65) * 21)
    d.bend = 0.3 + 0.14 * k; d.eye = 'shut'; d.mouth = 'grit'; d.legs = 'runs'; d.stride = -t * 22; d.turn -= (t - 0.65) * 5; d.ears = -0.4
    arms(d, [0.12, 0.05], [-0.16, 0.05], 2.9)
    return
  }
  const w = (t - WAVES) * 6.6, beat = Math.sin(w), turns = Math.floor((t - WAVES) / 1.9) % 2 === 0
  // Come on: the whole arm, from behind over its head to the gate.
  d.front = turns
  d.off = 0.28 * Math.max(0, beat); d.legs = beat > 0.3 ? 'hangs' : 'stands'; d.crouch = beat < 0 ? 0.25 * -beat : -0.1
  d.eye = 'open'; d.mouth = turns ? 'open' : 'smile'; d.ears = beat; d.tail = 0.6 + 0.4 * beat
  d.nod = -0.1 * beat; d.bend = 0.12 * beat
  arms(d, [-0.06 - 0.4 * Math.cos(w), 0.02 + 0.34 * Math.sin(w)], [-2.3, 0.6], 2.9)
}

/** Seconds from one piece of nonsense to the next; and how long each of them lasts. */
export const BORED = { from: 3, each: 7.4, one: 5.6 }
/** Nobody moves. `t`: for how long already, from the moment at which it could not stand it any more. */
export function bored(p: Pen, d: Doing, t: number): void {
  const n = Math.floor(t / BORED.each), u = t - n * BORED.each
  d.legs = 'stands'
  if (u > BORED.one) { d.front = u < BORED.one + 1.1; d.eye = u % 0.8 < 0.12 ? 'shut' : 'open'; arms(d, [-2.2, 1.9], [-1, -1.9]); return }
  if (n % 2 === 0) unravels(p, d, u)
  else heads(d, u)
}
/** It finds the end of the line it is drawn with. */
function unravels(p: Pen, d: Doing, t: number): void {
  d.turn = 0
  if (t < 0.7) { d.bend = 0.9 * soft(t, 0, 0.4); d.eye = 'narrow'; d.mouth = 'flat'; arms(d, [-0.9, 0.2], [-0.6, 0.6], 1.9); return }
  const pulls = soft(t, 0.7, 3), back = soft(t, 4.5, 4.75), part = Math.max(0, 1 - pulls) + back
  d.part = part >= 1 ? 1 : part
  d.heY = -2 * (1 - Math.min(1, part))
  if (t < 3.1) {
    const k = Math.sin(t * 13)
    d.bend = 0.2 - 0.15 * k; d.eye = 'open'; d.mouth = 'smile'
    arms(d, [-0.2 + 0.7 * k, 0.5], [0.3 - 0.7 * k, 0.4], 1.35)
  } else if (t < 4.3) { d.front = true; d.eye = t < 3.4 ? 'open' : 'wide'; d.mouth = 'flat'; d.legs = 'sits'; arms(d, [2.7, 0.7], [0.4, 0.7], 1.3) }
  else { d.mouth = 'grit'; d.eye = 'shut'; arms(d, [1.8 - 2.6 * back, 0], [1.5 - 2.4 * back, 0], 1.6); d.up = 0.5 * hill(t, 4.5, 5.1); d.crouch = 0.6 * hill(t, 4.95, 5.5) }
  // What it has pulled out so far lies about before it.
  const long = pulls * (1 - back)
  if (long < 0.05) return
  const high = 2 * Math.min(1, part), many = Math.max(3, Math.round(long * 15))
  // From its hand down in a curl, for a straight one looks like a third leg; and there it lies in a heap.
  const q: number[] = [0.72, high + 0.95, 1.15, high * 0.7 + 0.95, 0.95, high * 0.5 + 0.7, 1.3, high * 0.3 + 0.75]
  for (let i = 0; i < many; i++) { const a = i * 1.45; q.push(1.65 + Math.cos(a) * (0.3 + 0.022 * i), 0.42 * long + 0.1 + Math.sin(a) * (0.12 + 0.024 * i) * long) }
  p.line(q, 1.5)
}
/** What does one do with one's hands? One takes off one's head and spins it on a finger. */
function heads(d: Doing, t: number): void {
  d.eye = 'open'
  if (t < 0.6) { arms(d, [1.2, 0.5], [0.9, 0.5], 1.2); d.crouch = 0.3 * soft(t, 0, 0.5); d.eye = 'shut'; return }
  const off = soft(t, 0.6, 0.9), on = soft(t, 4.1, 4.4), away = off * (1 - on)
  // Up, and twice into the air; the second time it comes down the wrong way round.
  const flies = 1.1 * hill(t, 1.9, 2.6) + 1.5 * hill(t, 2.9, 3.8)
  d.headX = 0.75 * away; d.headY = 0.35 * away + flies * 0.5
  d.headTurn = -away * between(t, 0.9, 3.9) * Math.PI * 6
  d.eye = t > 1 && t < 4 ? 'gone' : 'open'
  arms(d, [0.75, 0.5], [-2.3, 0.5], 1.5)
  if (t > 4) {
    // Something is not right. Ah.
    const turns = soft(t, 5, 5.25)
    d.headWide = -1 + 2 * turns; d.headTurn = 0; d.eye = t < 5 ? 'wide' : 'open'; d.mouth = t < 5 ? 'flat' : 'smile'
    if (Math.abs(d.headWide) < 0.2) d.headWide = 0.2
    arms(d, t > 4.7 ? [1.5, 0.3] : [-0.6, 1], t > 4.7 ? [0.9, 0.5] : [-0.3, 1], 1.25)
    d.crouch = 0.3 * hill(t, 4.1, 4.5)
  }
}
/** Something is drawn over again and again, and a little of it is always left on the wall: wide and pale, behind it. `long`: how far it has come in the last half second. */
export function smear(p: Pen, long: number, n: number): void {
  if (long < 0.3) return
  for (const [i, y] of [0.35, 1.1, 1.8, 2.7, 3.5].entries()) {
    const l = Math.min(4.5, long) * (0.75 + 0.25 * shake(n >> 1, i, 5))
    p.line([-0.5, y + 0.1 * shake(n, i, 6), -0.5 - l * 0.5, y + 0.08, -0.5 - l, y - 0.1], 7, 0.24)
  }
  // Fast: three lines, as one draws them.
  if (long > 3) for (let i = 0; i < 3; i++) p.line([-1.4, 1 + i * 1.05, -2.3 - 0.4 * shake(n, i, 8), 1 + i * 1.05], 1.2, 0.8, CORNERS)
}

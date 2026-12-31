import { atIn, hex, sub, turned, unit, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, blue, face, gold, line, puff, red, tau, teal, wheat, white } from '../../../roll/props/kit'
import { wink } from '../../cast/habits'
import { knitted } from '../../cast/figures/granny'
import { folded, sunglasses, swimRing, wool } from '../../cast/figures/seaside'
import { STUFF } from '../../types'
import type { LiftPose } from '../pose'
import { parasolOf } from '../first/gran'

// Grandma. She wants to the beach, today, and she is dressed for it: a rubber ring round her waist, a folded deck chair under
// her arm. On top of fourteen hats she sits as in a bus and knits.

/** She is drawn 3 m tall and set down smaller: Lift.size. */
export const GRANNY = 0.76

const steel = hex(0xdfe6f2)
const STEPS = 6

/** Held at its handle, up along y. Shut it is a lance in red and white, open a roof. */
export function parasol(s: Sink, f: Frame, open: number): void {
  line(s, f, [0, -0.35, 0], [0, 2.5, 0], 0.05, wheat, 6)
  puff(s, at(f, [0, 2.56, 0]), [0.09, 0.12, 0.09], gold, 7, 1)
  puff(s, at(f, [0.07, -0.38, 0]), [0.14, 0.08, 0.07], wheat, 6)
  const n = 12
  const r = 0.17 + 1.25 * open, low = 0.75 + 0.95 * open
  const p = (i: number, k: number): V3 => {
    const a = (i / n) * tau
    // A few points down each rib, bowed when it is open.
    const u = k / STEPS
    return atIn(f, [Math.cos(a) * r * Math.sin(u * tau / 4), 2.42 - (2.42 - low) * (open > 0.3 ? u * u * 0.9 + u * 0.1 : u), Math.sin(a) * r * Math.sin(u * tau / 4)])
  }
  // One layer of cloth: the painter knows that it has two sides. It is round, so its corners share the way they look.
  const mid = atIn(f, [0, low - 0.7, 0])
  for (let i = 0; i < n; i++) for (let k = 0; k < STEPS; k++) {
    s.room(6)
    for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]] as const) {
      const q = p(i + a, k + b)
      s.corner(...q, ...unit(sub(q, mid)), i % 2 ? white : red, STUFF.cloth)
    }
  }
}

/** Her foot in the origin, she looks along +x. */
export function granny(s: Sink, p: LiftPose): void {
  const { t, now } = p
  const sits = p.does === 'rides' || p.does === 'sits' || p.does === 'there'
  const flies = p.does === 'flies' || p.does === 'hops' || p.does === 'leaves'
  const walks = p.does === 'runs' || p.does === 'walks'
  const cross = p.does === 'cross', worry = p.danger
  const bob = p.does === 'waits' && p.wave ? Math.abs(Math.sin(now * 6)) * 0.12 : walks ? Math.abs(Math.sin(now * 9)) * 0.12 : 0
  // Sitting, her seat is on what is under her; standing it is a leg's length up.
  const high = p.does === 'there' ? 0.95 : sits ? 0.3 : 0.98
  const g = turned([0, high + bob, 0], 0, walks ? Math.sin(now * 9) * 0.09 : 0)
  const ahead = p.does === 'there' ? -0.38 : flies ? 0.25 * Math.sin(now * 14) : -0.12 * p.high + (p.point !== null ? 0.1 : 0) + (walks ? 0.24 : 0)
  const body = at(g, [0, 0.24, 0], 0, sits ? -p.lean * 0.8 : 0, -ahead)

  let nod = -0.08, look = 0
  if (p.does === 'waits' && !p.wave) {
    // Nobody there: up the road, at her wrist, up the road.
    const u = (now * 0.32) % 1
    look = u < 0.4 ? 0.7 : u < 0.7 ? -0.25 : 0.55
    nod = u >= 0.4 && u < 0.7 ? 0.45 : -0.05
  }
  if (p.asleep) [look, nod] = [0.25, 0.42 * p.asleep]
  if (p.does === 'rides' && p.point !== null && p.v > 0.5 && now % 5 > 3.6) look = -0.6
  if (cross) [look, nod] = [Math.sin(t * 16) * 0.35, 0.02]
  const head = at(body, [0.03, 1.55, 0], look, 0.06 * Math.sin(now * 2.1) + (sits ? p.lean * 0.5 : 0), -nod)

  // ---- her arms say what she wants: where her right hand is and where her left one, in the axes of her body, and how far the elbows stick out
  const sail = p.does === 'waits' ? parasolOf(p.own, now * 60) : 0
  let right: V3, left: V3, out: readonly [number, number] = [0.1, 0.1]
  // For what she holds: x to her left, y up, z ahead.
  const hold = (x: number, y: number, z: number, yaw = 0, pitch = 0, roll = 0): Frame => at(at(body, [0, 0, 0], Math.PI / 2), [x, y, z], yaw, pitch, roll)
  const flail = (k: number): V3 => [0.3, 1.25 + 0.4 * Math.sin(now * 15 - k * 2), k * (0.95 + 0.15 * Math.sin(now * 17 - k))]
  if (flies || p.high > 0.4) [right, left] = [flail(1), flail(-1)]
  else if (sail > 0) {
    // Out of the sky, both hands on it, the chair hung over her back.
    folded(s, hold(-0.1, 0.5, -1.02, 0, 0.1, 0.5))
    ;[right, left, out] = [[0.5, 1.75, 0.1], [0.5, 1.75, -0.1], [0.16, 0.16]]
    parasol(s, hold(0, 1.72, 0.5, 0, 0, 0.1 * Math.sin(now * 3)), sail)
  } else if (walks && p.wave) {
    // Wait! Both arms up, the chair on her back.
    folded(s, hold(-0.1, 0.5, -1.02, 0, 0.1, 0.5))
    ;[right, left] = [flail(1), flail(-1)]
    right = [right[0], right[1] + 0.35, right[2]]
    left = [left[0], left[1] + 0.35, left[2]]
  } else if (p.does === 'waits' || walks) {
    // Outside the ring, under her arm.
    folded(s, hold(-1.2, 0.3, 0.1, 1.35, 0, 0.13))
    right = [0.3, 0.2, 1.06]
    left = p.wave ? [0.2, 1.78, -1.02 - Math.sin(now * 10) * 0.28] : nod > 0.3 ? [0.72, 0.62, -0.24] : [0.42, -0.05, -0.52]
    out = [0.1, p.wave ? 0.1 : 0.2]
  } else if (cross) [right, left, out] = [[0.6, 0.3, -0.12], [0.62, 0.42, 0.12], [0.32, 0.32]]
  else if (p.does === 'there') {
    // She does not wake up for it: the parasol goes up, waits, and comes down to her right, where he has to go (isle/home/opera.ts).
    const { waves = 0 } = (p.own ?? {}) as { waves?: number }, up = Math.min(1, waves), down = Math.max(0, waves - 1), shows = waves > 0.04
    const x = 0.72 + 0.24 * down, y = -0.05 + up * 1.1 - down * 0.35
    ;[right, left, out] = [[0.35, -0.05, 0.72], shows ? [0.35, y, -x] : [0.35, -0.05, -0.72], [0.15, shows ? 0.12 : 0.15]]
    if (shows) parasol(s, hold(x, y, 0.35, 0, 0.38, -down * 1.35 + (1 - up) * 1.2), Math.max(0, down * 1.4 - 0.4))
  }
  else if (worry > 0.12) {
    // It wobbles: up with the feet, and the parasol opens over her head.
    const k = Math.min(1, worry * 3)
    left = [0.45, 0.75 + 0.35 * k, -0.25]
    right = [0.5, 0.7 + 0.35 * k, 0.15]
    out = [0.15, 0.1]
    parasol(s, hold(0.12, 0.75 + 0.35 * k, 0.45, 0, 0.7 * (1 - k), -0.15 + p.lean), k)
  } else if (p.wrong > 0.5) [right, left, out] = [[0.6, 0.28, -0.12], [0.62, 0.36, 0.1], [0.3, 0.3]]
  else {
    // The parasol along the road like a lance, and with the other hand she holds the wool.
    const jab = p.point === null ? 0 : 0.12 * Math.max(0, Math.sin(now * 5)) ** 3
    left = [0.62 + jab, 0.72, -0.5]
    parasol(s, hold(0.52, 0.76, 0.66 + jab, 0.06, tau / 4 - 0.34, 0), 0)
    const knit = Math.sin(now * 13) * 0.05
    right = [0.62, 0.28 + knit, 0.34]
    out = [0.24, 0.06]
    wool(s, hold(-0.3, 0.2, 0.74, now * 0.4, now * 0.3))
    const f = hold(0, 0, 0)
    line(s, f, [-0.5, 0.25, 0.72], [-0.02, 0.62 + knit, 0.84], 0.026, steel, 5)
    line(s, f, [-0.02, 0.22, 0.76], [-0.46, 0.6 - knit, 0.86], 0.026, steel, 5)
  }

  const swing = p.does === 'rides' ? Math.min(1, Math.abs(p.v) / 8) * 0.2 * Math.sin(now * 5) : 0
  const step = Math.sin(now * 9) * 0.6, lies = p.does === 'there'
  const kick = sits ? [-worry * 1.4 + swing - (lies ? 0.7 : 0), -worry * 1.2 - swing - (lies ? 0.55 : 0)]
    : sail >= 1 ? [0.35 + Math.sin(now * 5) * 0.3, 0.2 - Math.sin(now * 5) * 0.3] : flies ? [Math.sin(now * 16), -Math.sin(now * 16)] : walks ? [step, -step] : cross ? [0, -Math.max(0, Math.sin(t * 14)) * 0.5] : [0, 0]
  const bent = sits ? 1 : 0
  const shins = [1, -1].map((k, i) => at(g, [bent * 0.52, 0.08, k * 0.25], k * -0.1, 0, bent * 0.35 - kick[i]!))
  const elbow = (hand: V3, k: number, by: number): V3 => atIn(body, [hand[0] / 2, (0.66 + hand[1]) / 2 - by * 0.7, (k * 0.36 + hand[2]) / 2 + k * by])
  const seen = knitted(s, {
    body, head, hands: [atIn(body, right), atIn(body, left)], elbows: [elbow(right, 1, out[0]), elbow(left, -1, out[1])],
    hips: [atIn(g, [0, 0.12, 0.25]), atIn(g, [0, 0.12, -0.25])], knees: [atIn(shins[0]!, [bent * 0.1, 0.02, 0]), atIn(shins[1]!, [bent * 0.1, 0.02, 0])],
    feet: [at(shins[0]!, [0, -0.9, 0]), at(shins[1]!, [0, -0.9, 0])],
    mien: {
      shut: lies ? 0 : p.asleep ? 1 : cross ? 0.35 : 0, wide: flies ? 1 : Math.min(1, worry * 2), open: flies ? 1 : p.high > 0.4 ? 0.8 : p.wave ? 0.45 + 0.35 * Math.sin(now * 11) : Math.max(worry * 1.5, p.asleep || cross || lies || p.wrong > 0.5 || nod > 0.3 ? 0 : 0.3),
      smile: cross ? -1 : p.wrong > 0.5 ? -0.6 : flies || worry > 0.3 ? -0.2 : 0.9, brow: cross || p.wrong > 0.5 ? -1 : flies || worry > 0.12 ? 1 : 0.25,
    },
    // Whom she likes the look of gets a wink, as soon as he is there.
    wink: p.does === 'waits' && p.wave ? wink({ now, seed: 5, him: p.him ?? null, me: HER }, since(p, now)) : 0,
    live: { now, seed: 5, him: look || p.asleep || lies ? null : p.him ?? null, me: p.me ?? HER },
  })
  if (lies) sunglasses(s, seen)
  else swimRing(s, at(body, [0, sits ? -0.1 : 0.02, 0], 0.5))
}
const HER = {}
/** Seconds since he has come near enough to be waved at. */
const came = new WeakMap<object, number>()
function since({ me = HER }: LiftPose, now: number): number {
  const last = came.get(me)
  if (last === undefined || now < last || now - last > 60) came.set(me, now)
  return now - (came.get(me) ?? now)
}

/** Where her hands are, how she holds her head, and how much she laughs: at the long table (isle/home/guests.ts). She sits, her seat is at the origin of the frame, and she looks along its +x.
 *  Hands in the axes of her body: x to her left, y up, z ahead. */
export interface Seated { look: number; nod: number; hands: readonly [right: V3, left: V3]; joy: number; now: number }
export function grannySits(s: Sink, o: Frame, { look, nod, hands, joy, now }: Seated): void {
  const g = at(o, [0, 0.08, 0]), shakes = joy * Math.sin(now * 21) * 0.045
  const body = at(g, [0, 0.24 + Math.abs(shakes), 0], look * 0.18, 0, joy * 0.2 - 0.08)
  const [right, left] = hands.map(([x, y, z]): V3 => [z, y, -x]) as [V3, V3]
  const elbow = (hand: V3, k: number): V3 => atIn(body, [hand[0] / 2, (0.66 + hand[1]) / 2 - 0.11, (k * 0.36 + hand[2]) / 2 + k * 0.16])
  const shins = [1, -1].map((k) => at(g, [0.52, 0.08, k * 0.25], k * -0.1, 0, 0.35))
  knitted(s, {
    body, head: at(body, [0.03, 1.55 + shakes, 0], look * 0.82, 0.05 * Math.sin(now * 1.7), nod + joy * 0.25), hands: [atIn(body, right), atIn(body, left)], elbows: [elbow(right, 1), elbow(left, -1)],
    hips: [atIn(g, [0, 0.12, 0.25]), atIn(g, [0, 0.12, -0.25])], knees: [atIn(shins[0]!, [0.1, 0.02, 0]), atIn(shins[1]!, [0.1, 0.02, 0])], feet: [at(shins[0]!, [0, -0.9, 0]), at(shins[1]!, [0, -0.9, 0])],
    mien: { open: joy * (0.55 + 0.45 * Math.abs(Math.sin(now * 12))), smile: 0.9, brow: 0.25 + joy * 0.6, shut: joy > 0.6 ? 0.7 : 0 }, live: { now, seed: 5, him: null, me: HER },
  })
}

/** Sun, sea, a parasol: what she has in her head. */
export function beach(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  puff(s, at(f, [0.36, 0.34, -0.2]), [0.17, 0.17, 0.1], gold, 12)
  for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) puff(s, at(f, [-0.48 + j * 0.32 + (i % 2) * 0.12, -0.16 - i * 0.1, -0.1 + i * 0.1]), [0.2, 0.09, 0.08], i % 2 ? teal : blue, 7)
  puff(s, at(f, [0, -0.52, 0.3]), [0.56, 0.17, 0.12], wheat, 12)
  line(s, f, [-0.18, -0.46, 0.5], [-0.08, 0.24, 0.5], 0.028, white, 5)
  for (let i = 0; i < 6; i++) {
    const [a, b] = [i / 6, (i + 1) / 6].map((u) => Math.PI * (0.08 + u))
    const p = (r: number, v: number): V3 => atIn(f, [-0.07 + Math.cos(v) * r * 1.1, 0.12 + Math.sin(v) * r * 0.9, 0.55])
    s.quad(p(0, a), p(0.34, a), p(0.34, b), p(0, b), [0, 0, 1], i % 2 ? white : red, 0)
  }
}

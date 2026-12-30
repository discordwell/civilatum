import { atIn, hex, turned, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { at, blue, face, gold, ink, lathe, line, oak, pink, puff, red, sides, tau, teal, violet, wheat, white } from '../../../roll/props/kit'
import { grandmaHead, skin } from '../../../roll/props/family'
import { part, put } from '../../places/trail/bake'
import type { LiftPose } from '../pose'

// Grandma. She wants to the beach, today, and she is dressed for it: a rubber ring round her waist, a folded deck chair under
// her arm. On top of fourteen hats she sits as in a bus and knits.

/** She is drawn 3 m tall and set down smaller: Lift.size. */
export const GRANNY = 0.76

const steel = hex(0xdfe6f2)

/** An arm from her shoulder to where her hand is, in the axes of her body; `bend` pushes the elbow out. */
function arm(s: Sink, body: Frame, side: number, hand: V3, bend = 0.25): void {
  const from: V3 = [side * 0.4, 0.66, 0.02]
  const mid: V3 = [(from[0] + hand[0]) / 2 + side * bend, (from[1] + hand[1]) / 2 - bend * 0.6, (from[2] + hand[2]) / 2]
  line(s, body, from, mid, 0.19, violet, 8)
  puff(s, at(body, from), [0.24, 0.24, 0.24], violet, 8)
  puff(s, at(body, mid), [0.17, 0.17, 0.17], violet, 7)
  line(s, body, mid, hand, 0.125, skin, 7)
  puff(s, at(body, hand), [0.19, 0.19, 0.17], skin, 8)
}

/** Held at its handle, up along y. Shut it is a lance in red and white, open a roof. */
export function parasol(s: Sink, f: Frame, open: number): void {
  line(s, f, [0, -0.35, 0], [0, 2.5, 0], 0.05, wheat, 6)
  puff(s, at(f, [0, 2.56, 0]), [0.09, 0.12, 0.09], gold, 7, 1)
  puff(s, at(f, [0.07, -0.38, 0]), [0.14, 0.08, 0.07], wheat, 6)
  const n = 12
  const r = 0.17 + 1.25 * open, low = 0.75 + 0.95 * open
  const p = (i: number, k: number): V3 => {
    const a = (i / n) * tau
    // Three points down each rib, bowed when it is open.
    const u = k / 3
    return atIn(f, [Math.cos(a) * r * Math.sin(u * tau / 4), 2.42 - (2.42 - low) * (open > 0.3 ? u * u * 0.9 + u * 0.1 : u), Math.sin(a) * r * Math.sin(u * tau / 4)])
  }
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) {
    const c = i % 2 ? white : red
    face(s, p(i + 1, k), p(i, k), p(i, k + 1), p(i + 1, k + 1), c)
    if (open > 0.3) face(s, p(i, k), p(i + 1, k), p(i + 1, k + 1), p(i, k + 1), c)
  }
}

function ring(s: Sink, f: Frame, up = 0): void {
  const paints = [red, white]
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * tau
    const g = at(f, [Math.sin(a) * 0.78, up, Math.cos(a) * 0.78], a)
    puff(s, g, [0.36, 0.27, 0.29], paints[i % 2], 8, 1)
  }
}
const chair = (s: Sink, f: Frame): void => {
  for (const x of [-0.5, 0.5]) line(s, f, [x, -1, 0], [x, 1, 0], 0.06, oak, 5)
  for (let j = 0; j < 5; j++) face(s, atIn(f, [-0.46 + j * 0.184, -0.9, 0.03]), atIn(f, [-0.276 + j * 0.184, -0.9, 0.03]), atIn(f, [-0.276 + j * 0.184, 0.9, 0.03]), atIn(f, [-0.46 + j * 0.184, 0.9, 0.03]), j % 2 ? white : red)
  for (let j = 0; j < 5; j++) face(s, atIn(f, [-0.276 + j * 0.184, -0.9, -0.03]), atIn(f, [-0.46 + j * 0.184, -0.9, -0.03]), atIn(f, [-0.46 + j * 0.184, 0.9, -0.03]), atIn(f, [-0.276 + j * 0.184, 0.9, -0.03]), j % 2 ? white : red)
}

function legs(s: Sink, g: Frame, bent: number, kick: readonly [number, number]): void {
  for (const [i, side] of sides.entries()) {
    const knee = at(g, [side * 0.27, 0.08, bent * 0.52], side * 0.1, -bent * 0.35 + kick[i])
    if (bent > 0.2) line(s, g, [side * 0.25, 0.1, 0], [side * 0.27, 0.08, bent * 0.52], 0.2, pink, 8)
    line(s, knee, [0, 0, 0], [0, -0.8, 0], 0.125, white, 7)
    for (const y of [-0.28, -0.47]) lathe(s, knee, [[y, 0.133], [y + 0.1, 0.133]], pink, 8, 0, 'none')
    puff(s, at(knee, [0, -0.85, 0.1]), [0.198, 0.159, 0.346], red, 8, 1)
  }
}

/** Her foot in the origin, she looks along +x. */
export function granny(s: Sink, p: LiftPose): void {
  const f = turned([0, 0, 0], Math.PI / 2)
  const { t, now } = p
  const sits = p.does === 'rides' || p.does === 'sits' || p.does === 'there'
  const flies = p.does === 'flies' || p.does === 'hops' || p.does === 'leaves'
  const walks = p.does === 'runs' || p.does === 'walks'
  const cross = p.does === 'cross'
  const bob = p.does === 'waits' && p.wave ? Math.abs(Math.sin(now * 6)) * 0.12 : walks ? Math.abs(Math.sin(now * 9)) * 0.12 : 0
  // Sitting, her seat is on what is under her; standing it is a leg's length up.
  const high = p.does === 'there' ? 0.95 : sits ? 0.3 : 0.98
  const g = at(f, [0, high + bob, 0], 0, 0, walks ? Math.sin(now * 9) * 0.09 : 0)
  const worry = p.danger
  const body = at(g, [0, 0.24, 0], 0, p.does === 'there' ? -0.38 : flies ? 0.25 * Math.sin(now * 14) : -0.12 * p.high + (p.point !== null ? 0.1 : 0) + (walks ? 0.24 : 0), sits ? -p.lean * 0.8 : 0)
  lathe(s, body, [[-0.23, 0.56, pink], [-0.12, 0.62], [0.72, 0.453], [0.91, 0.265]], violet)
  for (let j = -3; j <= 3; j++) puff(s, at(body, [j * 0.117, 0.635 + j * j * 0.022, 0.468 - j * j * 0.029]), [0.085, 0.085, 0.085], white, 6)
  if (p.does !== 'there') ring(s, body, sits ? -0.1 : 0.02)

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
  const head = at(body, [0, 1.55, 0.03], look, nod, 0.06 * Math.sin(now * 2.1) + (sits ? p.lean * 0.5 : 0))
  grandmaHead(s, head)
  if (p.does === 'there') for (const side of sides) lathe(s, at(head, [0.302 * side, 0, 0.66], 0.36 * side, tau / 4), [[-0.03, 0.25], [0.05, 0.25]], ink, 12, 1)

  // ---- her arms say what she wants
  const flail = (k: number): V3 => [k * (0.95 + 0.15 * Math.sin(now * 17 + k)), 1.25 + 0.4 * Math.sin(now * 15 + k * 2), 0.3]
  if (flies || p.high > 0.4) {
    for (const side of sides) arm(s, body, side, flail(side), 0.1)
  } else if (p.does === 'waits' || walks) {
    chair(s, at(body, [-0.74, 0.32, 0.12], 0.2, 0.25, 0.22))
    arm(s, body, -1, [-0.72, 0.2, 0.45], 0.1)
    if (p.wave) arm(s, body, 1, [1.02 + Math.sin(now * 10) * 0.28, 1.78, 0.2], 0.1)
    else arm(s, body, 1, nod > 0.3 ? [0.24, 0.62, 0.72] : [0.52, -0.05, 0.42], 0.2)
  } else if (cross) {
    arm(s, body, 1, [-0.12, 0.42, 0.62], 0.32)
    arm(s, body, -1, [0.12, 0.3, 0.6], 0.32)
  } else if (p.does === 'there') {
    arm(s, body, -1, [-0.72, -0.05, 0.35], 0.15)
    // She does not wake up for it: the parasol goes up, waits, and comes down to her right, where he has to go (isle/home/opera.ts).
    const { waves = 0 } = (p.own ?? {}) as { waves?: number }
    if (waves < 0.04) arm(s, body, 1, [0.72, -0.05, 0.35], 0.15)
    else {
      const up = Math.min(1, waves), down = Math.max(0, waves - 1), hand: V3 = [0.72 + 0.24 * down, -0.05 + up * 1.1 - down * 0.35, 0.35]
      arm(s, body, 1, hand, 0.12)
      parasol(s, at(body, hand, 0, 0.38, -down * 1.35 + (1 - up) * 1.2), Math.max(0, down * 1.4 - 0.4))
    }
  } else if (worry > 0.12) {
    // It wobbles: up with the feet, and the parasol opens over her head.
    const k = Math.min(1, worry * 3)
    arm(s, body, 1, [0.25, 0.75 + 0.35 * k, 0.45], 0.1)
    arm(s, body, -1, [-0.15, 0.7 + 0.35 * k, 0.5], 0.15)
    parasol(s, at(body, [0.12, 0.75 + 0.35 * k, 0.45], 0, 0.7 * (1 - k), -0.15 + p.lean), k)
  } else if (p.wrong > 0.5) {
    arm(s, body, 1, [-0.1, 0.36, 0.62], 0.3)
    arm(s, body, -1, [0.12, 0.28, 0.6], 0.3)
  } else {
    // The parasol along the road like a lance, and with the other hand she holds the wool.
    const jab = p.point === null ? 0 : 0.12 * Math.max(0, Math.sin(now * 5)) ** 3
    arm(s, body, 1, [0.5, 0.72, 0.62 + jab], 0.06)
    parasol(s, at(body, [0.52, 0.76, 0.66 + jab], 0.06, tau / 4 - 0.34, 0), 0)
    const knit = Math.sin(now * 13) * 0.05
    arm(s, body, -1, [-0.34, 0.28 + knit, 0.62], 0.24)
    puff(s, at(body, [-0.3, 0.2, 0.72]), [0.24, 0.22, 0.22], teal, 8)
    line(s, body, [-0.5, 0.25, 0.7], [-0.02, 0.62 + knit, 0.82], 0.028, steel, 4)
    line(s, body, [-0.02, 0.22, 0.74], [-0.46, 0.6 - knit, 0.84], 0.028, steel, 4)
  }

  const swing = p.does === 'rides' ? Math.min(1, Math.abs(p.v) / 8) * 0.2 * Math.sin(now * 5) : 0
  const step = Math.sin(now * 9) * 0.6
  if (sits) legs(s, g, 1, [-worry * 1.4 + swing - (p.does === 'there' ? 0.7 : 0), -worry * 1.2 - swing - (p.does === 'there' ? 0.55 : 0)])
  else legs(s, g, 0, flies ? [Math.sin(now * 16), -Math.sin(now * 16)] : walks ? [step, -step] : cross ? [0, -Math.max(0, Math.sin(t * 14)) * 0.5] : [0, 0])
}

/** Where her hands are, how she holds her head, and how much she laughs: at the long table (isle/home/guests.ts). She sits, her seat is at the origin of the frame, and she looks along its +x. */
export interface Seated { look: number; nod: number; hands: readonly [left: V3, right: V3]; joy: number; now: number }
const chest = (s: Sink): void => {
  lathe(s, WORLD, [[-0.23, 0.56, pink], [-0.12, 0.62], [0.72, 0.453], [0.91, 0.265]], violet)
  for (let j = -3; j <= 3; j++) puff(s, at(WORLD, [j * 0.117, 0.635 + j * j * 0.022, 0.468 - j * j * 0.029]), [0.085, 0.085, 0.085], white, 6)
}
export function grannySits(s: Sink, o: Frame, { look, nod, hands, joy, now }: Seated): void {
  const g = at(o, [0, 0.08, 0], Math.PI / 2), shakes = joy * Math.sin(now * 21) * 0.045
  const body = at(g, [0, 0.24 + Math.abs(shakes), 0], look * 0.18, 0.08 - joy * 0.2)
  put(s, part('granny chest', chest), body)
  put(s, part('granny head', (k) => grandmaHead(k, WORLD)), at(body, [0, 1.55 + shakes, 0.03], look * 0.82, -nod - joy * 0.25, 0.05 * Math.sin(now * 1.7)))
  put(s, part('granny legs', (k) => legs(k, WORLD, 1, [0, 0])), g)
  for (const [i, side] of sides.entries()) {
    const from: V3 = [side * 0.4, 0.66, 0.02], hand = hands[i]!, mid: V3 = [(from[0] + hand[0]) / 2 + side * 0.16, (from[1] + hand[1]) / 2 - 0.1, (from[2] + hand[2]) / 2]
    limb(s, body, from, mid, 'granny sleeve', (k) => { lathe(k, WORLD, [[0, 0.19], [1, 0.17]], violet, 8, 0, 'none') })
    limb(s, body, mid, hand, 'granny arm', (k) => { lathe(k, WORLD, [[0, 0.125], [1, 0.12]], skin, 7, 0, 'none') })
    put(s, part('granny shoulder', (k) => puff(k, WORLD, [0.24, 0.24, 0.24], violet, 8)), at(body, from))
    put(s, part('granny elbow', (k) => puff(k, WORLD, [0.17, 0.17, 0.17], violet, 7)), at(body, mid))
    put(s, part('granny hand', (k) => puff(k, WORLD, [0.19, 0.19, 0.17], skin, 8)), at(body, hand))
  }
}
/** Something a metre long, stretched from one point to the other. */
function limb(s: Sink, f: Frame, a: V3, b: V3, name: string, draw: (s: Sink) => void): void {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d) || 1, g = at(f, a, Math.atan2(d[0], d[2]), Math.atan2(Math.hypot(d[0], d[2]), d[1]))
  put(s, part(name, draw), { ...g, y: [g.y[0] * l, g.y[1] * l, g.y[2] * l] })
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

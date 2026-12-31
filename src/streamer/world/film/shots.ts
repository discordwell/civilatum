import { add, clamp, cross, dot, len, mix3, mul, Sink, smooth, sub, unit } from '../../deadwatch/ending/mesh'
import { past } from '../ride/sight'
import { heightAt } from '../solid'
import type { Eye, State, V3, World } from '../types'
import { faces, moves, seen, stands, wheelOf, type Chunk, type Slab } from './coarse'
import { crownsNear, through, type Crown } from './crowns'
import { at3, headTo, SIGHTS, STANDS, sunOf, type Track } from './track'

// Where a camera can stand, and how good it is there. A shot is a pure function of the tick, so a picture between two ticks has its own eye too.
//
// `t` counts from the beginning of the track. An offset is written in his own axes: along the way he goes, to his right, up.

export type Kind =
  /** Low before him, going back as he comes: his face. */
  | 'face'
  /** Beside him, as fast as he is. */
  | 'beside'
  /** Low behind him, wide: speed, and where he is going. */
  | 'chase'
  /** It stands beside the way and turns after him as he goes past. */
  | 'stand'
  /** From the side of a flight, going along with half of it. */
  | 'arc'
  /** From where he will come down, looking up. */
  | 'below'
  /** It stands far away: he is tiny, and the island huge. */
  | 'wide'
  /** After the cheese that rolls away without him. */
  | 'cheese'
  /** Right before his face, a little below it, as he hangs in the air and knows. */
  | 'look'
  /** Down with him who falls, wherever his face is. */
  | 'down'
  /** From behind him who flies after his cheese. */
  | 'pair'
  /** It stands, and does not turn: he comes into it, or goes out of it. */
  | 'still'
  /** Down on him who lies there. */
  | 'over'
  /** Round him, once he has something to be proud of. */
  | 'round'
  /** What he saw himself. */
  | 'own'

export interface Shot {
  kind: Kind
  /** The first tick of the track it shows, and the one after its last. */
  a: number
  b: number
  /** 1: from his right. */
  side: number
  score: number
  eye(t: number, shape: number): Eye
}
interface Plan { kind: Kind; side: number; at(t: number): V3; aim(t: number): V3; wide(t: number): number; base: number }

const flat = (v: V3): V3 => unit([v[0], 0, v[2]])
/** Metres of air under him in the middle of a shot, 0 to 1 at 25: up there a camera looks a little down on him, and the island lies behind him. */
const aloft = (k: Track, w: World, t: number): number => {
  const p = at3(k.him, t)
  const y = Math.max(w.solid.under(p[0], p[1], p[2])?.y ?? 0, w.map.sea ?? -99)
  return clamp((p[1] - y - 9) / 16)
}
const wayAt = (k: Track, t: number): V3 => {
  const i = Math.max(0, Math.min(k.speed.length - 1, Math.round(t)))
  return flat([k.way[i * 2]!, 0, k.way[i * 2 + 1]!])
}
const rightOf = (f: V3): V3 => [-f[2], 0, f[0]]
const by = (o: V3, f: V3, ahead: number, right: number, up: number): V3 => {
  const r = rightOf(f)
  return [o[0] + f[0] * ahead + r[0] * right, o[1] + up, o[2] + f[2] * ahead + r[2] * right]
}
/** The tallest he is in between: a frame is made for that. */
const tallest = (k: Track, a: number, b: number): number => {
  let most = 1.6
  for (let i = Math.max(0, a); i < Math.min(b, k.high.length); i++) most = Math.max(most, k.high[i]!)
  return most
}
/** The angle in which something so tall at that distance fills so much of the picture's height. */
const angle = (tall: number, far: number, fills: number): number => 2 * Math.atan(tall / Math.max(0.5, far) / 2 / fills)

/** All the ways to take one kind of shot between two ticks. */
function* plans(k: Track, w: World, kind: Kind, a: number, b: number, mark: number): Generator<Plan> {
  const mid = (a + b) / 2, tall = tallest(k, a, b), big = clamp(tall / 3.4, 1, 2.2)
  const s = (t: number): V3 => at3(k.soft, t)
  const h = (t: number): V3 => at3(k.him, t)
  // Half of the way he jolts, one sees.
  const live = (t: number): V3 => mix3(s(t), h(t), 0.55)
  const sky = aloft(k, w, mid)
  for (const side of [1, -1]) switch (kind) {
    case 'face':
      for (const [far, off, up] of [[6.4, 0.42, -0.9], [5.4, 0.75, -0.5], [7.4, 0.2, -1.1], [6, 0.55, 0.8], [6.5, 1.1, 0.1]] as const) {
        const d = far * big
        yield {
          kind, side, base: up > 0 ? 0.92 : 1,
          // It comes a little nearer all the time.
          at: (t) => by(s(t), wayAt(k, t), Math.cos(off) * d * (1.06 - 0.14 * smooth((t - a) / (b - a))), side * Math.sin(off) * d, up + 2.6 * sky),
          aim: (t) => add(live(t), [0, 1, 0], 0.25 * big), wide: () => angle(tall, d, 0.6 - 0.18 * sky),
        }
      }
      break
    case 'beside':
      for (const [far, ahead, up] of [[8.5, 1.6, -0.6], [7, 3, -1], [11, 0.5, 0.4], [8.5, -1.5, 0.6]] as const) {
        const d = far * big
        yield {
          kind, side, base: 1,
          at: (t) => by(s(t), wayAt(k, t), ahead + 1.4 * ((t - mid) / (b - a)), side * d, up + 5 * sky),
          aim: (t) => add(live(t), wayAt(k, t), 1.1), wide: () => angle(tall, d, 0.5 - 0.16 * sky),
        }
      }
      break
    case 'chase':
      // The last two are close behind him, for where somebody drives after him: in a tunnel there is no other place.
      for (const [far, off, up] of [[7, 0.3, -0.7], [8.5, 0.55, 0.3], [9.5, 0.15, 2.2], [4.6, 0.25, 0.9], [3.6, 0.5, 1.5]] as const) {
        const d = far * big
        yield {
          kind, side, base: far < 5 ? 0.78 : 0.9,
          at: (t) => by(s(t), wayAt(k, t), -Math.cos(off) * d, side * Math.sin(off) * d, up),
          aim: (t) => add(add(live(t), wayAt(k, t), 3.2), [0, 1, 0], up > 1 ? -0.2 : 0.7), wide: () => angle(tall, d, 0.42),
        }
      }
      break
    case 'stand':
      for (const [off, along, up] of [[4.5, 0.75, -0.9], [6, 0.6, 0.6], [4, 0.95, -0.4], [8, 0.5, 2.4], [6, 1.15, -0.7]] as const) {
        const u = a + (b - a) * Math.min(1, along), o = s(u), f = wayAt(k, u)
        const at = by(o, f, (along > 1 ? 7 : 0) * big, side * off * big, up)
        yield {
          kind, side, base: 1, at: () => at, aim: live,
          // A lens that zooms out as he comes, but not all of it: he does grow.
          wide: (t) => clamp(angle(tall, len(sub(s(t), at)), 0.44) * 0.55 + 0.27, 0.26, 1),
        }
      }
      break
    case 'arc': {
      const [p, q] = [s(a), s(b)]
      const f = Math.hypot(q[0] - p[0], q[2] - p[2]) > 1.5 ? flat(sub(q, p)) : wayAt(k, a)
      let [top, low] = [-Infinity, Infinity]
      for (let t = a; t <= b; t += 3) (top = Math.max(top, h(t)[1])), (low = Math.min(low, h(t)[1]))
      const long = Math.max(Math.hypot(q[0] - p[0], q[2] - p[2]), (top - low) * 1.4)
      for (const [far, turn, up] of [[1, 0.1, 0.25], [1, -0.25, 0.1], [1.4, 0.3, 0.4], [0.8, 0.45, 0.05]] as const) {
        const d = clamp(5.5 * big + long * 0.42 * far, 7 * big, 26)
        const o = mix3(p, q, 0.5), g = flat([f[0] * Math.cos(turn) + f[2] * Math.sin(turn), 0, f[2] * Math.cos(turn) - f[0] * Math.sin(turn)])
        const y = low + (top - low) * (up + (1 - up) * sky) - 0.8 + 7 * sky
        yield {
          kind, side, base: 1.05,
          at: (t) => {
            const m = mix3(o, s(t), 0.45)
            return by([m[0], y, m[2]], g, 0, side * d, 0)
          },
          aim: live, wide: (t) => clamp(angle(tall, len(sub(s(t), by([mix3(o, s(t), 0.45)[0], y, mix3(o, s(t), 0.45)[2]], g, 0, side * d, 0))), 0.36), 0.3, 0.85),
        }
      }
      break
    }
    case 'below': {
      const o = h(b - 1), f = wayAt(k, a)
      for (const [ahead, off, up] of [[5.5, 2.5, 0.2], [4, 5, 0.35], [-4.5, 4, 0.4], [8, 1, 1]] as const) {
        const at = by(o, f, ahead, side * off, up)
        yield { kind, side, base: 1.05, at: () => at, aim: live, wide: (t) => clamp(angle(tall, len(sub(s(t), at)), 0.3), 0.2, 0.95) }
      }
      break
    }
    case 'wide': {
      // Whoever goes far in it is looked at from farther away, with a longer lens: it does not swing round after him.
      const goes = len(sub(s(b - 1), s(a))) * 0.75
      for (const near of [44, 64, 30]) for (const up of [9, 20, 4]) for (let i = 0; i < 7; i++) {
        const far = Math.max(near, goes)
        const o = s(mid), a0 = (i / 7) * Math.PI + (side > 0 ? 0 : Math.PI), g: V3 = [Math.cos(a0), 0, Math.sin(a0)]
        const at: V3 = [o[0] + g[0] * far, o[1] + up, o[2] + g[2] * far]
        // The mountain behind him, or the sea.
        const to = flat(sub(o, at)), heap = flat([-o[0], 0, -o[2]])
        const looks = Math.hypot(o[0], o[2]) > 70 ? dot(to, heap) : 0.2
        const fills = far === 30 ? 0.18 : 0.14
        yield {
          kind, side, base: 0.9 + 0.22 * looks - (far === 30 ? 0.1 : 0) - (up === 4 ? 0.06 : 0),
          at: (t) => add(at, rightOf(to), ((t - mid) / 60) * 0.35),
          // He is in the lower third, and wanders about in the picture before it goes after him.
          aim: (t) => add(mix3(o, s(t), 0.72), [0, 1, 0], far * 0.09), wide: (t) => angle(Math.max(3.4, tall * 0.8), len(sub(s(t), at)), fills),
        }
      }
      break
    }
    case 'cheese': {
      const it = (t: number): V3 => at3(k.thing, t)
      const [p, q] = [it(a), it(b - 1)]
      const f = Math.hypot(q[0] - p[0], q[2] - p[2]) > 1 ? flat(sub(q, p)) : wayAt(k, a)
      // Whoever has gone under is not to be seen from up here: then it is alone. And once he is on it again it is about him.
      const under = w.map.sea !== null && h(b - 1)[1] < w.map.sea
      let up = b
      while (up > a && !k.fell[Math.min(k.fell.length - 1, up - 1)]) up--
      const on = (t: number): number => smooth((t - up) / 45)
      for (const [ahead, off, high] of [[6, 1.8, -0.35], [4.5, 4, 0], [5.5, 2.4, 1.6], [4, 2.6, 0.75], [0, 6, 0.6], [-4.5, 4.5, 0.6], [1, 5.5, 2.6]] as const) {
        const at = by(q, f, ahead, side * off, high)
        // Whoever is left behind is seen behind it.
        yield {
          kind, side, base: 1, at: () => at, aim: (t) => mix3(add(mix3(it(t), h(t), under ? 0 : 0.28), [0, 1, 0], 0.4), s(t), on(t)),
          wide: (t) => { const far = len(sub(it(t), at)); return clamp(angle(2.6, far, 0.3) * (1 - on(t)) + angle(tall, far, 0.62) * on(t), 0.45, 1.1) },
        }
      }
      break
    }
    case 'look':
      // The last ones for whoever falls with his back to where he was going, or lies on it in the air.
      for (const [far, off, up] of [[3.6, 0.3, -0.55], [3.6, 0.8, -0.4], [3.8, 1.3, -0.5], [4.4, 0.5, 0.1], [4.4, 1.7, -0.3], [4.2, 2.3, 0.2], [4, 0.5, 1.9], [4, 1.5, 2.2], [4, 2.5, 1.9]] as const) yield {
        kind, side, base: 1,
        at: (t) => by(h(t), wayAt(k, mark), Math.cos(off) * far * (1.05 - 0.12 * ((t - a) / (b - a))), side * Math.sin(off) * far, up),
        aim: (t) => add(h(t), [0, 1, 0], 0.3), wide: () => angle(2.1, far, 0.62),
      }
      break
    case 'down':
      if (side > 0) for (const up of [0.3, 2.4]) for (let i = 0; i < 8; i++) {
        const f = wayAt(k, mark), a0 = (i / 8) * 2 * Math.PI, far = 6.2
        yield {
          kind, side: Math.sin(a0) < 0 ? -1 : 1, base: 1.05,
          // It falls a little slower than he does.
          at: (t) => by(h(t), f, Math.cos(a0) * far, Math.sin(a0) * far, up + 1.2 * ((t - a) / (b - a))), aim: (t) => add(h(t), [0, 1, 0], 0.2), wide: () => angle(2.1, far, 0.4),
        }
      }
      break
    case 'pair': {
      // Along the line from him to it, and a little beside that: he large before, and it where he wants to be.
      const it = (t: number): V3 => at3(k.thing, t)
      for (const [far, off, up] of [[3.4, 3.6, 2], [4, 3, 2.8], [2.6, 4.4, 1.2], [4.4, 2.2, 2.2]] as const) yield {
        kind, side, base: 1.05,
        at: (t) => by(add(s(t), unit(sub(it(t), h(t))), -far), wayAt(k, t), 0, side * off, up),
        aim: (t) => add(mix3(h(t), add(h(t), unit(sub(it(t), h(t))), 6), 0.36), [0, 1, 0], -0.2), wide: () => angle(1.9, Math.hypot(far, off, up), 0.36),
      }
      break
    }
    case 'still': {
      const o = mix3(h(a), h(b - 1), 0.5), goes = len(sub(h(b - 1), h(a)))
      for (const near of [26, 34, 44]) for (const up of [3, 8, 15]) for (let i = 0; i < 8; i++) {
        const far = Math.max(near, goes * 1.2), a0 = (i / 8) * Math.PI + (side > 0 ? 0 : Math.PI)
        const at: V3 = [o[0] + Math.cos(a0) * far, o[1] + up, o[2] + Math.sin(a0) * far], aim = add(o, [0, 1, 0], far * 0.05)
        yield { kind, side, base: 1 - (far - 26) * 0.006 - (up === 15 ? 0.08 : 0), at: () => at, aim: () => aim, wide: () => angle(Math.max(14, goes * 1.3), far, 0.62) }
      }
      break
    }
    case 'over': {
      // From where his feet are, and steep: so he lies in it as he stood, his head up and his cheese under him.
      const { ride } = k.stands[Math.min(k.stands.length - 1, Math.round(mid / STANDS))]!
      const n: V3 = ride.kind === 'wheel' ? ride.up : [0, 1, 0], head = headTo(n, ride.yaw), on = unit(cross(head, n))
      if (side > 0) for (const [off, high, along] of [[2.7, 6, 0], [3.6, 5.4, 0], [2.9, 5.8, 1.6], [2.9, 5.8, -1.6], [4.4, 4.6, 0.8], [1.6, 6.6, 0]] as const) {
        const o = s(mid), at = add(add(add(o, head, -off), n, high), on, along)
        yield { kind, side, base: 1, at: () => at, aim: s, wide: () => angle(4.1, Math.hypot(off, high, along), 0.62) }
      }
      break
    }
    case 'round':
      for (const [far, from, turn, up] of [[6.2, 0.15, 1.1, -0.7], [6.2, 0.9, -1.2, -0.4], [7, 0.3, 0.8, 0.9]] as const) {
        const d = far * big
        yield {
          kind, side, base: 1.08,
          at: (t) => {
            const g = side * (from + turn * smooth((t - a) / (b - a)))
            return by(s(t), wayAt(k, mark), Math.cos(g) * d, Math.sin(g) * d, up + 3 * sky)
          },
          aim: (t) => add(live(t), [0, 1, 0], 0.35 * big), wide: () => angle(tall, d, 0.58),
        }
      }
      break
    case 'own':
      if (side > 0) yield {
        kind, side: 1, base: 0.5,
        at: (t) => mix3(k.own[Math.floor(t)]!.at, k.own[Math.min(k.own.length - 1, Math.floor(t) + 1)]!.at, t % 1),
        aim: (t) => mix3(k.own[Math.floor(t)]!.aim, k.own[Math.min(k.own.length - 1, Math.floor(t) + 1)]!.aim, t % 1),
        wide: (t) => k.own[Math.floor(t)]!.wide,
      }
  }
}

const eyeIn = (k: Track, p: Plan, t: number, shape: number): Eye => {
  // Upright there is less to the sides: a wider angle, and what would stand beside the middle comes nearer to it.
  const wide = p.wide(t) * (shape < 1 ? 1.18 : 1)
  const [at, him] = [p.at(t), at3(k.him, t)]
  const aim = shape < 1 ? mix3(p.aim(t), [him[0], p.aim(t)[1], him[2]], 0.75) : p.aim(t)
  return { at, aim, up: [0, 1, 0], wide, on: him, talk: 40 }
}

/** How far the ground and the sea are below a point; below 0 it is in one of them. */
function room(w: World, p: V3): number {
  const land = heightAt(w.land, p[0], p[2])
  const roof = w.solid.under(p[0], p[1] + 0.05, p[2])
  // In a tunnel the land is over it.
  const ground = land === land && land > p[1] && roof && roof.y < p[1] ? roof.y : Math.max(land === land ? land : -Infinity, roof?.y ?? -Infinity)
  return p[1] - Math.max(ground, w.map.sea ?? -Infinity)
}

/** Metres above the ground at which one looks over the grass and not through it. */
const GRASS = 0.6
/** How good it is, 0 and less for not at all; and it is lifted where the ground is in the way. */
function judged(k: Track, w: World, p: Plan, a: number, b: number, sun: V3, crowns: readonly Crown[]): number {
  const { kind } = p
  // A post is gone past in a tenth of a second, and fills the picture while it lasts.
  const every = kind === 'wide' || kind === 'still' ? SIGHTS * 3 : /^(own|stand|below|over|cheese)$/.test(kind) ? SIGHTS * 2 : SIGHTS
  let [n, hid, run, worst, low, off, lit, swings] = [0, 0, 0, 0, Infinity, 0, 0, 0]
  let last: V3 | null = null, was: V3 | null = null
  for (let t = a; ; t = Math.min(b - 1, t + every)) {
    const e = eyeIn(k, p, t, 1.78), see = k.see[Math.min(k.see.length - 1, Math.round(t / SIGHTS))]!
    const head = at3(k.head, t), him = at3(k.him, t)
    n++
    // A wall behind it is as bad as one before it.
    if (kind !== 'own') {
      low = Math.min(low, room(w, e.at))
      if (low < GRASS || w.solid.touch(e.at, 0.55).length) return -1
      // Nor does it go through one.
      if (last && see(last, e.at) < 1) return -1
      last = e.at
    }
    const target = kind === 'cheese' ? at3(k.thing, t) : head
    const free = past(see, target, e.at) === 1 && (kind === 'wide' || kind === 'still' || kind === 'below' || past(see, him, e.at) === 1) && !(crowns.length && through(crowns, e.at, him))
    run = free ? 0 : run + every
    worst = Math.max(worst, run)
    if (!free) hid++
    // Where he is in the picture, from its middle (0) to its edge (1).
    const [u, v] = placed(e, kind === 'cheese' ? target : him)
    if (u > 0.82 || v > 0.86) return -1
    off += Math.max(0, u - 0.45) + Math.max(0, v - 0.45)
    const way = unit(sub(e.aim, e.at))
    // A picture of the island that swings round is one in which nobody finds him.
    if (kind === 'wide' && was) swings = Math.max(swings, Math.acos(Math.min(1, dot(was, way))) / every)
    was = way
    lit += dot(flat(sub(e.at, him)), sun)
    if (t >= b - 1) break
  }
  if (kind !== 'own' && kind !== 'cheese') {
    // All of him, and not only when one looks now and then: something throws him right round in a third of a second.
    let out = 0
    for (let t = a; t < b; t += 3) {
      const e = eyeIn(k, p, t, 1.78), [[u, v], [q, r], [, c]] = [placed(e, at3(k.top, t)), placed(e, at3(k.foot, t)), placed(e, at3(k.him, t))]
      if (c > 0.95) return -1
      if (Math.max(u, v, q, r) > 1) out++
    }
    off += (out / Math.ceil((b - a) / 3)) * n
  }
  if (kind !== 'own' && hid / n > 0.5) return -1
  // Something goes past, or he is behind it a while: rather that than no picture of him at all.
  const hides = kind === 'own' ? 0 : worst > 14 || hid / n > 0.14 ? 0.6 : hid && kind !== 'wide' ? 0.3 : 0
  // Nothing large right before a camera that stands far off.
  if (kind === 'wide') {
    const e = eyeIn(k, p, (a + b) / 2, 1.78), z = sub(e.aim, e.at)
    const side = mul(rightOf(flat(z)), len(z) * Math.tan(e.wide / 2) * 1.5)
    for (const [q, r] of [[-1, 0], [1, 0], [-0.5, -0.4], [0.5, -0.4], [0, 0.6]] as const) {
      const far = add(add(e.at, z, 0.75), side, q * 0.75)
      const hit = w.solid.ray(e.at, [far[0], far[1] + r * len(side) * 0.4, far[2]], false, true)
      if (hit && len(sub(hit.at, e.at)) < 13) return -1
    }
  }
  return p.base - hides - (hid / n) * 1.5 - (off / n) * 1.2 + (lit / n) * (kind === 'face' || kind === 'round' ? 0.16 : 0.08) - (low < GRASS + 0.3 ? 0.05 : 0) - Math.max(0, swings - 0.004) * 60
}
/** Where a point is in a picture, to its side and up or down: from its middle, 0, to its edge, 1. Behind one's back it is far out. */
function placed(e: Eye, p: V3): [number, number] {
  const z = unit(sub(e.aim, e.at)), x = unit(cross(z, e.up)), y = cross(x, z), d = sub(p, e.at), deep = dot(d, z), tan = Math.tan(e.wide / 2)
  return deep < 1.2 ? [9, 9] : [Math.abs(dot(d, x) / deep / tan / 1.78), Math.abs(dot(d, y) / deep / tan)]
}

/** In so many moments after its first one looks at the picture of a shot, and at most at so many pictures. */
const MOMENTS = 7, MOST = 70
/** So much of the picture he may be, and so far his face has to be turned to us in it (coarse.ts `faces`). */
const LARGE = 0.3, FACING = 0.4
const face = new Sink()
let rooms: Sink[] = [], still: Map<string, Chunk> | null = null
/** What was looked at is let go of: it is some megabytes. */
export const letGo = (): void => void ((rooms = []), (still = null))
/** What of him, or of his cheese alone, has to be seen. */
function slabOf(k: Track, t: number, cheese: boolean): Slab {
  if (cheese) {
    const o = at3(k.thing, t)
    return { foot: add(o, [0, 1, 0], -0.7), top: add(o, [0, 1, 0], 0.7), half: 0.9, under: 0 }
  }
  const i = Math.min(k.fell.length - 1, Math.round(t))
  return { foot: at3(k.foot, t), top: at3(k.top, t), half: k.tape.game && k.tape.game.ride !== 'wheel' && !k.fell[i] ? 1.6 : 0.7, under: k.fell[i] ? 0 : 1.9 }
}
/**
 * The best of these kinds between two ticks: how much each is wished for, and what came before it. Another `taste` is another choice. It yields as it goes.
 */
export function* choose(k: Track, w: World, wants: readonly (readonly [Kind, number])[], a: number, b: number, mark: number, before: readonly Shot[], taste: (n: string) => number): Generator<void, Shot, void> {
  const sun = flat(sunOf(w, k.tape.game, k.stands[Math.min(k.stands.length - 1, Math.round((a + b) / 2 / STANDS))]!, at3(k.soft, (a + b) / 2)))
  const last = before.at(-1)
  const crowns = crownsNear(w, at3(k.soft, (a + b) / 2), 70)
  const all: { score: number; p: Plan }[] = []
  for (const [kind, wish] of [...wants, ['own', 0.35] as const]) {
    let i = 0
    for (const p of plans(k, w, kind, a, b, mark)) {
      const s = kind === 'own' ? Math.max(-0.99, judged(k, w, p, a, b, sun, crowns)) : judged(k, w, p, a, b, sun, crowns)
      if (++i % 6 === 0) yield
      if (s <= -1) continue
      // On the same side of the line as before; not the same kind twice; and at another distance, or the cut is a jump.
      const line = last && last.kind !== 'wide' && kind !== 'wide' && last.side !== p.side ? 0.14 : 0
      const again = (before.some((x) => x.kind === kind) ? 0.22 : 0) + (last?.kind === kind && last.b === a ? (last.side === p.side ? 0.6 : 0.2) : 0)
      all.push({ p, score: wish * (0.5 + 0.5 * s) + 0.5 * s - line - again + 0.26 * taste(`${kind} ${p.side} ${i} ${a}`) })
    }
  }
  all.sort((x, y) => y.score - x.score)
  // The best are looked at once more, as pictures, with all that stands, drives and lies about there: until none that is left can be better than the best so far.
  still ??= new Map()
  const about = stands(w, at3(k.soft, (a + b) / 2), 40 + len(sub(at3(k.soft, b - 1), at3(k.soft, a))) / 2, still)
  yield
  // Its first and its last instant too: what goes past right after a cut is what one sees of it.
  const away = new Set<string>(), moments: { at: number; s: State; all: Chunk[]; wheel: Chunk | null }[] = [], parts = clamp(Math.round((b - a) / STANDS), 1, MOMENTS)
  for (let i = 0; i <= parts; i++) {
    const at = Math.round(a + ((b - 1 - a) * i) / parts), s = k.stands[Math.min(k.stands.length - 1, Math.round(at / STANDS))]!
    moments.push({ at, s, wheel: wheelOf(s), all: [...about, ...moves(w, k.tape.game, s, k.own[Math.min(k.own.length - 1, at)]!, (rooms[i] ??= new Sink()), away)] })
    yield
  }
  let best = { p: all[0]!.p, score: -Infinity }
  for (const [i, { p, score }] of all.slice(0, MOST).entries()) {
    if (score <= best.score) break
    // What stands right before the lens of a picture of the island is all one sees of it.
    const [free, much] = p.kind === 'wide' || p.kind === 'still' ? [0.02, 4] : [0.05, 2]
    let [bad, worst] = [0, 0]
    for (const { at, s, all, wheel } of moments) {
      const eye = eyeIn(k, p, at, 1.78), { hid, near, full, large } = seen(eye, wheel && p.kind !== 'cheese' ? [...all, wheel] : all, slabOf(k, at, p.kind === 'cheese'))
      bad += (hid * 1.6 + Math.max(0, near - free) * much + Math.max(0, full - 0.2) * 0.8 + Math.max(0, large - LARGE) * 3) / moments.length
      // Where his cheese lies he lies too, and not behind it: the two belong together until he goes after it.
      if (wheel && p.kind === 'cheese' && len(sub(at3(k.him, at), at3(k.thing, at))) < 7) bad += (seen(eye, [...all, wheel], slabOf(k, at, false)).hid * 0.9) / moments.length
      // Whoever rolls away from us may turn his back. Whoever falls is looked at for his face.
      if (!/^(wide|still|cheese)$/.test(p.kind) && (s.fall || p.kind === 'look')) bad += (Math.max(0, FACING - faces(w, s, eye, face)) * 1.1) / moments.length
      worst = Math.max(worst, hid)
      if (score - bad <= best.score) break
    }
    const now = score - bad - worst * 0.8
    if (now > best.score) best = { p, score: now }
    if (i % 2) yield
  }
  const { p, score } = best
  return { kind: p.kind, a, b, side: p.side, score, eye: (t, shape) => eyeIn(k, p, clamp(t, 0, k.speed.length - 1), shape) }
}

import { add, clamp, cross, dot, len, mix3, mul, Sink, smooth, sub, unit } from '../../deadwatch/ending/mesh'
import { weather } from '../draw/light'
import { past } from '../ride/sight'
import { heightAt } from '../solid'
import type { Eye, V3, World } from '../types'
import { between, cast, crownsNear, hangs, still, through, type Crown } from './crowns'
import { at3, SIGHTS, STANDS, type Track } from './track'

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
  const mid = (a + b) / 2, tall = tallest(k, a, b), big = Math.max(1, tall / 3.4)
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
      for (const [far, off, up] of [[7, 0.3, -0.7], [8.5, 0.55, 0.3], [9.5, 0.15, 2.2]] as const) {
        const d = far * big
        yield {
          kind, side, base: 0.9,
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
    case 'wide':
      for (const far of [44, 64, 30]) for (const up of [9, 20, 4]) for (let i = 0; i < 7; i++) {
        const o = s(mid), a0 = (i / 7) * Math.PI + (side > 0 ? 0 : Math.PI), g: V3 = [Math.cos(a0), 0, Math.sin(a0)]
        const at: V3 = [o[0] + g[0] * far, o[1] + up, o[2] + g[2] * far]
        // The mountain behind him, or the sea.
        const to = flat(sub(o, at)), heap = flat([-o[0], 0, -o[2]])
        const looks = Math.hypot(o[0], o[2]) > 70 ? dot(to, heap) : 0.2
        yield {
          kind, side, base: 0.9 + 0.22 * looks - (far === 30 ? 0.1 : 0) - (up === 4 ? 0.06 : 0),
          at: (t) => add(at, rightOf(to), ((t - mid) / 60) * 0.35),
          // He is in the lower third, and wanders about in the picture before it goes after him.
          aim: (t) => add(mix3(o, s(t), 0.72), [0, 1, 0], far * 0.09), wide: () => angle(3.4, far, far === 30 ? 0.17 : 0.125),
        }
      }
      break
    case 'cheese': {
      const it = (t: number): V3 => at3(k.thing, t)
      const [p, q] = [it(a), it(b - 1)]
      const f = Math.hypot(q[0] - p[0], q[2] - p[2]) > 1 ? flat(sub(q, p)) : wayAt(k, a)
      for (const [ahead, off, up] of [[6, 1.8, -0.35], [4.5, 4, 0], [5.5, 2.4, 1.6]] as const) {
        const at = by(q, f, ahead, side * off, up)
        // Whoever is left behind is seen behind it.
        yield { kind, side, base: 1, at: () => at, aim: (t) => add(mix3(it(t), h(t), 0.28), [0, 1, 0], 0.4), wide: (t) => clamp(angle(2.6, len(sub(it(t), at)), 0.3), 0.45, 0.95) }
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
  return { at, aim, up: [0, 1, 0], wide, on: him }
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
  const every = kind === 'wide' || b - a > 260 ? SIGHTS * 3 : SIGHTS * 2
  let [n, hid, run, worst, low, off, lit] = [0, 0, 0, 0, Infinity, 0, 0]
  let last: V3 | null = null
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
    const free = past(see, target, e.at) === 1 && (kind === 'wide' || kind === 'below' || past(see, him, e.at) === 1) && !(crowns.length && through(crowns, e.at, him))
    run = free ? 0 : run + every
    worst = Math.max(worst, run)
    if (!free) hid++
    // Where he is in the picture, from its middle (0) to its edge (1).
    const z = unit(sub(e.aim, e.at)), x = unit(cross(z, e.up)), y = cross(x, z), d = sub(kind === 'cheese' ? mix3(target, him, 0.3) : him, e.at)
    const deep = dot(d, z), tan = Math.tan(e.wide / 2)
    if (deep < 1.2) return -1
    const [u, v] = [Math.abs(dot(d, x) / deep / tan / 1.78), Math.abs(dot(d, y) / deep / tan)]
    if (u > 0.82 || v > 0.86) return -1
    off += Math.max(0, u - 0.45) + Math.max(0, v - 0.45)
    lit += dot(flat(sub(e.at, him)), sun)
    if (t >= b - 1) break
  }
  if (worst > (kind === 'own' ? 1e9 : 14) || hid / n > (kind === 'own' ? 1 : 0.14)) return -1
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
  return p.base - (hid / n) * 1.5 - (off / n) * 1.2 + (lit / n) * (kind === 'face' || kind === 'round' ? 0.16 : 0.08) - (low < GRASS + 0.3 ? 0.05 : 0)
}

let room4 = new Sink()
/** What was looked at is let go of: it is some megabytes. */
export const letGo = (): void => void (room4 = new Sink())
/**
 * The best of these kinds between two ticks: how much each is wished for, and what came before it. Another `taste` is another choice. It yields as it goes.
 */
export function* choose(k: Track, w: World, wants: readonly (readonly [Kind, number])[], a: number, b: number, mark: number, before: readonly Shot[], taste: (n: string) => number): Generator<void, Shot, void> {
  const sun = flat(weather(w, at3(k.soft, (a + b) / 2), {}).sun)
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
      const again = before.some((x) => x.kind === kind) ? 0.22 : 0
      all.push({ p, score: wish * (0.5 + 0.5 * s) + 0.5 * s - line - again + 0.26 * taste(`${kind} ${p.side} ${i} ${a}`) })
    }
  }
  all.sort((x, y) => y.score - x.score)
  // The best few are looked at once more, with everybody who stands about there.
  const eyes = all.slice(0, 14)
  const hid = eyes.map(() => 0)
  let looks = 0
  for (let t = Math.ceil(a / STANDS) * STANDS; t < b || !looks; t += b - a > 200 ? STANDS * 2 : STANDS) {
    const s = k.stands[Math.min(k.stands.length - 1, Math.round(t / STANDS))]!
    const sink = cast(w, s, k.own[Math.min(k.own.length - 1, t)]!, room4)
    yield
    looks++
    for (const [i, { p }] of eyes.entries()) {
      const at = p.at(t), him = at3(p.kind === 'cheese' ? k.thing : k.him, t), head = at3(p.kind === 'cheese' ? k.thing : k.head, t)
      if ((between(sink, at, him) || still(w, at, him)) && (between(sink, at, head) || still(w, at, head))) hid[i]!++
    }
    yield
  }
  // A cone one can walk through is no wall either, but a camera that stands in it sees nothing else.
  for (const [i, { p }] of eyes.entries()) {
    const at = p.at(a), him = at3(k.him, a), end = at3(k.him, b - 1)
    for (const s of hangs(w, at)) if (between(s, at, him) || between(s, at, end) || between(s, at, mix3(him, end, 0.5))) {
      hid[i]! += looks
      break
    }
  }
  yield
  const best = eyes.map((e, i) => ({ ...e, score: e.score - (hid[i]! / looks) * 1.6 })).sort((x, y) => y.score - x.score)[0]!
  const { p, score } = best
  return { kind: p.kind, a, b, side: p.side, score, eye: (t, shape) => eyeIn(k, p, clamp(t, 0, k.speed.length - 1), shape) }
}

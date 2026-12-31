import { add, cross, dot, hex, mul, Sink, sub, turned, unit, within } from '../../deadwatch/ending/mesh'
import { gold, pink, red, teal, white } from '../../roll/props/kit'
import { fleshed } from '../cast/craft/flesh'
import { flake } from './pocket/smoke'
import { hatAt, take } from '../ride/hats'
import { lastSaid } from '../ride/moments'
import type { Actor, Cone, Frame, HatSpot, RGB, Shot, Site, State, V3 } from '../types'
import { STUFF } from '../types'
import { hatOf, LANDS, landsIn } from '../hero/hats'
import { named } from './story/words'
import { topOf } from './tower'
import { whatFor } from './whatfor'

// A hat in the world. It hangs there larger than on his head, in a small warm cone of light and with a thin white edge, and turns slowly; whoever comes near sees its
// face, and it hops. He rolls through it: up it flies, spinning, and down onto the others, and for a second he is the king of the world.
//
//   find(site, 'pancakes', x, z)                           on the land
//   find(site, 'crown', x, z, { y: 21.4, abs: true })      on something
//   find(site, 'cone', x, z, { y: 9, given: (s) => (won(s) ? aboveHim(s) : null) })     a prize
//   find(site, 'bowler', 0, 0, { on: 'greg', at: [1.6, 1.9, 0] })   on an actor's first body, and it goes along

const LARGE = 1.75
/** From here it sees him, and cannot wait; before that it goes round once in six seconds. */
const HOPES = 13, ROUND = (Math.PI * 2) / 360
const GLORY = 42
/** What lies there is drawn from so far away. */
const SEEN = 200
/** The light in which whatever can be picked up hangs: nothing for some metres round it is as bright. `size`: how large the thing is, a hat in the world is 1. */
const WARM: RGB = [1.8, 1.32, 0.72]
export const shown = (at: V3, size = 1): Cone => ({ at, r: 0.98 * size, high: 4.6 * size ** 0.7, hue: WARM, air: 0.46 })

/** `at` is where it lies now; `took` the tick at which it became his, 0 before. */
interface FindMe { yaw: number; took: number; at: V3 | null; glad: number }

export interface FindHow {
  y?: number; abs?: boolean; yaw?: number; on?: string; at?: V3
  /** So many times its own size it lies there; it is right when it lands on his head. */
  large?: number
  /** Only whoever stands up there with it gets it (HatSpot.climb). */
  climb?: boolean
  /** One more of it: it has its own place somewhere else, and that is where the window called Trash shows it. */
  also?: boolean
  /** The paper edge round it, and the light behind him when he has it, if they are not white and golden: white on white nobody sees it. */
  edge?: RGB
  shines?: Shine
  /** So many times as bright until it sits on his head: the hand of the arrow is white in any light, as that is (HatMove). */
  blaze?: number
  /** It does not lie there: it is given to him, from that point, in the tick in which this says one, wherever he is then. `draws` shows it until then. */
  given?(s: State): V3 | null
  /** Somebody lives in it and moves as it lies there: drawn anew in every picture, in a space of its own that is `f` in the world. */
  lies?(part: Sink, s: State, f: Frame): void
  draws?(sink: Sink, s: State, shot: Shot): void
  /** That is not at its place, but wherever he is. */
  anywhere?: boolean
}

export function find(site: Site, hat: string, x: number, z: number, how: FindHow = {}): void {
  const at: V3 = how.at ?? [x, how.abs ? how.y ?? 0 : (site.land(x, z) || 0) + (how.y ?? 0), z]
  const spot: HatSpot = { hat, at, on: how.on, given: !!how.given, climb: how.climb, also: how.also }
  site.hat(spot)
  // Whoever carries it may be anywhere, and so may he who has won it: the glove came a minute late, for it only woke near the plate (2026-12-30).
  const roams = !!how.on || !!how.given
  const me: Actor<FindMe> = {
    id: how.also ? `hat-${hat}-2` : `hat-${hat}`, at: how.on ? [0, 0, 0] : at, wakes: roams ? 1e4 : 130, seen: roams ? 1e4 : SEEN,
    begin: () => ({ yaw: how.yaw ?? 0, took: 0, at: how.on ? null : at, glad: 0 }),
    lure: (m) => (m.took || how.given ? null : m.at),
    step(m, s, w) {
      if (m.took) return
      const gift = how.given?.(s)
      if (gift && !s.fall && !s.auto) take(s, hat, (m.at = gift))
      m.at = hatAt(w, s, spot) ?? m.at
      if (s.found.includes(hat)) {
        // It may have been his for days: then nobody saw him take it now.
        const now = lastSaid(s, 'hat', hat)
        const here = now && m.at && Math.hypot(now.at[0] - m.at[0], now.at[2] - m.at[2]) < 6
        m.took = now && (here || how.given) ? now.tick : -1e6
        return
      }
      const [r, o] = [s.ride.at, m.at]
      if (!o || how.given) return
      const far = Math.hypot(r[0] - o[0], r[2] - o[2])
      const to = Math.atan2(o[2] - r[2], r[0] - o[0]) - m.yaw
      m.yaw += far < HOPES ? Math.atan2(Math.sin(to), Math.cos(to)) * 0.14 : ROUND
      m.glad += ((far < HOPES ? 1 : 0) - m.glad) * 0.08
    },
    lights: (m) => (m.took || how.given || !m.at ? [] : [shown(m.at, (how.large ?? LARGE) / LARGE)]),
    draw(m, sink, s, shot) {
      if (m.took) return s.tick - m.took < landsIn(hat) + GLORY * 2.2 && m.took <= s.tick ? glory(sink, s, m, hat, shot, how) : undefined
      if (!how.given) return m.at ? lie(sink, s, m, hat, m.at, shot, how.large, how.lies) : undefined
      if (how.on || how.anywhere || Math.hypot(at[0] - shot.at[0], at[2] - shot.at[2]) < SEEN + 60) how.draws?.(sink, s, shot)
    },
  }
  site.actor(me)
}

const parts = new Map<string, Sink>()
function partOf(hat: string, blaze?: number): Sink {
  const key = blaze ? `${hat} ${blaze}` : hat
  let p = parts.get(key)
  // One that is not there yet is not kept.
  if (!p?.n) {
    parts.set(key, p = new Sink())
    hatOf(hat).draw(p, 0, { blaze })
  }
  return p
}

function lie(s: Sink, st: State, m: FindMe, hat: string, o: V3, shot: Shot, large = LARGE, lies?: FindHow['lies']): void {
  const far = Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2])
  if (far > 190 * Math.max(1, large / 2.5)) return
  const t = st.tick / 60 + o[0]
  // It hangs there and breathes; when he is near it cannot keep still at all.
  const calm = 0.42 + 0.07 * Math.sin(t * 1.9)
  const eager = Math.abs(Math.sin(t * 6.4)) * 0.62
  const up = calm * (1 - m.glad) + eager * m.glad
  const flat = 1 + 0.02 * Math.sin(t * 2.6) - 0.16 * m.glad * Math.max(0, 1 - Math.abs(Math.sin(t * 6.4)) * 3)
  // From far away it is drawn larger, so that one sees there is something.
  const k = large * Math.max(1, Math.min(large > 3 ? 1 : 1.7, far / 45))
  const f = turned(add(o, [0, 1, 0], 0.12 + up), m.yaw, 0, 0.08 + 0.05 * Math.sin(t * 1.7) + 0.16 * m.glad * Math.sin(t * 6.4))
  const g = { ...f, y: mul(f.y, flat) }
  if (lies) {
    live.clear()
    cuts.delete(live)
    lies(live, st, g)
  }
  sticker(s, lies ? live : partOf(hat), g, k, shot, far)
}
/** What the white edge is cut along: the coarse net of whatever is a figure, made once. */
const cuts = new WeakMap<Sink, Sink>(), live = new Sink()
function cutOf(part: Sink): Sink {
  let cut = cuts.get(part)
  if (!cut) cuts.set(part, (cut = fleshed(part, 0)))
  return cut
}
/** Warm, and a third thinner than it was at first: an edge of light and not of paper. */
const EDGE: RGB = [1, 0.96, 0.85], THIN = 0.0042
/** The thing, and behind it the same in white, a little to all sides: an edge of one width at any distance. `part` stays the same from picture to picture. For a day it had only its light, and in the golden
 * town a brown hat could not be found: "white outline = hat, they pile up" is how two strangers out of two had understood the whole game (2026-12-31). */
export function sticker(s: Sink, part: Sink, f: Frame, k: number, shot: Shot, far: number, edge = EDGE): void {
  put(s, part, f, k)
  if (far > 120) return
  const back = unit(sub(f.o, shot.at))
  const x = unit(cross(back, shot.up))
  const y = cross(x, back)
  const wide = THIN * far * Math.max(0.6, Math.min(1, 40 / far))
  const deep = k * 1.1
  const n = far < 45 ? 8 : 5, cut = cutOf(part)
  // Pushed away from the eye along its own rays it stays the same size in the picture, and is behind everything of the hat.
  const grow = (far + deep) / far, from = s.n
  const by = (i: number): V3 => add(mul(x, Math.cos((i / n) * 6.2832) * wide * grow), y, Math.sin((i / n) * 6.2832) * wide * grow)
  const first = by(0)
  put(s, cut, { ...f, o: add(add(shot.at, sub(f.o, shot.at), grow), first) }, k * grow, edge, shot.at)
  // The others are the same one, a little aside.
  const many = s.n - from
  s.room(((n - 1) * many) / TEN)
  for (let i = 1; i < n; i++) {
    const to = s.n, [dx, dy, dz] = sub(by(i), first)
    s.data.copyWithin(to, from, from + many)
    for (let j = to; j < to + many; j += TEN) {
      s.data[j]! += dx
      s.data[j + 1]! += dy
      s.data[j + 2]! += dz
    }
    s.n += many
  }
}
const TEN = 10
/** `all`: in one colour, and then only what faces `eye`: of an edge nobody sees the back. */
function put(s: Sink, p: Sink, f: Frame, k: number, all?: RGB, eye?: V3): void {
  const from = s.n
  s.room(p.n / TEN)
  const { o, x, y, z } = f
  const [d, q] = [p.data, s.data]
  let j = from
  // The eye, as the thing sees it.
  const to = eye && sub(eye, o), at = to && [x, y, z].map((a) => dot(to, a) / (dot(a, a) * k))
  for (let i = 0; i < p.n; i += TEN) {
    if (at && i % (3 * TEN) === 0 && (at[0]! - d[i]!) * d[i + 3]! + (at[1]! - d[i + 1]!) * d[i + 4]! + (at[2]! - d[i + 2]!) * d[i + 5]! < 0
      && (at[0]! - d[i + TEN]!) * d[i + TEN + 3]! + (at[1]! - d[i + TEN + 1]!) * d[i + TEN + 4]! + (at[2]! - d[i + TEN + 2]!) * d[i + TEN + 5]! < 0) {
      i += 2 * TEN
      continue
    }
    const [a, b, c, u, v, w] = [d[i] * k, d[i + 1] * k, d[i + 2] * k, d[i + 3], d[i + 4], d[i + 5]]
    q[j++] = o[0] + x[0] * a + y[0] * b + z[0] * c
    q[j++] = o[1] + x[1] * a + y[1] * b + z[1] * c
    q[j++] = o[2] + x[2] * a + y[2] * b + z[2] * c
    q[j++] = x[0] * u + y[0] * v + z[0] * w
    q[j++] = x[1] * u + y[1] * v + z[1] * w
    q[j++] = x[2] * u + y[2] * v + z[2] * w
    q[j++] = all ? all[0] : d[i + 6]
    q[j++] = all ? all[1] : d[i + 7]
    q[j++] = all ? all[2] : d[i + 8]
    q[j++] = all ? STUFF.flat : d[i + 9]
  }
  s.n = j
}

/** The second that belongs to him: it flies up and comes down on top, rays stand behind him, paper rains. */
function glory(s: Sink, st: State, m: FindMe, hat: string, shot: Shot, { large = LARGE, edge, shines, blaze }: FindHow): void {
  const t = st.tick - m.took, lands = landsIn(hat)
  const from = m.at!
  const top = topOf(st)
  if (t < lands) {
    const u = t / lands
    const to = add(top.o, top.y, -hatOf(hat).tall)
    const o: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + (lands > LANDS ? 0.9 : 2.4) * 4 * u * (1 - u), from[2] + (to[2] - from[2]) * u]
    const f = within({ ...top, o }, turned([0, 0, 0], u * u * 14, 0, Math.sin(u * 9) * 0.4 * (1 - u)))
    const k = large + (1 - large) * u
    sticker(s, partOf(hat, blaze), f, k, shot, Math.hypot(o[0] - shot.at[0], o[1] - shot.at[1], o[2] - shot.at[2]), edge)
  }
  cheer(s, st, shot, Math.max(0, (t - lands + 4) / GLORY), m.took, undefined, undefined, shines)
  // "The carton has jumped on my head. It looks at me out of two holes. What does IT want? It has not said." It is a hat, and has the name of its file (a stranger, 2026-12-31).
  whatFor(s, st, shot, named(hat) ?? hat, (t - lands + 4) / (GLORY * 1.7))
}
/** One hat of its kind as a sticker, for whoever shows one before it is his (`draws`). */
export const shows = (s: Sink, hat: string, f: Frame, k: number, shot: Shot, { edge, blaze }: FindHow): void => sticker(s, partOf(hat, blaze), f, k, shot, Math.hypot(...sub(f.o, shot.at)), edge)

/** He is the king of the world: rays behind him, paper over him. `u` goes from 0 to 1. */
export function cheer(s: Sink, st: State, shot: Shot, u: number, seed: number, large = 4.6, n = 26, shines?: Shine): void {
  if (u <= 0 || u >= 1) return
  const top = topOf(st)
  rays(s, add(top.o, [0, 1, 0], -0.9), shot, u, st.tick / 60, large, shines)
  confetti(s, add(top.o, [0, 1, 0], 0.1), u, seed, n)
}

/** One ray and the next. */
export type Shine = readonly [RGB, RGB]
const GOLD: Shine = [hex(0xffe27a), hex(0xfff6cf)]
/** A wheel of light behind somebody, which opens, turns and folds up again. */
export function rays(s: Sink, o: V3, shot: Shot, u: number, now: number, large = 4.6, [sunny, pale]: Shine = GOLD): void {
  const back = unit(sub(o, shot.at))
  const x = unit(cross(back, shot.up))
  const y = cross(x, back)
  const mid = add(o, back, 2.6)
  const open = Math.min(1, u * 5) * Math.min(1, (1 - u) * 2.6)
  const n = 14
  s.room(n * 3)
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.2832 + now * 0.9
    const half = (Math.PI / n) * 0.52 * open
    const r = large * (0.7 + 0.3 * open) * (i % 2 ? 0.8 : 1)
    const p = (b: number, l: number): V3 => add(add(mid, x, Math.cos(b) * l), y, Math.sin(b) * l)
    for (const q of [p(a, 0.2), p(a + half, r), p(a - half, r)]) s.corner(q[0], q[1], q[2], -back[0], -back[1], -back[2], i % 2 ? pale : sunny, STUFF.glow)
  }
}
const paints = [red, gold, teal, pink, white]
/** Paper in the air: soft bits of it, each with a light and a dark side (pocket/smoke.ts). */
export function confetti(_s: Sink, o: V3, u: number, seed: number, n = 26): void {
  const t = u * 1.1
  for (let i = 0; i < n; i++) {
    const r = (k: number): number => { const v = Math.sin(i * 91.7 + k * 47.3 + seed * 1.37) * 43758.5; return v - Math.floor(v) }
    const a = r(1) * 6.2832
    const v = 2.2 + r(2) * 3.4
    const p: V3 = [o[0] + Math.cos(a) * v * t, o[1] + (3.4 + r(3) * 3.6) * t - 6.4 * t * t, o[2] + Math.sin(a) * v * t]
    const f = turned([0, 0, 0], a + t * 9 * r(4), t * 13 * r(5), t * 8)
    const k = 0.15 * Math.min(1, (1 - u) * 4)
    flake(p, mul(f.x, k), k * (0.5 + 0.25 * r(6)), t * (1.1 + 1.4 * r(7)) + r(8), paints[i % paints.length]!)
  }
}

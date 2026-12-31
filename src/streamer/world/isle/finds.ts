import { add, cross, hex, mul, Sink, stamp, sub, turned, unit, within } from '../../deadwatch/ending/mesh'
import { gold, pink, red, teal, white } from '../../roll/props/kit'
import { flake } from './pocket/smoke'
import { hatAt, take } from '../ride/hats'
import { lastSaid } from '../ride/moments'
import type { Actor, Cone, Frame, HatSpot, RGB, Shot, Site, State, V3 } from '../types'
import { STUFF } from '../types'
import { hatOf, LANDS, landsIn } from '../hero/hats'
import { HALT, ONWARD } from './halt'
import { justThere } from './lift'
import { named } from './story/words'
import { topOf } from './tower'
import { whatFor } from './whatfor'

// A hat in the world. It hangs there larger than on his head, in a small warm cone of light, turns once in four seconds and goes up and down a little; and as he comes near a ray of sun runs over it, once. By that one
// knows what can be had, a hat as well as a gift (pocket/home.ts): nothing else out there does it. He rolls through it: up it flies, spinning, and down onto the others, and for a second he is the king of the world.
// It had had a white line round it, by which strangers had understood that; but a line is drawn by another hand than the hat (an art director, 2026-12-31).
//
//   find(site, 'pancakes', x, z)                           on the land
//   find(site, 'crown', x, z, { y: 21.4, abs: true })      on something
//   find(site, 'cone', x, z, { y: 9, given: (s) => (won(s) ? aboveHim(s) : null) })     a prize
//   find(site, 'bowler', 0, 0, { on: 'greg', at: [1.6, 1.9, 0] })   on an actor's first body, and it goes along

const LARGE = 1.75
/** Once round in four seconds, up and down by so much; from so near the sun runs over it, for so many ticks. */
const ROUND = (Math.PI * 2) / 240, BOBS = 0.1, NEAR = 12, RAY = 44
/** Farther off than that nobody sees a star. */
export const STARRY = 90
const GLORY = 42
/** What lies there is drawn from so far away. */
const SEEN = 200
/** The light in which whatever can be picked up hangs: nothing for some metres round it is as bright. `size`: how large the thing is, a hat in the world is 1. */
const WARM: RGB = [2.6, 1.75, 0.76]
export const shown = (at: V3, size = 1, flash = 0): Cone => ({ at, r: 1.3 * size, high: 5 * size ** 0.7, hue: WARM, air: 0.92, flash, rises: true })
/** Whatever can be had moves like this: how far it has turned, how high it is over where it lies; and `caught`, the tick at which the sun has caught it, 0 while he is far away. */
export interface Hangs { yaw: number; caught: number }
export function hangs(m: Hangs, s: State, at: V3): void {
  m.yaw += ROUND
  const him = s.fall?.him.at ?? s.ride.at, far = Math.hypot(him[0] - at[0], him[1] - at[1], him[2] - at[2])
  if (far < NEAR) m.caught ||= s.tick
  else if (far > NEAR + 3) m.caught = 0
}
/** Stars of gold foil, cut out by hand, that go slowly round it as a mobile does over a bed: each turns, and flashes as it looks into the sun. From far off, by day, they are what one sees of it. `k`: how large the thing is; `far`: how far off, for from there they are larger, or nobody could tell
 * them for stars. */
const STARS = 5, FOIL = hex(0xffc62e), POINTS = Array.from({ length: 10 }, (_, i): readonly [number, number] => { const a = (i / 10) * Math.PI * 2 + Math.PI / 2, r = i % 2 ? 0.46 : 1; return [Math.cos(a) * r, Math.sin(a) * r] })
export function stars(s: Sink, o: V3, k: number, t: number, off: number): void {
  s.room(STARS * 60)
  const more = Math.max(1, Math.min(2.4, off / 13))
  for (let i = 0; i < STARS; i++) {
    const a = (i / STARS) * Math.PI * 2 - t * 0.7, far = (1.12 + 0.16 * Math.sin(i * 2.4)) * k, high = (0.95 + 0.42 * Math.sin(i * 2.1 + t * 0.9)) * k, r = (0.15 + 0.035 * ((i * 7) % 3)) * k * more
    const f = turned([o[0] + Math.cos(a) * far, o[1] + high, o[2] + Math.sin(a) * far], t * (0.9 + 0.2 * i) + i, 0, 0.3 * Math.sin(t * 1.3 + i * 2))
    for (const side of [1, -1]) for (let j = 0; j < 10; j++) {
      // A little higher in its middle, as if pressed over a pencil.
      const [[au, av], [bu, bv]] = [POINTS[j]!, POINTS[(j + 1) % 10]!], [u, v] = [(au + bu) * 0.5, (av + bv) * 0.5], n = unit(add(add(mul(f.x, side), f.z, u * 0.55), f.y, v * 0.55))
      const p = (x: number, y: number, out: number): V3 => add(add(add(f.o, f.z, x * r), f.y, y * r), f.x, side * out * r)
      for (const [x, y, out] of [[0, 0, 0.22], [au, av, 0], [bu, bv, 0]] as const) s.corner(...p(x, y, out), ...n, FOIL, STUFF.metal)
    }
  }
}
export const bobs = (t: number): number => BOBS * Math.sin(t * 2.6)
export const rayOf = (m: Hangs, s: State): number => { const u = m.caught ? (s.tick - m.caught) / RAY : 0; return u < 1 ? u : 0 }

/** `at` is where it lies now; `took` the tick at which it became his, 0 before. */
interface FindMe extends Hangs { took: number; at: V3 | null }

export interface FindHow {
  y?: number; abs?: boolean; yaw?: number; on?: string; at?: V3
  /** So many times its own size it lies there; it is right when it lands on his head. */
  large?: number
  /** Only whoever stands up there with it gets it (HatSpot.climb). */
  climb?: boolean
  /** One more of it: it has its own place somewhere else, and that is where the window called Trash shows it. */
  also?: boolean
  /** The light behind him when he has it, if that is not golden. */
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
    begin: () => ({ yaw: how.yaw ?? 0, took: 0, at: how.on ? null : at, caught: 0 }),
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
      if (m.at && !how.given) hangs(m, s, m.at)
    },
    lights: (m, s) => (m.took || how.given || !m.at ? [] : [shown(m.at, (how.large ?? LARGE) / LARGE, rayOf(m, s))]),
    draw(m, sink, s, shot, w) {
      if (m.took) {
        // It thanks him while one still looks at him and whoever he has brought home: how it is called is said after what that one says (welcome.ts), and not over it.
        const there = s.tick - m.took < HALT * 2 ? justThere(w, s, HALT * 2) : null, till = there && m.took < there.since + ONWARD ? there.since + ONWARD : 0
        return s.tick - Math.max(m.took, till - landsIn(hat)) < landsIn(hat) + GLORY * 2.2 && m.took <= s.tick ? glory(sink, s, m, hat, shot, how, till) : undefined
      }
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
  // From far away it is drawn larger, so that one sees there is something.
  const k = large * Math.max(1, Math.min(large > 3 ? 1 : 1.7, far / 45))
  const g = turned(add(o, [0, 1, 0], 0.5 + bobs(t)), m.yaw, 0, 0.07 + 0.04 * Math.sin(t * 1.7))
  if (lies) {
    live.clear()
    lies(live, st, g)
  }
  stamp(s, lies ? live : partOf(hat), g, k)
  if (far < STARRY) stars(s, o, k * 0.62, t, far)
}
const live = new Sink()
/** The second that belongs to him: it flies up and comes down on top, rays stand behind him, paper rains. */
function glory(s: Sink, st: State, m: FindMe, hat: string, shot: Shot, { large = LARGE, shines, blaze }: FindHow, till: number): void {
  const t = st.tick - m.took, lands = landsIn(hat)
  const from = m.at!
  const top = topOf(st)
  if (t < lands) {
    const u = t / lands
    const to = add(top.o, top.y, -hatOf(hat).tall)
    const o: V3 = [from[0] + (to[0] - from[0]) * u, from[1] + (to[1] - from[1]) * u + (lands > LANDS ? 0.9 : 2.4) * 4 * u * (1 - u), from[2] + (to[2] - from[2]) * u]
    const f = within({ ...top, o }, turned([0, 0, 0], u * u * 14, 0, Math.sin(u * 9) * 0.4 * (1 - u)))
    const k = large + (1 - large) * u
    stamp(s, partOf(hat, blaze), f, k)
  }
  cheer(s, st, shot, Math.max(0, (t - lands + 4) / GLORY), m.took, undefined, undefined, shines)
  // "The carton has jumped on my head. It looks at me out of two holes. What does IT want? It has not said." It is a hat, and has the name of its file (a stranger, 2026-12-31).
  whatFor(s, st, shot, named(hat) ?? hat, (Math.min(t - lands, st.tick - till) + 4) / (GLORY * 1.7))
}
/** One hat of its kind, for whoever shows one before it is his (`draws`). */
export const shows = (s: Sink, hat: string, f: Frame, k: number, { blaze }: FindHow): void => stamp(s, partOf(hat, blaze), f, k)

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
  if (u <= 0 || u >= 1) return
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

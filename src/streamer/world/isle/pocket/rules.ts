import { add, sub } from '../../../deadwatch/ending/mesh'
import { roll } from '../../ride/dice'
import { lastSaid, say } from '../../ride/moments'
import { leaning, spun, toQuat } from '../../ride/turns'
import { DT, G, clamp } from '../../ride/tuning'
import { waterAt } from '../../ride/water'
import type { Carry, Gift, Gifts, State, Strewn, V3, Wheel, World } from '../../types'
import { finaleOf } from '../finale/state'
import { KINDS } from './all'
import { stepBangs } from './bangs'
import { bottom, ways } from './kind'
import { stepFlock } from './flock'
import { fades } from './pen'

// The gap in the cheese is a pocket. What he comes near he shoves along before him, one turn at most; then the gap comes round, and bites. It sticks there,
// comes round once a turn, and does what it can do, until a hard fall or a long squeak has it out.

/** He need not hit it: this near, in metres, it is before his wheel. And that high over him or below him. */
const NEAR = 2.1, HIGH = 1.7
/** It is bitten while the gap has still so far to go to the bottom, in radians; and after so many ticks, wherever the gap is. */
const BITES = [0.25, 1.25] as const, WAITS = 75
/** Ticks of squeaking, or a fall that hard, and it is out. */
const SQUEAKS = 48, HARD = 0.95
/** Ticks one lies about that has come out, and after which it is back where it belongs. Ticks in which nothing that has just come out can be bitten. */
const LIES = 40 * 60, BACK = 25 * 60, SHY = 75

/** How dark it is while the mirror ball is uppermost: 1 is the night. */
const DUSK = 0.5

export const GONE = 1e9
/** The roll of tape before the climb (places/heap/gate.ts): his hats stay on it, and what sticks in his cheese falls out before it. */
export const GATE = 'heap.gate'
export const giftsOf = (s: State): Gifts => (s.gifts ??= { in: null, shoved: null, out: [], away: {} })
export const plain = (): Carry => ({ tug: 0, heavy: 0, light: 1, falls: 60, wind: 1, thunk: 1, fast: 1, through: false, deep: false, says: null, firm: false, swims: 0, tail: false, saves: false })

/** It is his now, or nearly. */
export function shove(s: State, gift: Gift, at: V3): void {
  const g = giftsOf(s)
  if (g.shoved) return
  g.shoved = { ...gift, tick: s.tick, at, q: toQuat(leaning(s.ride.yaw, 0)), v: [0, 0, 0], w: [0, 0, 0] }
  g.away[gift.home] = GONE
}

/** It sticks. What was in there before is out. */
export function stick(s: State, w: World, r: Wheel, gift: Gift): void {
  const g = giftsOf(s)
  if (g.in) out(s, w, r)
  g.in = { kind: gift.kind, home: gift.home, n: gift.n, tick: s.tick }
  g.away[gift.home] = GONE
  if (!g.known?.includes(gift.home)) (g.known ??= []).push(gift.home)
  say(s, 'chomp', 3, r.at, 1, gift.kind)
  KINDS[gift.kind].comes?.(g.in, s, w, r)
}

/** Out of there it flies, up and aside. */
export function out(s: State, w: World, r: Wheel): void {
  const g = giftsOf(s), was = g.in
  if (!was) return
  g.in = null
  const from: V3 = s.fall ? s.fall.thing.at : add(r.at, [0, 1.6, 0])
  const { ahead, right } = ways(r)
  const side = roll(s) < 0.5 ? -1 : 1
  const v = add(add([0, 7.5, 0], right, side * (2.4 + roll(s) * 1.6)), ahead, r.v * 0.55 + 1.5)
  g.out.push({ ...was, tick: s.tick, at: from, q: toQuat(leaning(r.yaw, 0)), v, w: [roll(s) * 14 - 7, roll(s) * 8 - 4, roll(s) * 14 - 7] })
  say(s, 'popOut', 3, from, 1, was.kind)
  KINDS[was.kind].goes?.(was, s, w, r)
}

export function stepPocket(w: World, s: State, c: Carry): void {
  const g = s.gifts
  if (!g) return
  const r = s.ride
  // The cord of the lamp: dark at once, and day again a little slower. Under the mirror ball it is evening, or nobody would see what it throws.
  const want = s.top?.id === 'lamp' && s.top.n > 0 ? 1 : s.top?.id === 'disco' && !s.auto ? DUSK : 0
  if (want || g.dark !== undefined) {
    const now = g.dark ?? 0
    g.dark = now < want ? Math.min(want, now + 0.05) : now - 0.025 > want ? now - 0.025 : want || undefined
  }
  stepBangs(s)
  fades(s)
  stepFlock(s, w)
  stepFlock(s, w, 'herd')
  strewn(w, s, g)
  if (r.kind !== 'wheel') return
  if (g.shoved) dribbled(w, s, r, g, g.shoved)
  if (!g.in) return
  // A hard fall, and a squeak that goes on and on.
  const fell = s.fall && s.fall.tick === s.tick && (s.fall.kind !== 'tip' || (lastSaid(s, 'fall')?.power ?? 0) > HARD)
  // Whoever has the pointer calls that with a long squeak (isle/finale), and what sticks in there stays.
  const cries = !finaleOf(s)?.own && (g.squeaks = s.input.squeak && !s.fall && s.top?.id !== 'storm' ? (g.squeaks ?? 0) + 1 : 0) > SQUEAKS
  if (fell || cries || r.whole || s.held === GATE) {
    g.squeaks = 0
    return out(s, w, r)
  }
  const kind = KINDS[g.in.kind]
  const turns = Math.floor(r.turn / (2 * Math.PI))
  const round = g.turns !== undefined && turns > g.turns && r.v > 0.3
  g.turns = turns
  if (s.fall) return
  c.says = kind.says
  kind.rides(g.in, s, w, r, c)
  if (round && g.in) kind.round?.(g.in, s, w, r)
}

/** Before the wheel, over the ground, until the gap comes down on it. */
function dribbled(w: World, s: State, r: Wheel, g: Gifts, o: Strewn): void {
  const { ahead } = ways(r)
  const fore = Math.sign(r.v || 1)
  const age = s.tick - o.tick
  const to = add(add(r.at, ahead, fore * (1.05 * r.radius + 0.3)), [0, r.air ? 0.3 : 0, 0])
  const y = w.solid.under(to[0], to[1] + 1.2, to[2])?.y ?? to[1]
  const want: V3 = [to[0], Math.max(y, to[1] - 0.4), to[2]]
  // It hops along, end over end.
  const hop = Math.abs(Math.sin(age / 5)) * 0.35
  o.at = add(o.at, sub(add(want, [0, hop, 0]), o.at), 0.45)
  o.q = spun(o.q, [-Math.sin(r.yaw) * r.v * -1.1, 0, -Math.cos(r.yaw) * r.v * 1.1], DT)
  if (s.fall || s.rail || Math.abs(r.v) < 0.4 && age > 40) {
    g.shoved = null
    g.out.push({ ...o, tick: s.tick, v: [0, 2, 0] })
    return
  }
  const down = bottom(r) * fore
  if ((down > BITES[0] && down < BITES[1] && age > 5) || age > WAITS) {
    g.shoved = null
    stick(s, w, r, o)
  }
}

/** Those that have come out: they fly, bounce, lie, and one can have them again. */
function strewn(w: World, s: State, g: Gifts): void {
  if (!g.out.length) return
  const r = s.ride
  for (const o of g.out) {
    const kind = KINDS[o.kind], age = s.tick - o.tick
    if (kind.away?.(o, s, w)) continue
    const water = waterAt(w, o.at[0], o.at[2])
    const ground = w.solid.under(o.at[0], o.at[1] + 0.8, o.at[2])?.y ?? -Infinity
    const floor = Math.max(ground, water === null ? -Infinity : water - 0.3)
    if (o.at[1] > floor + 0.02 || o.v[1] > 0.5) {
      o.v = [o.v[0] * 0.995, o.v[1] - G * DT, o.v[2] * 0.995]
      o.at = add(o.at, o.v, DT)
      o.q = spun(o.q, o.w, DT)
      if (o.at[1] < floor) {
        o.at = [o.at[0], floor, o.at[2]]
        const hard = -o.v[1]
        if (hard > 2) say(s, 'knock', 1, o.at, clamp(hard / 14), kind.id === 'brick' ? 'brick' : kind.id === 'spring' ? 'spring' : 'ball')
        o.v = hard > 2 ? [o.v[0] * 0.6, hard * 0.42, o.v[2] * 0.6] : [0, 0, 0]
        o.w = [o.w[0] * 0.5, o.w[1] * 0.5, o.w[2] * 0.5]
        // It lies the way one can see what it is.
        if (hard <= 2) [o.q, o.w] = [toQuat(leaning(Math.atan2(o.at[2] - r.at[2], r.at[0] - o.at[0]), 0)), [0, 0, 0]]
      }
    } else if (age > SHY && r.kind === 'wheel' && near(s, r, o.at)) {
      shove(s, o, o.at)
      if (g.shoved?.home === o.home) o.tick = -GONE
    }
  }
  g.out = g.out.filter((o) => {
    if (o.tick === -GONE) return false
    const there = s.tick - o.tick < (KINDS[o.kind].lasts ?? LIES) && o.at[1] > -60
    if (!there) g.away[o.home] = s.tick + BACK
    return there
  })
}

export const near = (s: State, r: Wheel, at: V3): boolean => !s.fall && !s.auto && !s.held && !r.whole && !s.gifts?.shoved && Math.abs(at[1] - r.at[1] - 0.3) < HIGH &&
  Math.hypot(at[0] - r.at[0] - Math.cos(r.yaw) * 0.6, at[2] - r.at[2] + Math.sin(r.yaw) * 0.6) < NEAR

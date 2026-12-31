import { add, dirIn, turned, unit, type Sink } from '../../deadwatch/ending/mesh'
import { at, blue, gold, lathe, pink, puff, red, teal, violet, white } from '../../roll/props/kit'
import { follows, shoveOf } from '../ride/hats'
import { say } from '../ride/moments'
import { DT } from '../ride/tuning'
import { INK, write } from '../signs'
import { waterAt } from '../ride/water'
import type { Aim, Frame, State, V3, World } from '../types'
import { goalOf, liftsOf, meOf, partyOf, type LiftActor, type LiftMe } from './lift'
import { metresTo, onTheWay } from './route'
import { topOf } from './tower'

// Whoever gets on sits on whoever is there already, on top of all the hats: Grandma on a cake on an ox on a cardboard box. Each hangs over a little later than the one below him. When somebody gets
// off, those above him come down one with a plop. All of them want to be somewhere; the word has one of
// them, until he is there: the nearest of those who were there when it was free. Where that is from here (State.aim) is worked out here and nowhere else.

/** So many are enough, and the next one says so. */
export const MOST = 6
/** How far each leans with his own sway, and how fast one comes down into the gap below him, in metres a second and second. */
const HANGS = 0.23, DROPS = 30

export interface On { a: LiftActor; me: LiftMe }
/** All who belong up there, from the bottom up: also those who are in the air, or on their feet behind him. */
export const pileOf = (w: World, s: State): On[] => liftsOf(w).flatMap((a) => { const me = meOf(s, a.id); return me && onTop(me) ? [{ a, me }] : [] }).sort((a, b) => a.me.nth - b.me.nth)
const TOP: readonly string[] = ['hops', 'rides', 'flies', 'sits', 'runs']
export const onTop = (me?: LiftMe): boolean => !!me && TOP.includes(me.does)
/** Does he sit up there now? */
export const rides = (s: State, id: string): boolean => meOf(s, id)?.does === 'rides'
const sit = ({ me }: On): boolean => me.does === 'rides' || me.does === 'hops'

/** Where each of them sits: x the way the mouse looks, y up through him. */
export function seatsOf(w: World, s: State): Map<string, Frame> {
  const out = new Map<string, Frame>()
  let f = topOf(s), high = 0
  for (const { a, me } of pileOf(w, s).filter(sit)) {
    const [ahead, right] = me.sway ?? [0, 0], y = unit(dirIn(f, [ahead * HANGS, 1, right * HANGS])), x = unit(add(f.x, y, -(f.x[0] * y[0] + f.x[1] * y[1] + f.x[2] * y[2])))
    const z: V3 = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]]
    // In the air he counts as sitting: whoever comes after him sits on him.
    const gap = me.does === 'rides' ? Math.max(0, (me.up ?? 0) - high) : 0
    const seat: Frame = { o: add(f.o, f.y, gap), x, y, z }
    out.set(a.id, seat)
    high += gap + a.lift.tall
    f = { ...seat, o: add(seat.o, y, a.lift.tall) }
  }
  return out
}

/** Once a tick, after all of them. The more there are the less each of them weighs: a tower of six is a feast and no punishment. */
export function stepPile(w: World, s: State): void {
  const all = pileOf(w, s), up = all.filter(({ me }) => me.does === 'rides'), shove = shoveOf(s)
  let [tall, weight, high]: [number, number, number] = [0, 0, 0], under: readonly [number, number] = s.sway.at(-1) ?? [0, 0]
  up.forEach(({ a, me }, i) => {
    const was = me.up ?? 0
    if (was > high + 0.001) {
      me.upV = (me.upV ?? 0) + DROPS * DT
      me.up = Math.max(high, was - me.upV * DT)
      if (me.up === high) {
        me.squash = 1
        me.upV = 0
        say(s, 'plop', 2, me.at, 0.6, a.id)
      }
    } else [me.up, me.upV] = [high, 0]
    follows((me.sway ??= [0, 0]), (me.swayV ??= [0, 0]), s.sway.length + i, under, shove)
    under = me.sway
    high = me.up + a.lift.tall
    tall += a.lift.tall
    weight += a.lift.weight
  })
  s.load = weight ? { tall, weight: weight / Math.sqrt(up.length) } : null
  if (s.tick % TELLS === 0 || (all.length && !all.some(({ me }) => me.word))) s.aim = aims(w, s, givesWord(w, s, all))
  const top = all.at(-1)
  s.rider = top ? partyOf(top.a.lift) : null
}

/** `far`: metres along the roads. */
export interface Word extends On { goal: V3; far: number }
/** Every so many ticks it is worked out anew. */
const TELLS = 6
/** One aim until it is done: whoever has the word keeps it, however near somebody else's place comes, unless that lies right before them: so near, in metres along the road, or in plain sight. */
const NEAR = 40, IN_SIGHT = 110
/** So far from where he wants to be it is not that, and still farther for whoever has the word, whom tag and arm speak for already: on the way over her own beach the bubble had been taken for the place itself ("that makes three
 * answers", a stranger, 2026-12-31); and so many ticks between two times at which he says so. */
const ELSEWHERE = 60, FAR = 220, AGAIN = 60 * 9
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const wantsTo = (w: World, s: State, o: On): Word | null => { const goal = goalOf(w, o.a.lift, s); return goal && { ...o, goal, far: o.a.lift.moves?.(s).runs ? flat(s.ride.at, goal) : metresTo(w, s.ride.at, goal) } }
/** Who of them has the word, also while they lie round him and climb up again. The tag over the picture is about him, and he points. */
export function speaker(w: World, s: State): Word | null {
  const on = pileOf(w, s).find(({ me }) => me.word)
  return on ? wantsTo(w, s, on) : null
}
function givesWord(w: World, s: State, all: readonly On[]): Word | null {
  const can = all.flatMap((o) => wantsTo(w, s, o) ?? []), now = can.find(({ me }) => me.word), least = (of: readonly Word[]): Word | null => of.reduce<Word | null>((b, o) => (b && b.far <= o.far ? b : o), null)
  const no = can.find((o) => o.me.does === 'rides' && o.far > (o.me.word ? FAR : ELSEWHERE) && o.a.lift.almost?.(s, w))
  if (no && s.tick - (no.me.says ?? -1e6) > AGAIN) {
    no.me.says = s.tick
    say(s, 'lift-wrong', 2, no.me.at, 0.8, no.a.id)
  }
  // Two that are as near had taken it from each other on every hop: "flower, beach, flower, beach" (2026-12-31).
  const before = now && least(can.filter((o) => o !== now && o.far < now.far * 0.6 && (o.far < NEAR || (flat(s.ride.at, o.goal) < IN_SIGHT && rolls(w, s.ride.at, o.goal)))))
  const next = before ?? now ?? least(can)
  for (const { me } of all) me.word = me === next?.me
  return next ?? null
}

/** So far ahead along the road he points. So near he goes straight there, whatever lies between; and from so far, if one can roll there: and a little longer when he already does. */
const AHEAD = 20, HERE = 30, STRAIGHT = [100, 120] as const
/** Metres in a tenth of a second that are more than he can have rolled: then the net of roads has found another way, and he has not moved. Ticks for which it has to get farther until it says so. */
const LEAPS = 2.5, WRONG = 150
/** And by so many metres it may say too little where he can roll straight there. */
const LATE = 5
/** Where it goes on from here. The tag had pointed right and her parasol left, for each had looked at another point of the way; 395 m had become 460 at the turn it had shown itself, and 150 had become 145, 150, 155 while he
 * went the right way (a stranger, 2026-12-31). */
function aims(w: World, s: State, o: Word | null): Aim | null {
  if (!o) return null
  const { at } = s.ride, { goal } = o, was = s.aim?.id === o.a.id ? s.aim : null, d = flat(at, goal)
  const straight = !!o.a.lift.moves?.(s).runs || d < HERE || (d < STRAIGHT[was?.straight ? 1 : 0] && rolls(w, at, goal)), far = straight ? d : o.far
  if (!was) return { id: o.a.id, goal, to: straight ? goal : onTheWay(w, at, goal, AHEAD), straight, far, left: far, off: 0 }
  const by = far - was.far, leaps = Math.abs(by) > LEAPS + (Math.abs(s.ride.v) * TELLS) / 60
  const off = leaps ? was.off : by > 0.05 ? Math.min(WRONG + 60, was.off + TELLS) : Math.max(0, was.off - 2 * TELLS)
  // On the right way it shrinks as he rolls, faster or slower until it is true; the wrong way it waits until there is no doubt.
  const told = leaps ? was.left : by < 0 ? was.left + by * (was.left / Math.max(1, was.far)) : off > WRONG ? was.left + by : was.left
  // In plain sight of it nobody believes a number that waits: past the mother duck it had said 0 m for four seconds, from sixteen metres to twenty-five (a stranger, 2026-12-31).
  return { id: o.a.id, goal, to: straight ? goal : onTheWay(w, at, goal, AHEAD), straight, far, left: Math.max(0, straight ? far - LATE : 0, told > far ? Math.max(far, told - 4) : told), off }
}
/** Can one roll straight there: ground all the way, nothing in between, no water? */
export function rolls(w: World, from: V3, to: V3): boolean {
  const d = flat(from, to), n = Math.ceil(d / 4)
  let y = from[1]
  for (let i = 1; i < n; i++) {
    const u = i / n, x = from[0] + (to[0] - from[0]) * u, z = from[2] + (to[2] - from[2]) * u, g = w.solid.under(x, y + 2.4, z), water = waterAt(w, x, z)
    if (!g || Math.abs(g.y - y) > 2.2 || (water !== null && water > g.y + 0.3)) return false
    y = g.y
  }
  const u = Math.max(0, 1 - 6 / d)
  return !w.solid.ray([from[0], from[1] + 2, from[2]], [from[0] + (to[0] - from[0]) * u, from[1] + 2 + (to[1] - from[1]) * u, from[2] + (to[2] - from[2]) * u])
}

/** Six of them on a wheel, and that is all: what somebody thinks for whom there is no room. */
export function full(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  lathe(s, at(f, [-0.42, -0.5, 0], 0, Math.PI / 2), [[0, 0.17, gold], [0.05, 0.17]], gold, 14)
  for (let i = 0; i < MOST; i++) puff(s, at(f, [-0.42 + 0.05 * Math.sin(i * 1.9), -0.23 + i * 0.165, 0]), [0.12, 0.085, 0.08], [red, teal, pink, blue, violet, white][i]!, 9)
  write(s, at(f, [0.18, 0.02, 0.02], 0, 0, 0.1), 'full', { high: 0.36, colour: INK, fat: 0.8, seed: 6, middle: true })
}

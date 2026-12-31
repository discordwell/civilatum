import { add, dirIn, turned, unit, type Sink } from '../../deadwatch/ending/mesh'
import { at, blue, gold, lathe, pink, puff, red, teal, violet, white } from '../../roll/props/kit'
import { follows, shoveOf } from '../ride/hats'
import { say } from '../ride/moments'
import { DT } from '../ride/tuning'
import { INK, write } from '../signs'
import type { Frame, State, V3, World } from '../types'
import { goalOf, liftsOf, meOf, partyOf, type LiftActor, type LiftMe } from './lift'
import { metresTo } from './route'
import { topOf } from './tower'

// Whoever gets on sits on whoever is there already, on top of all the hats: Grandma on a cake on an ox on a cardboard box. Each hangs over a little later than the one below him. When somebody gets
// off, those above him come down one with a plop. All of them want to be somewhere; the word has whoever is nearest to it.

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
  if (s.tick % 10 === 0 || !all.some(({ me }) => me.word)) givesWord(w, s, all)
  const top = all.at(-1)
  s.rider = top ? partyOf(top.a.lift) : null
}

/** `far`: metres along the roads. */
export interface Word extends On { goal: V3; far: number }
/** So much nearer another one has to be before he gets the word: between two who were as far the tag had gone to and fro. */
const NEARER = 40
/** So far from where he wants to be it is not that; and so many ticks between two times at which he says so. */
const ELSEWHERE = 60, AGAIN = 60 * 9
const wantsTo = (w: World, s: State, o: On): Word | null => { const goal = goalOf(w, o.a.lift); return goal && { ...o, goal, far: metresTo(w, s.ride.at, goal) } }
/** Who of them has the word: whoever has the shortest way, also while they lie round him and climb up again. The tag over the picture is about him, and he points. */
export function speaker(w: World, s: State): Word | null {
  const on = pileOf(w, s).find(({ me }) => me.word)
  return on ? wantsTo(w, s, on) : null
}
/** Six times a second. */
function givesWord(w: World, s: State, all: readonly On[]): void {
  const can = all.flatMap((o) => wantsTo(w, s, o) ?? []), now = can.find(({ me }) => me.word), best = can.reduce<Word | null>((b, o) => (b && b.far <= o.far ? b : o), null)
  const no = can.find((o) => o.me.does === 'rides' && o.far > ELSEWHERE && o.a.lift.almost?.(s, w))
  if (no && s.tick - (no.me.says ?? -1e6) > AGAIN) {
    no.me.says = s.tick
    say(s, 'lift-wrong', 2, no.me.at, 0.8, no.a.id)
  }
  const next = no ?? (now && best && now.far < best.far + NEARER ? now : best)
  if (next) for (const { me } of all) me.word = me === next.me
}

/** Six of them on a wheel, and that is all: what somebody thinks for whom there is no room. */
export function full(s: Sink): void {
  const f = turned([0, 0, 0], 0)
  lathe(s, at(f, [-0.42, -0.5, 0], 0, Math.PI / 2), [[0, 0.17, gold], [0.05, 0.17]], gold, 14)
  for (let i = 0; i < MOST; i++) puff(s, at(f, [-0.42 + 0.05 * Math.sin(i * 1.9), -0.23 + i * 0.165, 0]), [0.12, 0.085, 0.08], [red, teal, pink, blue, violet, white][i]!, 9)
  write(s, at(f, [0.18, 0.02, 0.02], 0, 0, 0.1), 'full', { high: 0.36, colour: INK, fat: 0.8, seed: 6, middle: true })
}

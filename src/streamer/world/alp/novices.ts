import { Sink } from '../../deadwatch/ending/mesh'
import { game, type Rules } from '../games/alp'
import { lens } from '../land/lens'
import { eyeOf } from '../ride/eye'
import { wrap } from '../ride/tuning'
import type { Input, State, V3, World } from '../types'
import { bellsOf, GREAT, middleOf } from './bells'
import { seenAt } from './folk/staged'

// Three who know nothing, for the checks: one holds W and nothing else, one holds W and turns now and then as a beginner does, one rides at the next bell he sees, and after the jackdaw when she flies before him. And the twelve places from which they set out.

export const HANDS = ['w', 'turns', 'bells'] as const
export type Hand = (typeof HANDS)[number]
export const PLACES = ['start', 'yard.view', 'garden.view', 'hens.view', 'edge.view', 'brook.view', 'tree.view', 'wood.view', 'meadow.view', 'rocks.view', 'hut.view', 'hens.gate'] as const

export const dice = (seed: number): (() => number) => { let n = (seed * 62071 + 11) >>> 0; return () => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296 }

/** The nearest bell he sees from up there on his wheel, that he has not rung and has not given up. */
function seen(w: World, s: State, r: Rules, not: ReadonlySet<string>): { id: string; at: V3 } | null {
  const eye: V3 = [s.ride.at[0], s.ride.at[1] + 3.4, s.ride.at[2]]
  let [best, near]: [{ id: string; at: V3 } | null, number] = [null, 260]
  for (const { bell: b } of bellsOf(w)) {
    if (b.id === GREAT || r.bells.includes(b.id) || not.has(b.id)) continue
    const at = middleOf(s, b), d = Math.hypot(at[0] - eye[0], at[1] - eye[1], at[2] - eye[2]), u = Math.max(0, 1 - 3 / d)
    if (d < near && !w.solid.ray(eye, [eye[0] + (at[0] - eye[0]) * u, eye[1] + (at[1] - eye[1]) * u, eye[2] + (at[2] - eye[2]) * u])) [best, near] = [{ id: b.id, at }, d]
  }
  return best
}

const sink = new Sink()
/** Where whoever plays sees the jackdaw now, in a picture of that shape; null: she is not in it. Where she is in the picture is worked out as she is drawn (folk/staged.ts), so the eye has to go along: ask at least every other tick. */
export function seesHer(w: World, s: State, r: Rules, shape = 16 / 9): V3 | null {
  if (s.held === 'jackdaw') return null
  const her = w.actors.find((a) => a.id === 'jackdaw')!
  sink.clear()
  her.draw(s.cast.jackdaw, sink, s, lens(eyeOf(w, s, shape, false, (own) => game.eye!(r, s, w, own, shape)), 1000 * shape, 1000), w)
  return seenAt(s)
}
export interface Novice {
  /** What he is at, and where that is. */
  about: string
  want: { id: string; at: V3 } | null
  /** What he presses now; `stood`: for so many ticks he has not got on. */
  next(stood: number): Input
  /** A bell has rung for him. */
  rang(): void
}
/** One of them on his way. `daw`: where he sees the jackdaw in the picture; null: he does not. */
export function novice(w: World, s: State, r: Rules, hand: Hand, seed: number, daw: () => V3 | null): Novice {
  const roll = dice(seed + 100), not = new Set<string>()
  let t = -1, [turnsTill, lean, next]: number[] = [0, 0, 180], since = 0
  // Whoever gets nowhere tries it a little beside there: to one side, and next time to the other.
  let [aside, asideTill, tried]: number[] = [1, 0, 0]
  const me: Novice = {
    about: '',
    want: null,
    rang: () => not.clear(),
    next(stood) {
      t++
      if (hand === 'turns') {
        if (t > next) [lean, turnsTill, next] = [roll() < 0.5 ? -1 : 1, t + 12 + roll() * 42, t + 180 + roll() * 300]
        if (t < turnsTill) return { drive: 1, lean }
      } else if (hand === 'bells' && !s.held && !s.fall && !s.rail) {
        if (t % 20 === 0) {
          me.want = seen(w, s, r, not)
          if (me.want && me.want.id !== me.about) [me.about, since] = [me.want.id, t]
          // A minute and a half at one bell, and he goes elsewhere; later he may see it again.
          if (me.want && t - since > 60 * 90) { not.add(me.want.id); if (not.size > 3) not.delete([...not][0]!); me.want = null }
        }
        // A bird that lands before him and flies ahead of him he goes after; and one that sits in the light outside of the cellar and calls.
        const her = /comes|waits|leads/.test((s.cast.jackdaw as { does: string } | undefined)?.does ?? '') || r.guide?.stays ? daw() : null
        if (her && Math.hypot(her[0] - s.ride.at[0], her[2] - s.ride.at[2]) < 34) me.want = { id: me.about, at: her }
        if (t - tried > 150 && stood > 150) [aside, asideTill, tried] = [-aside, t + 50 + roll() * 40, t + 200]
        if (t < asideTill + 120 && asideTill) return { drive: 1, lean: t < asideTill ? aside : 0 }
        if (me.want) {
          const { at: [x, , z] } = me.want, a = wrap(Math.atan2(s.ride.at[2] - z, x - s.ride.at[0]) - s.ride.yaw)
          if (Math.abs(a) > 0.22 && Math.hypot(x - s.ride.at[0], z - s.ride.at[2]) > 2) return { drive: Math.abs(a) > 1.4 && s.ride.v > 5 ? 0 : 1, lean: a > 0 ? -0.8 : 0.8 }
        }
      }
      return { drive: 1, lean: 0 }
    },
  }
  return me
}

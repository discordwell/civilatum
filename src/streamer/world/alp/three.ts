import { Sink } from '../../deadwatch/ending/mesh'
import { game, type Rules } from '../games/alp'
import { lens } from '../land/lens'
import { eyeOf } from '../ride/eye'
import { wrap } from '../ride/tuning'
import { heightAt } from '../solid'
import type { Input, Spot, State, V3, World } from '../types'
import { bellsOf, GREAT, middleOf, TWELVE } from './bells'
import { seenAt } from './folk/staged'
import { edge } from './height'

// Three who know nothing and ride the alp, for the checks (alp/onward.check.ts, games/alp/frame.check.ts): one holds W and nothing else, one holds W and turns now and then as a beginner does, one rides at the next bell he sees.

export const HANDS = ['w', 'turns', 'bells'] as const
export type Hand = (typeof HANDS)[number]
/** From where they set out. */
export const PLACES = ['start', 'yard.view', 'garden.view', 'hens.view', 'edge.view', 'brook.view', 'tree.view', 'wood.view', 'meadow.view', 'rocks.view', 'hut.view', 'hens.gate'] as const

/** To a bell: from where the autopilot rides to it, and which others have rung already, so that he goes to no other. */
export const FROM: Readonly<Record<string, string>> = { yard: 'start', garden: 'garden.view', hens: 'hens.view', mill: 'brook.view', edge: 'edge.view', fall: 'brook.view', tree: 'tree.view', hives: 'tree.view', wood: 'wood.view', greg: 'meadow.view', cairn: 'rocks.view', hut: 'yard.view' }
export const keptFor = (id: string): { bells: string[]; home: string[]; hour: number } | undefined => (id === 'yard' ? undefined : { bells: TWELVE.filter((b) => b !== id && b !== (id === 'yard' ? 'greg' : 'yard')), home: ['snail', 'frog', 'dormouse', 'hedgehog', 'marmot'], hour: 0.35 })

const dice = (seed: number): (() => number) => { let n = (seed * 62071 + 11) >>> 0; return () => (n = (Math.imul(22695477, n) + 1) >>> 0) / 4294967296 }
/** Points nobody has chosen, and some way to look. */
export function anywhere(w: World, n: number): Spot[] {
  const d = dice(7), all: Spot[] = []
  while (all.length < n) {
    const x = (d() - 0.5) * 620, z = (d() - 0.5) * 680, yaw = d() * Math.PI * 2, y = heightAt(w.land, x, z), g = w.solid.under(x, y + 3, z)
    if (z > -318 && Number.isFinite(y) && edge(x, z) > 12 && g && Math.abs(g.y - y) < 0.3 && !w.solid.touch([x, g.y + 1.2, z], 1.1).length) all.push({ at: [x, g.y, z], yaw })
  }
  return all
}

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
/** What one of them presses in tick `t` of his ride. `her`: where he sees the jackdaw, or null, he does not (`seesHer`); left out, he knows where the rules have her, seen or not. `to`: the bell he is after and where; `rang`: he has rung one, and sees them all again. */
export function three(hand: Hand, seed: number): { keys(w: World, s: State, r: Rules, t: number, her?: V3 | null): Input; to(): { about: string; at?: V3 }; rang(): void } {
  const roll = dice(seed + 100), not = new Set<string>()
  let [turnsTill, lean, next]: number[] = [0, 0, 180]
  let want: { id: string; at: V3 } | null = null, about = '', since = 0
  // Whoever gets nowhere tries it a little beside there: to one side, and next time to the other.
  let [aside, asideTill, tried]: number[] = [1, 0, 0], rests: { at: V3; tick: number } | null = null
  return {
    to: () => ({ about, at: want?.at }),
    rang: () => not.clear(),
    keys(w, s, r, t, her) {
      const a = s.ride.at
      if (!rests || s.fall || s.held || s.hang || r.struck?.held || r.first?.is === 'sleeps' || Math.hypot(a[0] - rests.at[0], a[1] - rests.at[1], a[2] - rests.at[2]) > 1.2) rests = { at: a, tick: s.tick }
      if (hand === 'turns') {
        if (t > next) [lean, turnsTill, next] = [roll() < 0.5 ? -1 : 1, t + 12 + roll() * 42, t + 180 + roll() * 300]
        return t < turnsTill ? { drive: 1, lean } : { drive: 1, lean: 0 }
      }
      if (hand === 'w' || s.held || s.fall || s.rail) return { drive: 1, lean: 0 }
      if (t % 20 === 0) {
        want = seen(w, s, r, not)
        if (want && want.id !== about) [about, since] = [want.id, t]
        // A minute and a half at one bell, and he goes elsewhere; later he may see it again.
        if (want && t - since > 60 * 90) { not.add(want.id); if (not.size > 3) not.delete([...not][0]!); want = null }
      }
      // A bird that lands before him and flies ahead of him he goes after; and one that sits in the light outside of the cellar and calls.
      const daw = s.cast.jackdaw as { does: string; at: V3 } | undefined, at = daw && (/comes|waits|leads/.test(daw.does) || r.guide?.stays) ? (her === undefined ? daw.at : her) : null
      if (at && Math.hypot(at[0] - a[0], at[2] - a[2]) < 34) want = { id: about, at }
      if (t - tried > 150 && s.tick - rests.tick > 150) [aside, asideTill, tried] = [-aside, t + 50 + roll() * 40, t + 200]
      if (t < asideTill + 120 && asideTill) return { drive: 1, lean: t < asideTill ? aside : 0 }
      if (!want) return { drive: 1, lean: 0 }
      const off = wrap(Math.atan2(a[2] - want.at[2], want.at[0] - a[0]) - s.ride.yaw), flat = Math.hypot(want.at[0] - a[0], want.at[2] - a[2])
      return Math.abs(off) > 0.22 && flat > 2 ? { drive: Math.abs(off) > 1.4 && s.ride.v > 5 ? 0 : 1, lean: off > 0 ? -0.8 : 0.8 } : { drive: 1, lean: 0 }
    },
  }
}

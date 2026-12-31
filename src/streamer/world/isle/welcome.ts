import { add, hex } from '../../deadwatch/ending/mesh'
import { towerHigh } from '../ride/hats'
import type { Actor, Shot, Sink, State, V3, World } from '../types'
import { confetti, rays, type Shine } from './finds'
import { HALT } from './halt'
import { feastOf, justThere, liftsOf, meOf, partyOf, type LiftMe } from './lift'
import { label } from './whatfor'

// Whoever is brought home is the best moment there is: "a cardboard box got rays and confetti, granny no word" (a stranger, 2026-12-31). So all that this game has for a hat goes to a person, and more of it: a wheel of light
// behind the two of them, paper, a fanfare, and over them what somebody says there, in his writing, as a hat has its name. Dry and short; nobody is praised and nothing is explained. What each of them does then is his own
// (feasts.ts, places/).

/** What is said when they come one after the other, by how many of them are there. */
const FIVE = ['one of five', 'two. stay there', 'three. wings down', 'who is missing?', 'nobody move'] as const
const WORDS: Readonly<Record<string, string>> = {
  dummy: 'like new', grandma: 'you look cold', cake: 'hardly dropped', green: 'this is my floor', pigeon: 'never flying again', 'duck-one': 'I have a list',
  ox0: "that's the spot", ox1: 'chewed that already', ox2: 'mind the horns', ox3: 'five more minutes', ox4: 'is that a bee?', ox5: 'room for one more', ox6: 'who has the wagon?',
  'stowaway-1': 'who, me?', 'stowaway-2': 'just looking', 'stowaway-3': 'different flamingo', 'stowaway-4': 'I live here', 'stowaway-5': 'not on the list', 'stowaway-6': "that's all of us",
}
/** What whoever is left behind calls after him. */
const CALLS: Readonly<Record<string, string>> = { grandma: 'excuse me?', cake: 'the cake!', dummy: 'hello?' }
/** A new passenger needs his own here. */
export function saidBy(w: World, s: State, id: string): string | undefined {
  if (!id.startsWith('duckling-')) return WORDS[id]
  const party = liftsOf(w).filter(({ lift }) => partyOf(lift) === 'ducklings').map((a) => meOf(s, a.id)).filter((me) => me?.does === 'there'), mine = meOf(s, id)?.got ?? 0
  return FIVE[Math.max(0, Math.min(FIVE.length, party.filter((me) => (me!.got ?? -1) <= mine).length) - 1)]
}

/** So far beside the mouse it stands at least, as a part of the picture. */
const BESIDE = 0.34
/** Seconds after he is down: the light opens and folds up, paper falls, and the words come and go. */
const LIGHT = [0.02, 1.7] as const, PAPER = [0.05, 1.75] as const, SAYS = [0.18, 1.85] as const, CAUGHT = [0.1, 2.4] as const, CALL = [0.05, 1.5] as const
const GOLD: Shine = [hex(0xffe27a), hex(0xfff6cf)]
const part = (t: number, [from, to]: readonly [number, number]): number => (t - from) / (to - from)
const middle = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

/** An actor of its own: what is said hangs right before the lens, and with that in one box the painter had left Grandma out as something that stands in the way. */
export const WELCOME = 'welcome'
export const welcome: Actor<{ on: V3 | null; r: number; since: number }> = {
  id: WELCOME, at: [0, 0, 0], wakes: 1e5, seen: 1e5, roams: true,
  begin: () => ({ on: null, r: 0, since: 0 }),
  step(me, s, w) {
    const there = justThere(w, s, HALT)
    Object.assign(me, there && !there.mark && !s.auto ? { on: there.at, r: there.wide, since: there.since } : { on: null })
  },
  // Somebody has put a lamp over whoever is there: the dummy had stood in the dark of his box, and Grandma's face in her own shade.
  lights(me, s) {
    const t = (s.tick - me.since) / 60, k = Math.min(1, t * 3, (HALT / 60 - t) * 1.5)
    return me.on && k > 0 ? [{ at: me.on, r: 1.5 + me.r * 1.3, high: 9, hue: [1.5 * k, 1.24 * k, 0.86 * k], air: 0.1 }] : []
  },
  draw(_me, sink, s, shot, w) {
    // In a film too, but for a title.
    if (shot.talk === 0) return
    const there = justThere(w, s, HALT)
    if (there && !there.mark) greets(sink, w, s, shot, there, meOf(s, there.id)!)
    // Whoever is left behind calls once, and one sees where: at the edge of the picture, if he is not in it. "The dummy is gone, no word about it" (a stranger, 2026-12-31).
    for (const { id, lift } of liftsOf(w)) {
      const me = meOf(s, id)
      if (me?.does !== 'walks' || me.rode === undefined || me.left !== me.since) continue
      // Small, for it comes from there; and beside the mouse, not over his face.
      const at = add(me.at, [0, 1, 0], lift.tall + 0.5), p = shot.see(at), he = shot.see(add(s.ride.at, [0, 1, 0], 3)), by = p && he ? Math.sign(p.x - he.x || 1) : 0
      if (p && he) label(sink, shot, CALLS[id] ?? 'hey!', part((s.tick - me.since) / 60, CALL), { at, size: 0.5, x: by * Math.max(by * p.x, by * he.x + BESIDE * Math.min(shot.w, shot.h)) })
    }
    // Nobody has brought the flamingos, and there is no feast for them: they are caught.
    for (const { id } of liftsOf(w)) {
      const me = meOf(s, id), off = (me?.own as { off?: number } | undefined)?.off
      if (off !== undefined && WORDS[id]) label(sink, shot, WORDS[id]!, part((s.tick - off) / 60, CAUGHT), { at: add(me!.at, [0, 1, 0], 2.7) })
    }
  },
}
function greets(sink: Sink, w: World, s: State, shot: Shot, there: NonNullable<ReturnType<typeof justThere>>, me: LiftMe): void {
  const t = feastOf(me, s), words = t === null ? undefined : saidBy(w, s, there.id)
  if (t === null || !words) return
  const his: V3 = add(s.ride.at, [0, 1, 0], 4.2 + towerHigh(s)), hers: V3 = add(there.at, [0, 1, 0], there.tall), [a, b] = [shot.see(his), shot.see(hers)]
  if (!a || !b) return
  // Behind both of them, as large as the two are in the picture, whoever of them is the farther one.
  const [far, near] = a.far > b.far ? [s.ride.at, there.at] : [there.at, s.ride.at], mid = add(middle(far, near, 0.35), [0, 1, 0], 2.3), back = Math.max(a.far, b.far)
  rays(sink, mid, shot, part(t, LIGHT), s.tick / 60, (back + 3) * Math.tan(shot.wide / 2) * (shot.w < shot.h ? 0.62 : 0.95), GOLD)
  const falls = part(t, PAPER)
  if (falls > 0 && falls < 1) for (const [o, n] of [[hers, 44], [his, 30]] as const) confetti(sink, add(o, [0, 1, 0], 0.2), falls, me.got! + n, n)
  // Over whoever says it, and over the mouse: on the picture and not on somebody's face.
  const top = a.y < b.y ? { p: a, at: his } : { p: b, at: hers }
  label(sink, shot, words, part(t, SAYS), { at: top.at, x: b.x + (a.x - b.x) * 0.35 })
}

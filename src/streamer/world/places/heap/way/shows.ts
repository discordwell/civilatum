import { add, turned } from '../../../../deadwatch/ending/mesh'
import { duck } from '../../../cast'
import { lives } from '../../../cast/craft/alive'
import { sized } from '../../../cast/paint'
import { say } from '../../../ride'
import { clamp } from '../../../ride/tuning'
import type { Actor, Site, State, V3 } from '../../../types'
import { onTrack } from '../ball'
import { ACTS, refereeOf } from './acts'
import { catchersOf } from './catchers'
import { ends, planksOf } from './planks'
import { beside, locate, ROUTE, yawOf } from './route'
import { along, type Arc } from './thrown'

// The first thing on the way up that pushes him he sees happen to somebody else: a duck goes over the first plank before him, not quite in the middle; the plank tips, and down it slides, into the
// covered wagon below. There it sits from then on, and looks on.

/** Where he is when it sets out: round the bend, so that he sees it; how fast it goes; where it goes on the plank, to the right of the middle, and from where on it slides; and when, in seconds, by which it is worked out. */
const GOES = { near: 57, before: 1.2, v: 4.2, aside: 1.1, long: 1.1, slides: 0.72, flies: 0.62 }
/** The planks ask here what it weighs, and are asked where they lie: not before both are there. */
const from = (): number => ends()[0]! - GOES.before
/** As large as the one that changes the tyres (pit.ts). */
const SIZE = 1.5
const K = ACTS.findIndex((a) => a.id === 'planks')
interface Me { since: number }
const ID = 'heap.way.shows'
const secs = (s: State, me: Me): number => (me.since ? (s.tick - me.since) / 60 : (refereeOf(s)?.best ?? 0) > ACTS[K]!.from - 3 ? 1e4 : -1)
/** How far along the way it is and how far to the right, so many seconds after it has set out. */
function walks(t: number): { d: number; aside: number } {
  const u = Math.min(t, GOES.long), slid = clamp((t - GOES.long) / GOES.slides)
  return { d: from() + GOES.v * u + slid * 1.1, aside: GOES.aside * clamp(u / GOES.long) ** 1.5 + 1.9 * slid * slid }
}
const SLID = GOES.long + GOES.slides
/** From the edge of the plank into the wagon, and once more up. */
function falls(): Arc[] {
  const { d, aside } = walks(SLID), a = beside(d, aside, -0.5)
  const all = catchersOf(K).filter((c) => !c.inner), to = all.reduce((x, y) => (Math.abs(y.d - d) < Math.abs(x.d - d) ? y : x)).top
  // At the lower end of it: in the middle he lands himself.
  const { go } = onTrack(ROUTE, d), lies = add(add(to, go, -2.6), [0, -0.75, 0]), t1 = SLID + GOES.flies, t2 = t1 + 0.7
  return [{ t0: SLID, t1, a, b: lies, rise: 0.9 }, { t0: t1, t1: t2, a: lies, b: lies, rise: 1.7 }]
}
/** What it weighs on the first plank, as if it were he: how far to the right of its middle; null: it is not on it. */
export function weighs(s: State): number | null {
  const me = s.cast[ID] as Me | undefined, t = me ? secs(s, me) : -1
  if (t < 0 || t > SLID) return null
  const { d, aside } = walks(t)
  return d > ends()[0]! + 0.3 ? aside : null
}
/** It is just off it: the plank swings back at once, or it would still hang askew when he comes onto it (it had thrown one in ten who did everything right). */
export const leaves = (s: State): boolean => {
  const me = s.cast[ID] as Me | undefined, t = me ? secs(s, me) : -1
  return t > SLID && t < SLID + 0.8
}
const actor: Actor<Me> = {
  id: ID, at: beside(76), wakes: 60, seen: 110, begin: () => ({ since: 0 }),
  step(me, s) {
    const here = s.ride.kind === 'wheel' && !s.fall && !s.held ? locate(s.ride.at, 6) : null
    // Once for each who comes up for the first time. Whoever has been here before, or begins farther up, finds it down there already: it had stood in his way, as large as he is.
    if (!me.since && here && here.d > GOES.near) {
      const first = here.d < ends()[0]! - 11 && (refereeOf(s)?.best ?? 0) < ACTS[K]!.from - 3
      me.since = first ? s.tick : -1e4
      if (first) say(s, 'quack', 2, beside(from()), 0.6)
    }
    const t = secs(s, me), now = (at: number): boolean => t >= at && t - 1 / 60 < at
    if (now(GOES.long + 0.2)) say(s, 'quack', 3, beside(walks(t).d, walks(t).aside, 1), 1)
    if (now(SLID + GOES.flies)) say(s, 'boing', 3, falls()[0]!.b, 0.8)
  },
  draw(me, sink, s) {
    const t = secs(s, me), live = lives(s, me, 3)
    const him: V3 = s.fall ? s.fall.him.at : add(s.ride.at, [0, 2.6, 0])
    if (t < 0 || t < SLID) {
      const { d, aside } = walks(Math.max(0, t)), { go } = onTrack(ROUTE, d), slides = t > GOES.long
      const roll = weighs(s) === null ? 0 : planksOf(s)[0]?.roll ?? 0
      // Over it goes, on its side, with the plank and then farther: turned out of the way it only looked polite (a stranger, 2026-12-31).
      const over = slides ? ((t - GOES.long) / GOES.slides) ** 2 : 0
      const f = turned(beside(d, aside, 0.08 - Math.max(0, aside) * Math.sin(Math.max(0, roll))), yawOf(go) + 0.25 * over, roll + 1.25 * over, slides ? 0.1 * Math.sin(t * 34) : 0.06 * Math.sin(t * 22))
      const step = slides || t < 0 ? 0 : Math.sin(t * 22) * 0.3
      return duck(sink, sized(f, SIZE), { style: 3, live, flap: slides ? 0.75 + 0.25 * Math.sin(t * 38) : 0, quack: slides ? 1 : 0, wave: 0, nod: step * 0.3, target: t < 0 ? him : undefined })
    }
    const arcs = falls(), end = arcs.at(-1)!.t1
    const o = along(arcs, Math.min(t, end)), f = turned(o, locate(o, 40)!.yaw + Math.PI / 2, t < arcs[0]!.t1 ? 1.25 * (1 - (t - SLID) / GOES.flies) : 0, t < arcs[0]!.t1 ? -(t - SLID) * 2 * Math.PI / GOES.flies : 0)
    duck(sink, sized(f, SIZE), { style: 3, live, flap: t < end ? Math.abs(Math.sin(t * 30)) : 0, quack: t < end ? 1 : 0, target: him, squash: t > end ? 0 : 0.25 * Math.max(0, 1 - Math.abs(t - arcs[0]!.t1) * 8) })
  },
}
export const showing = (site: Site): void => site.actor(actor)

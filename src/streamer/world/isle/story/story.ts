import { along, whereOn } from '../../places/ring/road'
import { inLeaves } from '../../ride/crowns'
import { lastSaid, say } from '../../ride/moments'
import { past, sightOf } from '../../ride/sight'
import { clamp, wrap } from '../../ride/tuning'
import type { State, V3, World } from '../../types'
import { HALT } from '../eyes'
import { finaleOf } from '../finale/state'
import { besideIt } from '../first/errand'
import { turnOf, waitsFor } from '../first/state'
import { clearAhead } from '../first/toys'
import { justThere } from '../lift'
import { onALine } from '../lines/plays'
import { cues, PRESSED, PRESSES, SCRIPTS, type How } from './script'
import { inUse, many, sentence } from './words'

// When the window comes. First when he has his first hat or stands on the ring road. After that a moment after he has made something new somebody else's care, and never
// more often than every two and a half minutes; and only where nothing else wants him: not over a drop, not in a machine, not at a halt.

export const STORY = 'story'
/** The window that is open now: since which tick, what the arrow does with it, what is in it, and from where the arrow came. */
export interface Show { since: number; how: How; text: string; from: V3; /** Not the first one: it is smaller. */ small?: boolean }
export interface Story {
  on: boolean
  /** How often it has come, and when it was last there. */
  n: number
  last: number
  how: How | null
  /** The kinds of what is in use, the newest first, and how many of each there were when that was last looked at. */
  order: string[]
  use: Record<string, number>
  /** Since when there is something the window has not said yet; 0: nothing. */
  news: number
  /** Since when it waits for a good moment; 0: it does not. */
  due: number
  /** For how many ticks somebody has rolled about in this run. */
  rode: number
  show: Show | null
}
export const begins = (): Story => ({ on: false, n: 0, last: 0, how: null, order: [], use: {}, news: 0, due: 0, rode: 0, show: null })
export const storyOf = (s: State): Story | undefined => s.cast[STORY] as Story | undefined

/** Ticks. The first `EARLY` he rolls about belong to him: he learns to steer and to jump, and the keys for that stand in the picture (cheese/Hints.tsx). `QUIET`: so long after
 * something that is a show of its own. `STRAIGHT`: whoever steers straight for the mountain has learnt it sooner. `REST`: at least so long from one window to the next, after the first
 * one and after that; and `AGAIN`: then it tries once more although nothing is new, for it does not give up. */
const EARLY = 60 * 24, STRAIGHT = 60 * 9, LATEST = 60 * 70, REST = [60 * 120, 60 * 150] as const, AGAIN = 60 * 240, MOMENT = 150, QUIET = 150
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** What another arrow is doing (isle/cursor): there is only one. */
const busy = (s: State): boolean => {
  const c = s.cast.cursor as { here?: number; chase?: unknown; play?: unknown; glass?: unknown } | undefined
  return !!c && (!!c.here || !!c.chase || !!c.play || !!c.glass)
}
/** Before the belt of the rag road there is meadow, up to that height. */
const FOOT = 9
/** Nobody has him in his hands, he talks to nobody, and he stands well. `hidden`: so much of what he will see of it may be behind something. `soon`: he has never seen it, and it cannot wait for the best of moments: the name of
 * a place waits for it (games/bigCheese/rules.ts), what was great is over sooner, and a bank beside him is no abyss. */
export const atEase = (s: State, w: World, hidden = 0, soon = false): boolean => uneasy(s, w, hidden, soon) === null
/** What speaks against it, for whoever looks into why it does not come; or null. */
export function uneasy(s: State, w: World, hidden = 0, soon = false): string | null {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail || s.inside || s.foot || s.act || s.frozen || onALine(s)) return 'busy'
  if (r.air || r.wet > 0.05 || r.danger > 0.25 || r.trouble || r.lip) return 'unsteady'
  // The name of a place lies over the picture as he comes there.
  if (!soon && s.tick - (lastSaid(s, 'place')?.tick ?? -999) < 210) return 'the name of a place'
  if (s.moments.some((m) => m.weight > 3 && s.tick - m.tick < (soon ? 50 : QUIET) && flat(m.at, r.at) < 40)) return 'something great'
  if (s.place === 'under' || (s.place === 'runner' && !(soon && r.at[1] < FOOT)) || r.at[1] > 45 || Math.hypot(r.at[0], r.at[2]) < (soon ? NEVER.from : 118)) return 'not there'
  if (justThere(w, s, HALT + (soon ? 0 : 60)) || busy(s)) return 'somebody else'
  if (!soon && Object.entries(w.spots).some(([name, p]) => name.endsWith('.machine') && flat(p.at, r.at) < 15)) return 'a machine'
  return nearDrop(s, w, soon ? 4.5 : 2.2) ? 'an edge' : open_(s, w, hidden) ? null : 'something before it'
}
/** Four metres to either side of him, and where he will be in a second, the ground is about as high as he is. */
function nearDrop(s: State, w: World, deep: number): boolean {
  const { at, yaw, v } = s.ride, on = whereOn(at[0], at[2])
  // In the middle of the ring road, along it: over its bridges it leads him by itself.
  if (deep > 3 && Math.abs(on.side) < 2 && Math.abs(Math.cos(along(on.s).yaw - yaw)) > 0.97) return false
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  return [[0, 4], [0, -4], [v, 3], [v, -3], [v * 2, 0]].some(([a, b]) => {
    const g = w.solid.under(at[0] + c * a! + n * b!, at[1] + 2.5, at[2] - n * a! + c * b!)
    return !g || g.y < at[1] - deep || g.y < 0.2
  })
}
/** For one tick: whether an eye there would see him. No wall is in between, also none of cardboard that somebody has set up, and no leaves; and it has room: a folder it is in the middle of is all one sees. */
export function sight(w: World, s: State): (him: V3, eye: V3) => boolean {
  const see = sightOf(w, s)
  return (him, eye) => past(see, him, eye) === 1 && !w.solid.touch(eye, 1.4).length && !inLeaves(w, him, eye)
}
/** Nothing is over him, nor between him and the eye that looks past him to the mountain: now, and wherever he will be while the window is there. On the ring road one knows
 * where that is; elsewhere he goes straight on for some seconds. */
function open_(s: State, w: World, hidden: number): boolean {
  const sees = sight(w, s)
  const { at: [x, y, z], yaw, v } = s.ride, on = whereOn(x, z), ring = Math.abs(on.side) < 4, way = Math.cos(along(on.s).yaw - yaw) < 0 ? -1 : 1
  const looks = (ring ? [0, 1, 2, 3, 4, 5, 6] : [0, 1.5, 3]).flatMap((t) => {
    const p = ring ? along(on.s + way * v * t, on.side) : { x: x + Math.cos(yaw) * v * t, z: z - Math.sin(yaw) * v * t, yaw }
    const ahead = ring && way < 0 ? p.yaw + Math.PI : p.yaw, foot = t ? w.solid.under(p.x, y + 6, p.z)?.y ?? y : y, from: V3 = [p.x, foot + 2.5, p.z]
    const a = ahead + clamp(wrap(Math.atan2(p.z, -p.x) - ahead), -1.12, 1.12)
    return [[0, 0, 14], [0, 13, 3.1], [0.25, 13, 3.1], [-0.25, 13, 3.1]].map(([by, far, up]) => sees(from, [p.x - Math.cos(a + by!) * far!, from[1] + up!, p.z + Math.sin(a + by!) * far!]))
  })
  return looks.filter((sees) => !sees).length <= looks.length * hidden
}
/** How far to his left the mountain is, in radians. */
export const offView = (s: State): number => wrap(Math.atan2(s.ride.at[2], -s.ride.at[0]) - s.ride.yaw)
/** The eye is behind him and to his right: then he sees it by himself. And so far to either side it can be shown to him, without his losing the road. */
const SEES = { mid: 0.4, half: 0.5 }, SHOWN = 1.75
/** The longer it waits the less it asks for: after so many seconds a third of what it wants to see may be hidden (the eye goes round what stands there), and the mountain a little behind him. The first time that
 * may be so at once, and after as long again twice as much: it had missed its moment on the road that most take, and come after more than a minute (2026-12-30). */
const PATIENT = 10
/** And somebody new who has gone the other way sees it after so many seconds wherever he looks: it hangs as near to the mountain as there is room in his picture (place.ts), and says the same. */
const ANYWHERE = 4

const MOODS: readonly How[] = ['first', 'twice', 'waits', 'cross', 'three']
/** What it does this time: each once, and then never the same twice in a row. With nine hats and some of them home it names every one, and the line is longer than the window. */
function mood({ n, how, use }: Story): How {
  if (n && how !== 'end' && (use.hat ?? 0) >= 9 && many(use) >= 12) return 'end'
  return MOODS[n] ?? MOODS.filter((m) => m !== 'first' && m !== how)[(n * 5) % 3]!
}

/** So near the mountain's middle he is right before it. Whoever has never seen the window sees it there too, and all of it: he had made straight for the mountain and never knew what it was (2026-12-31). */
const BEFORE = 108, NEVER = { from: 84, till: 70 }

export function open(me: Story, s: State, how: How = mood(me)): void {
  const home = s.cast['plate.arrow'] as { at: V3 } | undefined
  const from: V3 = home && flat(home.at, s.ride.at) < 120 ? home.at : [s.ride.at[0], s.ride.at[1] + 90, s.ride.at[2]]
  // The first time it is about him, and about nobody else.
  me.show = { since: s.tick + 1, how, text: how === 'first' ? sentence({}) : sentence(me.use, me.order, s.found, how === 'end'), from, small: me.n > 0 }
}

/** Whoever plays presses its button himself: whichever would have shut next shuts now, and the arrow goes on from there as if it had done it. */
export function shuts(s: State): void {
  const show = storyOf(s)?.show
  if (!show) return
  const t = (s.tick - show.since) / 60, till = SCRIPTS[show.how].panes.filter((p) => p.opens < t && t < p.shuts - PRESSED).map((p) => p.shuts)
  if (!till.length) return
  show.since = s.tick - Math.round((Math.min(...till) - PRESSED) * 60)
  show.how = PRESSES[show.how] ?? show.how
}

export function stepStory(me: Story, s: State, w: World): void {
  if (!me.on) return
  if (s.tick % 10 === 0 || !me.n) looks(me, s, w)
  const { show } = me
  if (show) {
    const script = SCRIPTS[show.how]
    // He is up against the mountain: it makes an end of it.
    if (Math.hypot(s.ride.at[0], s.ride.at[2]) < (show.how === 'first' ? NEVER.till : BEFORE)) show.since = Math.min(show.since, s.tick - Math.round(script.ends * 60))
    const t = s.tick - show.since
    for (const [at, kind] of cues(script)) if (Math.round(at * 60) === t) say(s, kind, kind === 'window' ? 3 : 1, heardFrom(s), 1)
    // It means him? He looks left, he looks right, he looks at you.
    if (script.he && t === Math.round(script.he * 60) && !s.act && !s.fall && !s.held && s.ride.kind === 'wheel' && !s.ride.air) s.act = { kind: 'where', tick: s.tick }
    if (s.act?.kind === 'where' && s.tick - s.act.tick > 130) s.act = null
    // As long as it is up there it does nothing down here (isle/cursor/mind.ts).
    const c = s.cast.cursor as { next?: number } | undefined
    if (c?.next !== undefined) c.next = Math.max(c.next, s.tick + 1200)
    if (t < script.long * 60) return
    me.how = show.how === 'once' ? 'twice' : show.how
    me.show = null
    me.n++
    me.last = s.tick
    return
  }
  // It has asked for the last time (isle/finale): the pointer is his.
  if (finaleOf(s)?.phase || finaleOf(s)?.own) return void (me.due = 0)
  if (Math.abs(s.ride.v) > 2 && !s.held) me.rode++
  // To somebody new it comes when the first hat has had its moment, and wherever he is by then (isle/first).
  const anew = waitsFor(s, 'window')
  const due = anew ? turnOf(s, 'window') : me.n ? s.tick > (me.news ? Math.max(me.news + MOMENT, me.last + REST[me.n > 1 ? 1 : 0]) : me.last + AGAIN) : me.due > 0 || (me.rode > EARLY && ((me.news > 0 && s.place !== 'plate') || onRing(s) || me.rode > LATEST)) || (me.rode > STRAIGHT && toIt(s))
  if (!due) return void (me.due = 0)
  me.due ||= s.tick
  const waits = (s.tick - me.due) / 60, tired = clamp(waits / PATIENT)
  if (s.tick % 6 || !atEase(s, w, 0.34 * (me.n ? tired : 1 + clamp((waits - PATIENT) / PATIENT)), anew) || (anew && (!clearAhead(s, 5.6 - 2 * tired) || (waits < PATIENT * 0.7 && besideIt(s))))) return
  // It waits until he looks that way by himself; and the longer it waits the less he has to.
  const off = offView(s), patient = me.n ? 12 : anew ? 0 : 1.2
  if (Math.abs(off - SEES.mid) > SEES.half && (waits < patient || Math.abs(off) > (anew && waits > ANYWHERE ? Math.PI : SHOWN + tired * 0.4))) return
  // The first time it speaks only of him: what he has on his head by then it has still to say.
  me.news = !me.n && many(me.use) ? s.tick : 0
  me.due = 0
  open(me, s)
}
/** He has come out of a folder: there it lies before him, and he has not turned yet. */
const onRing = (s: State): boolean => s.place !== 'plate' && Math.abs(Math.hypot(s.ride.at[0], s.ride.at[2]) - 168) < 14
/** He makes straight for the mountain, and will soon be too near to see it. */
const toIt = (s: State): boolean => { const far = Math.hypot(s.ride.at[0], s.ride.at[2]); return s.place !== 'plate' && far > 150 && far < 185 && Math.abs(offView(s)) < 0.6 }
/** The mountain is far away: what happens there is heard as if it were half way. */
const heardFrom = ({ ride: { at } }: State): V3 => [at[0] * 0.8, at[1] + 6, at[2] * 0.8]

/** What is in use now, and what of it is new. */
function looks(me: Story, s: State, w: World): void {
  const use = inUse(w, s)
  for (const k of Object.keys(use)) if (use[k]! > (me.use[k] ?? 0)) {
    me.order = [k, ...me.order.filter((o) => o !== k)]
    me.news ||= s.tick
  }
  me.use = use
}

import { GATES } from '../../places/ring/gates'
import { lastSaid, say } from '../../ride/moments'
import { crownsOf } from '../../ride/crowns'
import { wrap } from '../../ride/tuning'
import type { State, V3, World } from '../../types'
import { HALT } from '../eyes'
import { finaleOf } from '../finale/state'
import { turnOf, waitsFor } from '../first/state'
import { clearAhead } from '../first/toys'
import { justThere } from '../lift'
import { cues, SCRIPTS, type How } from './script'
import { inUse, many, sentence } from './words'

// When the window comes. First when he has his first hat or stands on the ring road. After that a moment after he has made something new somebody else's care, and never
// more often than every two and a half minutes; and only where nothing else wants him: not over a drop, not in a machine, not at a halt.

export const STORY = 'story'
/** The window that is open now: since which tick, what the arrow does with it, what is in it, and from where the arrow came. */
export interface Show { since: number; how: How; text: string; from: V3; far: number }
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
  show: Show | null
}
export const begins = (): Story => ({ on: false, n: 0, last: 0, how: null, order: [], use: {}, news: 0, due: 0, show: null })
export const storyOf = (s: State): Story | undefined => s.cast[STORY] as Story | undefined

/** Ticks. */
const EARLY = 60 * 6, LATEST = 60 * 80, REST = 60 * 150, MOMENT = 150
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** What another arrow is doing (isle/cursor): there is only one. */
const busy = (s: State): boolean => {
  const c = s.cast.cursor as { here?: number; chase?: unknown; play?: unknown; glass?: unknown } | undefined
  return !!c && (!!c.here || !!c.chase || !!c.play || !!c.glass)
}
/** Nobody has him in his hands, he talks to nobody, and he stands well. */
export function atEase(s: State, w: World): boolean {
  const r = s.ride
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail || s.inside || s.foot || s.act || s.frozen || r.air || r.wet > 0.05 || r.danger > 0.25 || r.trouble || r.lip) return false
  // The name of a place lies over the picture as he comes there.
  if (s.tick - (lastSaid(s, 'place')?.tick ?? -999) < 210) return false
  if (s.place === 'under' || s.place === 'runner' || r.at[1] > 45 || Math.hypot(r.at[0], r.at[2]) < 118 || justThere(w, s, HALT + 60) || busy(s)) return false
  if (Object.entries(w.spots).some(([name, p]) => name.endsWith('.machine') && flat(p.at, r.at) < 15)) return false
  return !nearDrop(s, w)
}
/** Four metres to either side of him, and where he will be in a second, the ground is about as high as he is. */
function nearDrop(s: State, w: World): boolean {
  const { at, yaw, v } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  return [[0, 4], [0, -4], [v, 3], [v, -3], [v * 2, 0]].some(([a, b]) => {
    const g = w.solid.under(at[0] + c * a! + n * b!, at[1] + 2.5, at[2] - n * a! + c * b!)
    return !g || g.y < at[1] - 2.2 || g.y < 0.2
  })
}
/** How far to his left the mountain is, in radians. */
export const offView = (s: State): number => wrap(Math.atan2(s.ride.at[2], -s.ride.at[0]) - s.ride.yaw)
/** The eye is behind him and to his right: then he sees it by himself. And so far to either side it can be shown to him, without his losing the road. */
const SEES = { mid: 0.4, half: 0.5 }, SHOWN = 1.6

const MOODS: readonly How[] = ['first', 'twice', 'waits', 'cross', 'three']
/** What it does this time: each once, and then never the same twice in a row. With nine hats and nearly everybody home the line is longer than the window. */
function mood({ n, how, use }: Story): How {
  if (n && how !== 'end' && (use.hat ?? 0) >= 9 && many(use) >= 16) return 'end'
  return MOODS[n] ?? MOODS.filter((m) => m !== 'first' && m !== how)[(n * 5) % 3]!
}

/** Metres from him to where the window stands, at the mountain's foot; and so near he is right before it. */
const reach = (s: State): number => Math.max(20, Math.min(170, Math.hypot(s.ride.at[0], s.ride.at[2]) - 100)), BEFORE = 108
/** Half of a tree's crown; so much farther from the eye than from him everything is; and nearer than this it never hangs, in metres. */
const CROWN = 5, EYE = 12, NEAREST = 8
/** The same, or nearer: clear of whatever stands between it and him. */
export function clear(s: State, w: World, leaves = true): number {
  const [x, y, z] = s.ride.at, d = Math.hypot(x, z), [ux, uz] = [-x / d, -z / d]
  let most = reach(s)
  for (const [side, up] of [[0, 0.16], [0.3, 0.12], [-0.3, 0.12], [0.36, 0.34], [-0.36, 0.34], [0, 0.36]] as const) {
    const to: V3 = [x + (ux - uz * side) * most, y + 5 + up * most, z + (uz + ux * side) * most]
    const hit = w.solid.ray([x, y + 5, z], to)
    if (hit) most = Math.min(most, Math.hypot(hit.at[0] - x, hit.at[2] - z) - 3)
  }
  // A folder is higher than what of it is solid.
  for (const [, , gx, gz] of GATES) {
    const [a, b] = [(gx - x) * ux + (gz - z) * uz, (gx - x) * uz - (gz - z) * ux]
    if (a > -4 && Math.abs(b) < 6 + a * 0.36) most = Math.min(most, a - 4)
  }
  // One goes through the crown of a tree, but one does not read through it: it hangs before that, and need not wait for a place without trees.
  if (leaves) for (const { x: gx, z: gz } of crownsOf(w)) {
    const a = (gx - x) * ux + (gz - z) * uz
    if (a > 2 && a < most + CROWN && Math.abs((gx - x) * uz - (gz - z) * ux) < CROWN + a * 0.42) most = a - CROWN - EYE
  }
  return Math.max(NEAREST, most)
}

export function open(me: Story, s: State, w: World, how: How = mood(me)): void {
  const home = s.cast['plate.arrow'] as { at: V3 } | undefined
  const from: V3 = home && flat(home.at, s.ride.at) < 120 ? home.at : [s.ride.at[0], s.ride.at[1] + 90, s.ride.at[2]]
  me.show = { since: s.tick + 1, how, text: sentence(me.use, me.order, how === 'end'), from, far: clear(s, w) }
}

export function stepStory(me: Story, s: State, w: World): void {
  if (!me.on) return
  if (s.tick % 10 === 0 || !me.n) looks(me, s, w)
  const { show } = me
  if (show) {
    const script = SCRIPTS[show.how]
    // He is up against the mountain: it makes an end of it.
    if (Math.hypot(s.ride.at[0], s.ride.at[2]) < BEFORE) show.since = Math.min(show.since, s.tick - Math.round(script.ends * 60))
    const t = s.tick - show.since
    for (const [at, kind] of cues(script)) if (Math.round(at * 60) === t) say(s, kind, kind === 'window' ? 3 : 1, heardFrom(s), 1)
    // It means him? He looks left, he looks right, he looks at you.
    if (show.how === 'first' && t === Math.round(4.1 * 60) && !s.act && !s.fall && !s.held && s.ride.kind === 'wheel' && !s.ride.air) s.act = { kind: 'where', tick: s.tick }
    if (s.act?.kind === 'where' && s.tick - s.act.tick > 130) s.act = null
    if (t % 15 === 0) show.far += (clear(s, w) - show.far) * 0.5
    // As long as it is up there it does nothing down here (isle/cursor/mind.ts).
    const c = s.cast.cursor as { next?: number } | undefined
    if (c?.next !== undefined) c.next = Math.max(c.next, s.tick + 1200)
    if (t < script.long * 60) return
    me.how = show.how
    me.show = null
    me.n++
    me.last = s.tick
    return
  }
  // It has asked for the last time (isle/finale): the pointer is his.
  if (finaleOf(s)?.phase || finaleOf(s)?.own) return void (me.due = 0)
  // To somebody new it comes when the first hat has had its moment, and wherever he is by then (isle/first).
  const due = waitsFor(s, 'window') ? turnOf(s, 'window') && clearAhead(s, 8.4) : me.n ? me.news > 0 && s.tick > Math.max(me.news + MOMENT, me.last + REST) : s.tick > EARLY && ((me.news > 0 && s.place !== 'plate') || onRing(s) || s.tick > LATEST)
  if (!due) return void (me.due = 0)
  me.due ||= s.tick
  if (s.tick % 6 || !atEase(s, w)) return
  // It waits until he looks that way by himself; and the longer it waits the less he has to.
  const waits = (s.tick - me.due) / 60, off = offView(s), patient = me.n ? 12 : 1.2
  if (Math.abs(off - SEES.mid) > SEES.half && (waits < patient || Math.abs(off) > SHOWN) || clear(s, w, false) < Math.min(reach(s) - 0.5, Math.max(30, 60 - waits * 0.5))) return
  me.news = me.due = 0
  open(me, s, w)
}
/** He has come out of a folder: there it lies before him, and he has not turned yet. */
const onRing = (s: State): boolean => s.place !== 'plate' && Math.abs(Math.hypot(s.ride.at[0], s.ride.at[2]) - 168) < 14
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

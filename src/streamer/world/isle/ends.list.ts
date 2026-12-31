import { CANNON, CANVAS, F, LOOP, PIPE, SEESAW } from '../places/flips/plan'
import { exitGoal, exitStart } from '../places/exit/line.hands'
import { STAND } from '../places/coast/hotel'
import { WAY } from '../places/coast/plan'
import { trackAt, trackNear } from '../places/rally/line'
import { racersOf } from '../places/rally/racers'
import { along, whereOn } from '../places/ring/road'
import { BONSAI } from '../places/ring/bonsai'
import { find, LONG } from '../places/runner/line'
import { FOOT } from '../places/runner/ways'
import type { Input, Moment, Spot, State, World } from '../types'
import { lineOf } from './lines'
import { GOALS } from './lines/goals'
import { hand } from './lines/hands'
import { steer } from './steer'

// Every ride of the island, from its beginning to its last beat, for ends.check.ts: whoever builds a new one adds a line.

export interface Ride {
  id: string
  /** Where he begins, and how fast. */
  at(w: World): Spot
  v?: number
  /** The run in which these hands get there the first time; left out, 1. */
  seed?: number
  /** The keys of whoever rides it; left out, W. */
  hand?(w: World, seed: number): (s: State) => Input
  /** The tick in which it is over: from there on it has a second and a half. */
  over(s: State, w: World): boolean
}
const W: Input = { drive: 1 }
const said = (kind: string, more: (m: Moment, s: State) => boolean = () => true) => (s: State): boolean => s.moments.some((m) => m.kind === kind && m.tick === s.tick && more(m, s))
const what = (it: string) => (m: Moment): boolean => m.what === it
const left = (rail: string) => (s: State): boolean => !s.rail && s.moments.some((m) => m.kind === 'off' && m.what === rail && m.tick === s.tick)
const on = (w: World, x: number, z: number, yaw: number, from = 60): Spot => ({ at: [x, w.solid.under(x, from, z)?.y ?? 0, z], yaw })
const ring = (s: number, side = 0) => (w: World): Spot => { const p = along(s, side); return on(w, p.x, p.z, p.yaw) }
const spot = (name: string) => (w: World): Spot => w.spots[name]!
/** Once something was so, and is not any more. */
const no = (is: (s: State) => boolean): ((s: State) => boolean) => { let was = false; return (s) => { const now = is(s), over = was && !now; was = now; return over } }

export const RIDES: readonly Ride[] = [
  { id: 'carpet', at: (w) => on(w, FOOT.x - Math.cos(FOOT.yaw) * 8, FOOT.z + Math.sin(FOOT.yaw) * 8, FOOT.yaw), v: 6, over: (s) => !s.rail && (find(s.ride.at[0], s.ride.at[2])?.s ?? 0) > LONG - 0.6 && s.ride.at[1] > 3 },
  { id: 'roofs', at: () => exitStart, v: 3, seed: 2, hand: (w, seed) => hand('good', seed, (s) => exitGoal(s) ?? null), over: (s) => lineOf(s, 'exit')?.won === s.tick },
  { id: 'rainbow', at: spot('ring.rainbow'), v: 6, over: left('ring.rainbow') },
  { id: 'dive', at: (w) => on(w, -84, -285.2, -0.07), v: 5, over: said('splash') },
  { id: 'tow', at: (w) => on(w, 212, 82.4, 0), v: 6, over: left('rally.tow') },
  { id: 'blue slide', at: (w) => on(w, 212, 82.4, 0), v: 6, over: left('rally.slide') },
  { id: 'cannon', at: (w) => on(w, CANNON.x - 18, CANNON.z + 12, 0.6, F + 4), v: 6, over: no((s) => !!(s.cast['flips.cannon'] as { fly?: unknown } | undefined)?.fly) },
  { id: 'loop', at: spot('flips.loop'), v: 7, over: left('flips.loop') },
  { id: 'half pipe', at: spot('flips.pipe'), v: 7, over: no((s) => s.ride.at[0] > PIPE.x0 && s.ride.at[0] < PIPE.x1 && Math.abs(s.ride.at[2] - PIPE.z) < 11) },
  { id: 'seesaws', at: (w) => on(w, 172, SEESAW.z, 0, F + 5), v: 7, over: no((s) => s.ride.at[0] > 187 && s.ride.at[0] < 232.5 && Math.abs(s.ride.at[2] - SEESAW.z) < 3) },
  { id: 'canvas', at: spot('flips.canvas'), v: 8, over: no((s) => s.held === 'flips.canvas' || (Math.abs(s.ride.at[0] - CANVAS.x) < 14 && Math.abs(s.ride.at[2] - CANVAS.z) < 7 && s.ride.at[1] > F + 0.8)) },
  { id: 'race', at: () => { const p = trackAt(4, 2); return { at: p.at, yaw: p.yaw } }, v: 7, hand: () => (s) => { const { s: d } = trackNear(s.ride.at[0], s.ride.at[2], s.ride.at[1]), p = trackAt(d + 9, 1.2); return s.fall || s.held ? W : steer(s, p.at) }, over: (s) => racersOf(s)?.race.came === s.tick && s.tick > 9 },
  { id: 'pit', at: () => { const p = trackAt(10, 18); return { at: p.at, yaw: p.yaw } }, v: 7, over: said('pitstop') },
  { id: 'wash', at: ring(432), v: 8, over: said('wash', what('out')) },
  { id: 'swing', at: (w) => { const c = Math.cos(BONSAI.yaw), n = -Math.sin(BONSAI.yaw), x = BONSAI.x + c * 5 - n * 1.1, z = BONSAI.z + n * 5 + c * 1.1; return on(w, x - n * 14, z + c * 14, Math.atan2(c, n), 5.5) }, v: 8, over: no((s) => { const m = s.cast['ring.swing'] as { fast: number } | undefined; return !!m && Math.abs(m.fast) < 0.6 }) },
  { id: 'receipt', at: spot('heap.roll'), v: 5, over: left('heap.receipt') },
  { id: 'bell', at: ring(985, 3.6), v: 8, hand: () => (s) => { const { s: d } = whereOn(s.ride.at[0], s.ride.at[2]); return { drive: 1, jump: d > 998 && d < 1004 } }, over: said('ding', what('bell')) },
  { id: 'ox toss', at: ring(222, 1.6), v: 8, over: no((s) => s.moments.some((m) => m.kind === 'toss' && m.tick < s.tick && s.tick - m.tick < 200 && s.ride.kind === 'wheel' && s.ride.air > 0)) },
  { id: 'song', at: ring(24), v: 8, over: no((s) => { const d = whereOn(s.ride.at[0], s.ride.at[2]).s; return d > 38 && d < 91 }) },
  { id: 'cone', at: () => { const p = trackAt(100); return { at: p.at, yaw: p.yaw } }, v: 9, over: no((s) => (s.cast['rally.tip'] as { out: number } | undefined)?.out === s.tick) },
  { id: 'giant', at: spot('coast.row'), v: 7, hand: () => (s) => { const [x, , z] = s.ride.at, p = WAY.at(WAY.near(x, z).s + 8); return s.held || s.rail || z < -306 ? W : steer(s, [p.x, 0, p.z]) }, over: no((s) => s.rail?.id === 'coast.neck') },
  { id: 'whirlwind', at: (w) => on(w, -186, -147, Math.atan2(-12, -18), 14), v: 7, over: said('whirled') },
  { id: 'train', at: () => GOALS.trail!.start, v: 3, hand: (w, seed) => hand('good', seed, (s) => GOALS.trail!.goal(s, w)), over: (s) => lineOf(s, 'trail')?.won === s.tick },
  { id: 'chute', at: (w) => on(w, STAND.x, STAND.z + 1, Math.PI / 2, 14), v: 3, over: left('coast.chute') },
]

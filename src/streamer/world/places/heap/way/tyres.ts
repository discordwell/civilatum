import { partOf } from '../../../../roll/props/kit'
import { add, stamp, turned, within } from '../../../../deadwatch/ending/mesh'
import { tyre } from '../../../../roll/props'
import { knock, say } from '../../../ride'
import { clamp } from '../../../ride/tuning'
import type { Actor, Site, State, V3 } from '../../../types'
import { ACTS, hard, pace, shove } from './acts'
import { pitStop } from './pit'
import { onTrack } from '../ball'
import { inTheWay } from '../beetle'
import { beside, locate, ROUTE, yawOf } from './route'

// Tyres come down the bend, one after the other, in a rhythm. Whom one touches leans over, and it rolls on.

const K = ACTS.findIndex((a) => a.id === 'tyres')
export const T = { every: 2.3, v: 6.4, r: 1.3, half: 0.62, top: 145, foot: 105.5, hop: 0.62, high: 0.55, over: 0.8, knock: 4.8, leans: 0.7, presses: 0.5, keeps: 14, drifts: 1.4 }
/** Where each rolls, to the right of the middle: between two of them there is always room. More of them come on the mountain's side, and push him out over the edge.
 * Those nearest to its middle come for him: as long as they are so far off (`keeps`) they drift to where he rolls. */
const LANES = [-0.85, 0.9, -0.9, 1.7, -0.8, -1.7]
/** Where he stands: beside the road, on the mountain's side, and he looks down it. */
const PIT = turned(beside(T.top, -5.6, 1), yawOf(onTrack(ROUTE, T.top).go) + Math.PI - 0.5)
export interface Rolls { n: number; d: number; aside: number; off: number; v: number; age: number; hit: number; /** It has bounced off the beetle or his ball: up, and out over the edge, so fast up the road. */ up?: number }
/** How a tyre bounces off paper: metres a second, up and outwards. */
const POPS = { up: 9, out: 6.5, g: 14.5, turns: 5 }
interface Me { all: Rolls[]; n: number; next: number; /** He has seen who comes, 0 to 1. */ stops: number; /** One leans on him as it rolls by: to which side, and until when. */ on?: { side: number; till: number } }

const tyres: Actor<Me> = {
  id: 'heap.way.tyres', at: [64, 20, 12], wakes: 75, seen: 150, begin: () => ({ all: [], n: 0, next: 0, stops: 0 }),
  step(me, s, w) {
    const r = s.ride
    const stands = me.all.length ? inTheWay(s, w) : []
    const here = r.kind === 'wheel' ? locate(r.at) : null
    // As soon as somebody stands before him he stops, with the next one in the air.
    const near = !!here && here.d > T.top - 11 && here.d < T.top + 6 && Math.abs(here.aside) < 6
    if (near && me.stops < 0.02) say(s, 'quack', 2, PIT.o, 0.7)
    me.stops += ((near ? 1 : 0) - me.stops) * 0.16
    if (near) me.next = Math.max(me.next, s.tick + 45)
    if (here && here.d > 72 && !near && here.d < T.top && s.tick >= me.next) {
      me.all.push({ n: me.n, d: T.top, aside: LANES[me.n % LANES.length]!, off: 0, v: 0, age: 0, hit: 0 })
      me.n++
      me.next = s.tick + (T.every * 60) / pace(s)
    }
    if (me.on && r.kind === 'wheel' && s.tick < me.on.till) shove(s, r, me.on.side, T.presses * hard(s, K), { tips: 0.5 })
    for (const t of me.all) {
      t.age++
      if (t.up !== undefined) {
        t.off += 1 / 60
        t.d += t.up / 60
        t.aside += (t.v * POPS.out) / 60
        continue
      }
      t.d -= (T.v * (0.4 + 0.6 * pace(s)) * Math.min(1, t.age / 40)) / 60
      const lane = LANES[t.n % LANES.length]!
      if (here && Math.abs(lane) < 1 && t.d - here.d > T.keeps) t.aside += clamp(clamp(here.aside, -1.7, 1.7) + lane - t.aside, -T.drifts / 60, T.drifts / 60)
      // Down there it leaves the road, and one hears it for a while.
      if (t.d < T.foot || t.hit) t.off += t.hit ? t.v / 60 : (t.off + 2) / 60
      if (t.age % Math.round(T.hop * 60) === 0 && t.off < 5) say(s, 'thump', 1, spot(t), 0.6)
      if (t.hit || t.off > 1) continue
      const p = spot(t)
      // Through the beetle and his paper nothing rolls: it bounces off, and one sees it fly.
      const by = stands.find((o) => Math.abs(t.aside - o.aside) < o.r + T.half * 0.6 && Math.abs(t.d - o.d) < o.r + T.r * 0.7 && Math.abs(p[1] - o.at[1]) < o.r + T.r)
      if (by) {
        Object.assign(t, { hit: s.tick, off: 0, up: 5, v: t.aside < by.aside - by.r * 0.6 ? -1 : 1 })
        say(s, 'boing', 2, p, 0.6)
        continue
      }
      if (r.kind !== 'wheel' || s.fall || s.held) continue
      const [dx, dz] = [r.at[0] - p[0], r.at[2] - p[2]]
      if (Math.hypot(dx, dz) > T.r + 0.95 || Math.abs(r.at[1] - p[1] + T.r) > 2) continue
      const ref = here!
      const side = Math.abs(ref.aside - t.aside) > T.half + 0.62 ? 0 : Math.sign(ref.aside - t.aside) || 1
      if (!side) continue
      const face = Math.sign(Math.cos(r.yaw - ref.yaw) || 1)
      t.hit = s.tick
      t.v = -side * 4
      // It throws him so far over that he can just still be saved, however he stood.
      const over = side * face
      r.leanV = 0
      knock(s, r, over * Math.max(0.3, T.over * Math.min(1.1, hard(s, K)) - r.lean * over) * T.knock, 0.75)
      r.help = 0
      me.on = { side: over, till: s.tick + T.leans * 60 }
      say(s, 'bump', 3, r.at, 0.8, 'tyre')
    }
    if (me.all.length) me.all = me.all.filter((t) => t.off < (t.up === undefined ? 26 : 2.6))
  },
  draw(me, sink, s, shot) {
    const him: V3 = s.fall ? s.fall.him.at : add(s.ride.at, [0, 2.6, 0])
    pitStop(sink, PIT, me.stops > 0.3 ? 0.7 : Math.max(0, Math.min(1, 1 - (me.next - s.tick) / (T.every * 60) * pace(s))), me.stops > 0.3 ? me.stops : 0, him, s.tick / 60)
    for (const t of me.all) {
      const { yaw } = locate(beside(t.d))!
      const f = within(turned(spot(t), yaw + (t.hit ? t.off * 0.2 : 0), t.up !== undefined ? t.off * t.v * POPS.turns : t.hit ? Math.min(1.2, Math.abs(t.off) * 0.2) : 0.05 * Math.sin(t.age * 0.2)), turned([0, 0, 0], 0, 0, (t.age * T.v) / 60 / T.r))
      const [x, y, z] = f.o
      const made = Math.hypot(x - shot.at[0], y - shot.at[1], z - shot.at[2]) < 24 ? near : far
      // Its axle lies across the road.
      stamp(sink, made, { o: [f.o[0] - f.z[0] * 0.65, f.o[1] - f.z[1] * 0.65, f.o[2] - f.z[2] * 0.65], x: f.x, y: f.z, z: [-f.y[0], -f.y[1], -f.y[2]] }, 1.36)
    }
  },
}
const near = partOf(tyre), far = partOf(tyre, true)
/** Its middle. */
function spot(t: Rolls): V3 {
  if (t.up !== undefined) return beside(t.d, t.aside, T.r + POPS.up * t.off - (POPS.g * t.off * t.off) / 2)
  const u = ((t.age / 60) % T.hop) / T.hop
  const fell = t.hit ? Math.max(0, Math.abs(t.off) - 2) : Math.max(0, t.off)
  return beside(t.d, t.aside + (t.hit ? Math.sign(t.v) * Math.abs(t.off) : t.off), T.r + 4 * T.high * u * (1 - u) - fell * 0.55)
}
export const rolling = (site: Site): void => site.actor(tyres)
export const tyresOf = (s: State): readonly Rolls[] => (s.cast['heap.way.tyres'] as Me | undefined)?.all ?? []

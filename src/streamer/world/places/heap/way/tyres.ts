import { partOf } from '../../../../roll/props/kit'
import { add, hex, mul, type Sink, stamp, turned, within, WORLD } from '../../../../deadwatch/ending/mesh'
import { tyre } from '../../../../roll/props'
import { knock, say } from '../../../ride'
import { clamp } from '../../../ride/tuning'
import { STUFF, type Actor, type Prop, type Site, type State, type V3 } from '../../../types'
import { ACTS, hard, pace, shove, spared } from './acts'
import { pitStop } from './pit'
import { onTrack } from '../ball'
import { inTheWay } from '../beetle'
import { beside, locate, ROUTE, yawOf } from './route'

// Tyres come down the bend, one after the other, in a rhythm. Whom one touches leans over, and it rolls on. One can read them: each keeps to one side of the road, and on the ground there is a dark spot
// where it will come down next, the darker the sooner. Over whoever lies there, or is only just up again, it jumps.

const K = ACTS.findIndex((a) => a.id === 'tyres')
export const T = { every: 2.3, v: 6.4, r: 1.3, half: 0.62, top: 145, foot: 105.5, hop: 0.62, high: 0.55, over: 0.8, knock: 4.8, leans: 0.7, presses: 0.5, keeps: 14, drifts: 1.4, side: 0.95, leaps: 5.2, clears: 5.5 }
/** Where each rolls, to the right of the middle: between two of them there is always room. More of them come on the mountain's side, and push him out over the edge.
 * Those nearest to its middle come for him: as long as they are so far off (`keeps`) they drift to where he rolls. */
const LANES = [-0.85, 0.9, -0.9, 1.7, -0.8, -1.7]
/** The very first one only rolls by, on his right, where the eye sees it: behind his own back a stranger had not seen it come (2026-12-31). */
const FIRST = 2.2
/** Where he stands: beside the road, on the mountain's side, and he looks down it. */
const PIT = turned(beside(T.top, -5.6, 1), yawOf(onTrack(ROUTE, T.top).go) + Math.PI - 0.5)
export interface Rolls { n: number; d: number; aside: number; off: number; v: number; age: number; hit: number; /** It has bounced off the beetle or his ball: up, and out over the edge, so fast up the road. */ up?: number;
  /** It jumps over him: where along the way he was when it left the ground. */ over?: number }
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
      me.all.push({ n: me.n, d: T.top, aside: me.n ? LANES[me.n % LANES.length]! : FIRST, off: 0, v: 0, age: 0, hit: 0 })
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
      const lane = t.n ? LANES[t.n % LANES.length]! : FIRST
      if (here && Math.abs(lane) < 1 && t.d - here.d > T.keeps) t.aside += clamp(sided(clamp(here.aside, -1.7, 1.7) + lane) - t.aside, -T.drifts / 60, T.drifts / 60)
      // Whoever lies there, or is only just up again, it does not touch: it is over him in one leap.
      if (here && t.over === undefined && spared(s) && t.d > here.d && t.d - here.d < T.clears && Math.abs(t.aside - here.aside) < 2.4) t.over = here.d
      // Down there it leaves the road, and one hears it for a while.
      if (t.d < T.foot || t.hit) t.off += t.hit ? t.v / 60 : (t.off + 2) / 60
      if (t.over !== undefined && t.d < t.over - T.clears) t.over = undefined
      if (t.age % Math.round(T.hop * 60) === 0 && t.off < 5 && t.over === undefined) say(s, 'thump', 1, spot(t), 0.6)
      if (t.hit || t.off > 1) continue
      const p = spot(t)
      // Through the beetle and his paper nothing rolls: it bounces off, and one sees it fly.
      const by = stands.find((o) => Math.abs(t.aside - o.aside) < o.r + T.half * 0.6 && Math.abs(t.d - o.d) < o.r + T.r * 0.7 && Math.abs(p[1] - o.at[1]) < o.r + T.r)
      if (by) {
        Object.assign(t, { hit: s.tick, off: 0, up: 5, v: t.aside < by.aside - by.r * 0.6 ? -1 : 1 })
        say(s, 'boing', 2, p, 0.6)
        continue
      }
      if (r.kind !== 'wheel' || s.fall || s.held || t.over !== undefined || spared(s)) continue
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
  draw(me, sink, s) {
    const him: V3 = s.fall ? s.fall.him.at : add(s.ride.at, [0, 2.6, 0])
    pitStop(sink, PIT, me.stops > 0.3 ? 0.7 : Math.max(0, Math.min(1, 1 - (me.next - s.tick) / (T.every * 60) * pace(s))), me.stops > 0.3 ? me.stops : 0, him, s.tick / 60)
    for (const t of me.all) {
      if (!t.hit && t.off < 0.5 && t.up === undefined) lands(sink, t, T.v * (0.4 + 0.6 * pace(s)))
    }
  },
  // Each is a copy of its own, and so goes by itself while it is before him (draw/way.ts): as one drawing of all of them they were as long as the road, stayed, and one saw his cheese through them as through smoked glass.
  copies(me) {
    if (!me.all.length) return []
    const at = new Float32Array(me.all.length * 12)
    for (const [i, t] of me.all.entries()) {
      const { yaw } = locate(beside(t.d))!
      const f = within(turned(spot(t), yaw + (t.hit ? t.off * 0.2 : 0), t.up !== undefined ? t.off * t.v * POPS.turns : t.hit ? Math.min(1.2, Math.abs(t.off) * 0.2) : 0.05 * Math.sin(t.age * 0.2)), turned([0, 0, 0], 0, 0, (t.age * T.v) / 60 / T.r))
      // Its axle lies across the road.
      at.set([...[0, 1, 2].map((a) => f.o[a]! - f.z[a]! * 0.65), ...mul(f.x, 1.36), ...mul(f.z, 1.36), ...mul(f.y, -1.36)], i * 12)
    }
    return [{ prop: TYRE, at, n: me.all.length }]
  },
}
const TYRE: Prop = { id: 'heap.way.tyre', draw: (s) => stamp(s, partOf(tyre), WORLD), far: (s) => stamp(s, partOf(tyre, true), WORLD), plain: 24, seen: 150 }
/** Never down the middle: there is always a side on which it does not come. */
const sided = (aside: number): number => (Math.abs(aside) < T.side ? (Math.sign(aside) || 1) * T.side : aside)
const dark = hex(0x4c4159), warn = hex(0xffbd17)
/** Where it comes down next, and next after that: a dark spot on the road with a yellow rim, as wide as it is, that closes as it falls. */
function lands(sink: Sink, t: Rolls, v: number): void {
  const u = ((t.age / 60) % T.hop) / T.hop
  for (const [n, much] of [[1, 0.35 + 0.65 * u], [2, 0.35 * u]] as const) {
    const d = t.over !== undefined ? t.over - T.clears : t.d - v * T.hop * (n - u)
    if (d < T.foot || much < 0.05) continue
    disc(sink, d, t.aside, (0.62 + 0.2 * (1 - much)) * 1.25, 0.05, dark)
    if (n === 1) disc(sink, d, t.aside, 1.15 + 1.1 * (1 - u), 0.04, warn, 0.13)
    if (t.over !== undefined) break
  }
}
/** Flat on the road, or only its rim. */
function disc(sink: Sink, d: number, aside: number, r: number, up: number, colour: V3, rim = r): void {
  const n = 18
  const at = (a: number, q: number): V3 => {
    const w = (a / n) * 2 * Math.PI
    return beside(d + Math.cos(w) * q * 1.15, aside + Math.sin(w) * q, up + 0.06)
  }
  for (let i = 0; i < n; i++) sink.quad(at(i, r - rim), at(i, r), at(i + 1, r), at(i + 1, r - rim), [0, 1, 0], colour, STUFF.flat)
}
/** Its middle. */
function spot(t: Rolls): V3 {
  if (t.up !== undefined) return beside(t.d, t.aside, T.r + POPS.up * t.off - (POPS.g * t.off * t.off) / 2)
  // Over him: from where it was to as far behind him, higher than he is.
  if (t.over !== undefined) {
    const k = clamp((t.over + T.clears - t.d) / (2 * T.clears))
    return beside(t.d, t.aside, T.r + 4 * T.leaps * k * (1 - k))
  }
  const u = ((t.age / 60) % T.hop) / T.hop
  const fell = t.hit ? Math.max(0, Math.abs(t.off) - 2) : Math.max(0, t.off)
  return beside(t.d, t.aside + (t.hit ? Math.sign(t.v) * Math.abs(t.off) : t.off), T.r + 4 * T.high * u * (1 - u) - fell * 0.55)
}
export const rolling = (site: Site): void => site.actor(tyres)
/** One leans on him just now: to which side, 1 to his right; 0 none. */
export const leansOn = (s: State): number => { const on = (s.cast['heap.way.tyres'] as Me | undefined)?.on; return on && s.tick < on.till ? on.side : 0 }
export const tyresOf = (s: State): readonly Rolls[] => (s.cast['heap.way.tyres'] as Me | undefined)?.all ?? []

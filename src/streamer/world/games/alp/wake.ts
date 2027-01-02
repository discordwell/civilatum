import { add, along, atIn, ball, cross, mul, smooth, sub, tube, turned, unit, within, type RGB } from '../../../deadwatch/ending/mesh'
import { tower } from '../../hero/hats'
import { mouse } from '../../hero/mouse'
import { gives, UPRIGHT } from '../../hero/rolls'
import { drawWheel } from '../../hero/wheel'
import { spin } from '../../../roll/cheese'
import { clamp, wrap } from '../../ride/tuning'
import { say } from '../../ride/moments'
import type { HeroFrames } from '../../hero/props'
import type { Eye, Frame, Input, Shot, Sink, Spot, State, V3, Wheel, World } from '../../types'
import { ALP } from '../../alp/stuff'
import { bubble, cheese, foot, hubOf, lid, looks, pose, STEP, T, TALL, type Bed } from './bed'
import { watched } from './shots'
import type { First, Rules } from './state'

// The first minute. It is dark. In the cellar stands a long row of small round cheeses, and from each a mouse laughs at whoever comes along (user, 2027-01-02). One of them opens its eyes: he has slept sitting before his own (bed.ts says how he wakes, gets down
// and up on it). He rolls round, and stands in the aisle; at its other end a door is ajar. The first key moves him. Outside it is morning, and there the title stands for as long as one needs to read it. Whoever presses a key before that has him standing in the
// aisle at once.
//
// The cellar is that of the place `yard`, its light and its door too. Where he sleeps (`bed`, on the shelf; the way his cheese shows its face), where he stands then (`aisle`, the way to the door) and where he is out (`door`) is what the place says (`yard.bed` and so on). Without a cellar he sleeps where the map begins.

/** Until then he sleeps, whatever happens: a page that has still to make something ready lets him (cheese/alp/game.ts, NAP). */
export const EYES = T.eyes
/** Until he is out: the title stands for so long, and it is over. */
export const TITLE = 330
const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
const mix = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]
const ease = (t: number, from: number, to: number): number => smooth((t - from) / (to - from))

const spots = (w: World): { bed: Spot; aisle: Spot; door: V3; cellar: boolean } => {
  const at = (id: string): Spot | undefined => w.spots[`yard.${id}`] ?? w.spots[`alp.${id}`], [bed, aisle, door] = [at('bed'), at('aisle'), at('door')]
  if (bed && aisle && door) return { bed, aisle, door: door.at, cellar: true }
  const s = w.map.start
  return { bed: { at: s.at, yaw: s.yaw + Math.PI / 2 }, aisle: s, door: s.at, cellar: false }
}

export function begins(s: State, w: World): First {
  const { bed, cellar } = spots(w)
  Object.assign(s.ride, { at: bed.at, yaw: facesTo(bed.yaw), turn: UPRIGHT } satisfies Partial<Wheel>)
  s.held = HELD
  return { is: 'sleeps', since: s.tick, cellar }
}
const HELD = 'wakes'
/** His cheese shows its face that way: a wheel rolls along its x and shows its face along z. */
const facesTo = (yaw: number): number => yaw + Math.PI / 2
const plays = (i: Input): boolean => !!(i.drive || i.lean || i.jump || i.squeak)
/** The keys as the engine gets them. */
export function keys(f: First, s: State, i: Input): Input {
  // The engine gets nothing of it, and neither does `step`: so it is noted here.
  if (f.is === 'sleeps' && plays(i)) f.called = true
  return f.is === 'sleeps' ? {} : i
}

/** He is awake, and stands in the aisle. */
function stands(f: First, s: State, w: World): void {
  const { aisle } = spots(w)
  Object.assign(s.ride, { at: [aisle.at[0], w.solid.under(aisle.at[0], aisle.at[1] + 2, aisle.at[2])?.y ?? aisle.at[1], aisle.at[2]], yaw: aisle.yaw, v: 0, lean: 0, leanV: 0, air: 0 } satisfies Partial<Wheel>)
  s.safe = { at: s.ride.at, yaw: aisle.yaw }
  s.held = s.foot = s.act = null
  s.gear = { ...s.gear, head: 'helmet' }
  Object.assign(f, { is: 'stands', since: s.tick } satisfies Partial<First>)
}

export function step(r: Rules, s: State, w: World, i: Input): void {
  const f = r.first!, t = s.tick - f.since
  if (f.is === 'sleeps') return sleeps(f, s, w, t)
  if (i.drive) f.went = true
  if (Math.abs(i.lean ?? 0) > 0.35) f.leaned = true
  if (s.moments.some((m) => m.kind === 'jump' && m.tick > f.since)) f.jumped = true
  if (f.is === 'stands' && Math.abs(s.ride.v) > 0.4) Object.assign(f, { is: 'rolls', since: s.tick } satisfies Partial<First>)
  if (f.is === 'rolls') {
    const { aisle, door, cellar } = spots(w), go = [Math.cos(aisle.yaw), -Math.sin(aisle.yaw)] as const, past = (s.ride.at[0] - door[0]) * go[0] + (s.ride.at[2] - door[2]) * go[1]
    if (cellar ? past > 0 : t > 50) {
      Object.assign(f, { is: 'out', since: s.tick } satisfies Partial<First>)
      r.title = s.tick + 24
      // The one in the door has just rung, and how many there are one sees when that has gone.
      if (r.strap) r.strap = r.title + TITLE - 20
      say(s, 'out', 3, s.ride.at)
    }
  }
  // Long after that whoever has found out how he leans and jumps needs nobody any more.
  if (f.is === 'out' && t > TITLE && ((f.leaned && f.jumped) || t > 60 * 60)) r.first = null
}

const bedOf = (w: World): Bed => { const { bed, aisle } = spots(w); return { ...bed, floor: w.solid.under(aisle.at[0], aisle.at[1] + 0.6, aisle.at[2])?.y ?? bed.at[1] } }
/** Then he turns it on the spot and rolls round into the aisle. */
const TURNS = 0.3
function round(w: World, u: number): { at: V3; yaw: number; roll: number } {
  const { bed, aisle } = spots(w), a = cheese(bedOf(w), T.goes).at, c = aisle.at, yaw0 = facesTo(bed.yaw), go = [Math.cos(aisle.yaw), -Math.sin(aisle.yaw)] as const, b: V3 = [c[0] - go[0] * 0.5, c[1], c[2] - go[1] * 0.5]
  const on = (k: number): V3 => mix(mix(a, b, k), mix(b, c, k), k), k = smooth((u - TURNS) / (1 - TURNS)), p = on(k), n = on(Math.min(1, k + 0.03)), q = on(Math.max(0, k - 0.03)), goes = Math.atan2(q[2] - n[2], n[0] - q[0]), first = on(0.06), sets = Math.atan2(a[2] - first[2], first[0] - a[0])
  const yaw = yaw0 + wrap(sets - yaw0) * smooth(u / TURNS), way = yaw + wrap(goes - yaw) * smooth(k * 5)
  let long = 0
  for (let i = 1, last = a; i <= 12; i++) { const at = on((k * i) / 12); long += Math.hypot(at[0] - last[0], at[2] - last[2]); last = at }
  return { at: [p[0], w.solid.under(p[0], p[1] + 1, p[2])?.y ?? p[1], p[2]], yaw: way + wrap(aisle.yaw - way) * smooth((u - 0.86) / 0.14), roll: long }
}

function sleeps(f: First, s: State, w: World, t: number): void {
  if (f.called || t >= T.there) return stands(f, s, w)
  const bed = bedOf(w), ride = s.ride as Wheel
  s.held = HELD
  s.foot = s.act = null
  if (t >= T.goes) {
    const long = T.there - T.goes, p = round(w, (t - T.goes) / long), was = round(w, Math.max(0, (t - T.goes - 1) / long))
    return void Object.assign(ride, { at: p.at, yaw: p.yaw, turn: UPRIGHT + p.roll, v: (p.roll - was.roll) * 60, lean: 0 } satisfies Partial<Wheel>)
  }
  const { at, rolls } = cheese(bed, t)
  Object.assign(ride, { at, yaw: facesTo(bed.yaw), turn: UPRIGHT + rolls, v: 0, lean: 0, leanV: 0, air: 0 } satisfies Partial<Wheel>)
  if (t < T.stands) s.foot = foot(bed, t)
  const now = (tick: number): boolean => t === tick
  if (now(34) || now(92)) say(s, 'bed-breath', 1, at, 0.4)
  if (now(T.eyes - 5)) say(s, 'bed-pops', 1, at, 0.6)
  if (now(T.yawns + 6)) say(s, 'bed-yawns', 1, at, 0.6)
  if (now(T.lands + 14)) say(s, 'bed-calls', 1, foot(bed, t).o)
  if (t > T.walks && t < T.drops && (t - T.walks) % STEP === 0) say(s, 'knock', 1, at, 0.3, 'box')
  if (now(T.lands)) say(s, 'land', 1, foot(bed, t).o, 0.15, 'him')
  if (now(T.down)) say(s, 'land', 2, at, 0.6, 'cheese')
  if (now(T.lid)) say(s, 'lid', 2, at, 0.7)
  if (now(T.stands)) say(s, 'land', 2, at, 0.3, 'cheese')
}

// ---- what one sees

/** A bubble has the light of the door in it. */
const FILM: RGB = [0.66, 0.8, 0.9]
/** The bubble at his nose, or what it leaves. */
function blown(sink: Sink, head: Frame, shot: Shot, { r, burst }: { r: number; burst: number }): void {
  // Of a bubble one sees the rim and a light or two in it, and through the rest of it him.
  const o = atIn(head, [0.86 + r * 0.86, -0.18 - r * 0.1, 0]), k = Math.hypot(...head.x), z = unit(sub(shot.at, o)), x = unit(cross([0, 1, 0], z)), y = cross(z, x), on = (a: number, far: number): V3 => add(add(o, x, Math.cos(a) * far * k), y, Math.sin(a) * far * k)
  const bow = (from: number, to: number, far: number, half: number): void => { const n = Math.max(6, Math.round(Math.abs(to - from) * 6)); tube(sink, along(Array.from({ length: n + 1 }, (_, i) => on(from + ((to - from) * i) / n, far)), (u) => half * k * (0.55 + 0.45 * Math.sin(Math.PI * u)), z), { c: FILM, segs: 5, stuff: ALP.dew }) }
  if (burst < 0) {
    // (As one ring of the same strength all round it was pasted onto the picture: it is round because its far side, low on the right, is broad and its near one a hair.)
    for (let i = 0; i < 3; i++) bow((i - 0.1) * 2.1, (i + 1.1) * 2.1, r, 0.007)
    bow(-2.3, 0.75, r * 0.955, 0.034)
    bow(-1.7, 0.1, r * 0.87, 0.013)
    bow(1.8, 2.8, r * 0.72, 0.034)
    bow(3.05, 3.25, r * 0.74, 0.02)
  // Where it was there are drops, for a tenth of a second.
  } else for (let n = 0; n < 11; n++) ball(sink, { ...head, o: add(on((n / 11) * 2 * Math.PI, 0.46 + 0.05 * burst + 0.1 * (n % 3)), [0, 1, 0], -0.008 * burst * burst) }, [0.04, 0.04, 0.04], FILM, ALP.dew, 8)
}
/** He as he is, unless he is not on his cheese yet. True: it has drawn him. */
export function hero(f: First, sink: Sink, s: State, w: World, shot: Shot): boolean {
  const t = s.tick - f.since
  if (f.is !== 'sleeps' || t >= T.stands) return false
  const bed = bedOf(w), r = s.ride as Wheel, c = cheese(bed, t), hub = hubOf(bed, c), give = gives(s, r), frames: HeroFrames = {}
  drawWheel(sink, s, within({ ...hub, o: add(hub.o, [0, 1, 0], -give) }, spin(UPRIGHT + c.rolls)), r.radius, { at: c.at, up: [0, 1, 0], give })
  const on = foot(bed, t), top = mouse(sink, { ...s, foot: on, tall: TALL }, on, pose(t, s.tick), 1, shot, frames, undefined, (head) => lid(bed, t, head))
  tower(sink, s, top, frames.body)
  const air = bubble(t, s.tick)
  if (air && frames.head) blown(sink, frames.head, shot, air)
  return true
}

/** Round him on a bow, and never through him: from where it stood to where his own stands. */
function swings(at: V3, a: Eye, b: Eye, u: number): Eye {
  const polar = (e: Eye): readonly [number, number, number] => [Math.atan2(at[2] - e.at[2], e.at[0] - at[0]), Math.hypot(e.at[0] - at[0], e.at[2] - at[2]), e.at[1] - at[1]], [p, q] = [polar(a), polar(b)], turn = p[0] + wrap(q[0] - p[0]) * u, off = lerp(p[1], q[1], u) + 0.8 * Math.sin(Math.PI * u)
  return { ...b, at: [at[0] + Math.cos(turn) * off, at[1] + lerp(p[2], q[2], u), at[2] - Math.sin(turn) * off], aim: mix(a.aim, b.aim, u), wide: lerp(a.wide, b.wide, u), up: [0, 1, 0] }
}
export function eye(f: First, s: State, w: World, own: Eye, shape: number): Eye | null {
  if (f.is !== 'sleeps') return null
  const t = s.tick - f.since, a: Eye = { ...looks(bedOf(w), Math.min(t, T.goes), shape), up: [0, 1, 0] }
  return t < T.goes ? a : swings(s.ride.at, { ...own, ...a }, own, ease(t, T.goes, T.there))
}

/** How dark the picture is, 0 to 1: at first one sees nothing at all. */
export const dark = (r: Rules, s: State): number => (r.first?.is === 'sleeps' ? 1 - ease(s.tick - r.first.since, T.dark, T.light) : 0)
/** What to show him now, until he has done it once: nothing else is ever explained. */
export function asks(r: Rules, s: State): 'go' | 'lean' | 'jump' | null {
  const f = r.first, t = f ? s.tick - f.since : 0
  // (And nobody who only looks on.)
  if (!f || s.held || s.fall || r.struck?.held || watched(s)) return null
  if (f.is === 'stands') return t > 75 ? 'go' : null
  if (f.is !== 'out') return null
  // And whoever has stopped before the abyss with the stick still pushed forward (ride/onward.ts): he had taken that for the end of the game (a stranger, 2027-01-01).
  const gets = s.ride.kind === 'wheel' ? s.ride.gets?.is : undefined
  if (!f.leaned) return gets === 'stops' || gets === 'looks' || (t > 150 && t < 150 + 480) ? 'lean' : null
  return !f.jumped && t > 720 && t < 720 + 480 ? 'jump' : null
}

/** Out in the sun it goes up and back a little, so that all of it is before him: the yard, the clouds, the peaks; and comes back to him. He has the keys all the while. */
export function comesOut(r: Rules, s: State, own: Eye): Eye | null {
  const f = r.first
  if (f?.is !== 'out' || s.fall || s.rail) return null
  const t = s.tick - f.since, u = ease(t, 0, 110) * (1 - ease(t, 250, 380))
  if (u <= 0) return null
  const back = sub(own.at, own.aim), l = Math.hypot(back[0], back[2]) || 1
  // A little farther off, for the title stands over him; and the horizon stays where it is (ride/level.ts). It looks past him to the left, where the yard is open and the sun comes up: on his right the trough stands, and its planks had been a third of the picture.
  const at: V3 = [own.at[0] + (back[0] / l) * 1.4 * u, own.at[1] + 0.3 * u, own.at[2] + (back[2] / l) * 1.4 * u], [c, n] = [Math.cos(0.33 * u), Math.sin(0.33 * u)], x = own.aim[0] - at[0], z = own.aim[2] - at[2]
  return { ...own, at, aim: [at[0] + x * c + z * n, own.aim[1] + 0.3 * u, at[2] - x * n + z * c] }
}

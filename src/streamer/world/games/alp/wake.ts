import { add, ball, cross, hex, smooth, sub, turned, unit, within, type RGB } from '../../../deadwatch/ending/mesh'
import { gives, highSeen, turnSeen } from '../../hero/rolls'
import { drawWheel } from '../../hero/wheel'
import { himself } from '../../land/stage'
import { spin } from '../../../roll/cheese'
import { poise } from '../../ride/body'
import { clamp, wrap } from '../../ride/tuning'
import { wheelFrame } from '../../ride/turns'
import { say } from '../../ride/moments'
import type { Eye, Frame, Input, Shot, Sink, Spot, State, V3, Wheel, World } from '../../types'
import { ALP } from '../../alp/stuff'
import { watched } from './shots'
import type { First, Rules } from './state'

// The first minute. It is dark. A hundred cheeses stand there, and one of them opens its eyes: he has slept in the gap of his. He climbs up, stretches, puts his helmet on, rolls off the shelf, and stands in the aisle; at its other end a door is ajar. The first key moves him. Outside it is
// morning, and there the title stands for as long as one needs to read it. Whoever presses a key before that has him standing in the aisle at once.
//
// The cellar is that of the place `yard`, its light and its door too. Where he sleeps (`bed`, on the shelf; the way his cheese shows its face), where he stands then (`aisle`, the way to the door) and where he is out (`door`) is what the place says (`yard.bed` and so on). Without a cellar he sleeps where the map begins.

/** Ticks: the eyes open; the cheese waddles to the edge of its shelf; steps off it; is down; out of it he comes up behind it; stands on it and stretches; bends down for his helmet; has it; rolls round; and stands there. */
const T = { dark: 22, light: 92, eyes: 84, walks: 196, drops: 268, down: 288, up: 322, stands: 370, bows: 452, helmet: 494, goes: 532, there: 622 } as const
/** Metres from where it stood to where it comes down, and to the edge between the two; and a step of it takes so many ticks. */
const OUT = { all: 3.3, edge: 1.75 } as const, STEP = 18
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
  Object.assign(s.ride, { at: bed.at, yaw: facesTo(bed.yaw), turn: SLEEPS } satisfies Partial<Wheel>)
  s.held = HELD
  s.gear = { ...s.gear, head: 'bare' }
  return { is: 'sleeps', since: s.tick, cellar }
}
const HELD = 'wakes'
/** His cheese shows its face that way: a wheel rolls along its x and shows its face along z. */
const facesTo = (yaw: number): number => yaw + Math.PI / 2
/** So far it has turned for the ride when he begins. For whoever looks the gap is straight down as long as he sleeps in it, and the cheese stands on its two ends; what is missing between the two it turns as he rolls round into the aisle. (It had stood as high
 * as a whole one, a hand over the stones, and as he got up the gap was at its side all at once: an art director, 2027-01-01.) */
const SLEEPS = 1.72
/** So much lower its top is then. */
const low = (r: Wheel): number => 1 - highSeen(r)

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
  delete (s.ride as Wheel).body?.less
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

/** Where it stands while he is in it, and how far it leans over to one side: it goes as somebody goes who wears a cheese. */
function waddles(w: World, t: number): { at: V3; tips: number } {
  const { bed } = spots(w), out: V3 = [Math.cos(bed.yaw), 0, -Math.sin(bed.yaw)], n = (T.drops - T.walks) / STEP, k = clamp((t - T.walks) / STEP, 0, n), i = Math.min(n - 1, Math.floor(k)), u = k - i
  const far = t < T.walks ? 0 : t < T.drops ? (OUT.edge * (i + smooth((u - 0.2) / 0.6))) / n : OUT.edge + (OUT.all - OUT.edge) * clamp((t - T.drops) / (T.down - T.drops)), hop = t >= T.walks && t < T.drops ? 0.07 * Math.sin(Math.PI * u) : 0
  const x = bed.at[0] + out[0] * far, z = bed.at[2] + out[2] * far, floor = w.solid.under(bed.at[0] + out[0] * OUT.all, bed.at[1] + 0.6, bed.at[2] + out[2] * OUT.all)?.y ?? bed.at[1], d = clamp((t - T.drops) / (T.down - T.drops)), high = 0.5 * 4 * d * (1 - d)
  const back = t > T.down ? 0.16 * Math.abs(Math.sin((t - T.down) * 0.2)) * Math.exp(-(t - T.down) / 9) : 0
  return { at: [x, bed.at[1] + (floor - bed.at[1]) * d * d + high + hop + back, z], tips: t < T.walks || t > T.drops ? 0.13 * Math.sin((t - T.down) * 0.24) * (t > T.down ? Math.exp(-(t - T.down) / 13) : 0) : (i % 2 ? 1 : -1) * 0.13 * Math.sin(Math.PI * u) }
}
/** Then he turns it on the spot and rolls round into the aisle. */
const TURNS = 0.3
function round(w: World, u: number): { at: V3; yaw: number; roll: number } {
  const { bed, aisle } = spots(w), a = waddles(w, T.up).at, c = aisle.at, yaw0 = facesTo(bed.yaw), go = [Math.cos(aisle.yaw), -Math.sin(aisle.yaw)] as const, b: V3 = [c[0] - go[0] * 0.5, c[1], c[2] - go[1] * 0.5]
  const on = (k: number): V3 => mix(mix(a, b, k), mix(b, c, k), k), k = smooth((u - TURNS) / (1 - TURNS)), p = on(k), n = on(Math.min(1, k + 0.03)), q = on(Math.max(0, k - 0.03)), goes = Math.atan2(q[2] - n[2], n[0] - q[0]), first = on(0.06), sets = Math.atan2(a[2] - first[2], first[0] - a[0])
  const yaw = yaw0 + wrap(sets - yaw0) * smooth(u / TURNS), way = yaw + wrap(goes - yaw) * smooth(k * 5)
  let long = 0
  for (let i = 1, last = a; i <= 12; i++) { const at = on((k * i) / 12); long += Math.hypot(at[0] - last[0], at[2] - last[2]); last = at }
  return { at: [p[0], w.solid.under(p[0], p[1] + 1, p[2])?.y ?? p[1], p[2]], yaw: way + wrap(aisle.yaw - way) * smooth((u - 0.86) / 0.14), roll: long }
}

function sleeps(f: First, s: State, w: World, t: number): void {
  if (f.called || t >= T.there) return stands(f, s, w)
  const { bed } = spots(w), ride = s.ride as Wheel, back: V3 = [-Math.cos(bed.yaw), 0, Math.sin(bed.yaw)]
  s.held = HELD
  const act = (kind: string, tick: number): void => { if (s.act?.kind !== kind) s.act = { kind, tick } }
  if (t >= T.goes) {
    s.act = s.foot = null
    const long = T.there - T.goes, p = round(w, (t - T.goes) / long), was = round(w, Math.max(0, (t - T.goes - 1) / long))
    poise(ride).less = SLEEPS * (1 - smooth((t - T.goes) / long))
    return void Object.assign(ride, { at: p.at, yaw: p.yaw, turn: SLEEPS + p.roll, v: (p.roll - was.roll) * 60, lean: 0 } satisfies Partial<Wheel>)
  }
  const { at, tips } = waddles(w, t)
  Object.assign(ride, { at, yaw: facesTo(bed.yaw), turn: SLEEPS + tips, v: 0, lean: 0, leanV: 0, air: 0 } satisfies Partial<Wheel>)
  poise(ride).less = SLEEPS
  const top: V3 = [at[0], at[1] + 2 - low(ride), at[2]]
  if (t > T.walks && t < T.drops && (t - T.walks) % STEP === 0) say(s, 'knock', 1, at, 0.3, 'box')
  if (t === T.down) say(s, 'land', 2, at, 0.6, 'cheese')
  if (t < T.up) s.foot = s.act = null
  else if (t < T.stands) {
    // Behind his cheese two ears come up, then all of him: he climbs.
    const u = ease(t, T.up, T.stands), hop = Math.sin(Math.PI * clamp((t - T.stands + 16) / 16)) * 0.25
    s.foot = turned([top[0] + back[0] * 0.95 * (1 - u), top[1] - 2.3 * (1 - u) + hop, top[2] + back[2] * 0.95 * (1 - u)], bed.yaw)
    if (u < 0.86) act('climb', s.tick)
    else s.act = null
  } else {
    s.foot = null
    if (t < T.bows - 2) act('yawn', T.stands + f.since - 6)
    else if (t >= T.bows) act('bow', T.bows + f.since)
    if (t === T.helmet) { s.gear = { ...s.gear, head: 'helmet' }; say(s, 'lid', 2, at, 0.7) }
  }
}

// ---- what one sees

const GAP: RGB = [0.035, 0.022, 0.015], WHITE: RGB = [0.8, 0.77, 0.7], IRIS = hex(0x5b3216), LID: RGB = [0.42, 0.25, 0.13]
/** In the gap it is dark, and two eyes: shut, then open, and they look to one side, to the other, and at you. */
function eyes(sink: Sink, s: State, hub: Frame, shot: Shot, t: number): void {
  // The dark lies in the gap like a slice of cake: its middle is straight down at a whole turn (types.ts `turn`).
  const f: Frame = { ...hub }, a0 = -Math.PI / 2, half = 0.58
  for (const k of [-1, 1]) for (let i = 0; i < 6; i++) {
    const p = (u: number): V3 => { const a = a0 - half + (2 * half * u) / 6; return [f.o[0] + (f.x[0] * Math.cos(a) + f.y[0] * Math.sin(a)) * 0.93 + f.z[0] * k * 0.16, f.o[1] + (f.x[1] * Math.cos(a) + f.y[1] * Math.sin(a)) * 0.93 + f.z[1] * k * 0.16, f.o[2] + (f.x[2] * Math.cos(a) + f.y[2] * Math.sin(a)) * 0.93 + f.z[2] * k * 0.16] }
    const o: V3 = [f.o[0] + f.z[0] * k * 0.16, f.o[1] + f.z[1] * k * 0.16, f.o[2] + f.z[2] * k * 0.16], n: V3 = [f.z[0] * k, f.z[1] * k, f.z[2] * k]
    if (k > 0) sink.quad(o, p(i), p(i + 1), o, n, GAP, ALP.skin)
    else sink.quad(o, p(i + 1), p(i), o, n, GAP, ALP.skin)
  }
  const goes = ease(t, T.up - 14, T.up)
  if (goes >= 1) return
  const mid: V3 = [f.o[0] - f.y[0] * 0.6, f.o[1] - f.y[1] * 0.6, f.o[2] - f.y[2] * 0.6], z = unit(sub(shot.at, mid)), x = unit(cross([0, 1, 0], z)), y = cross(z, x)
  // Slowly, and a blink; and once more, for that was too early.
  const open = Math.max(0.0, ease(t, T.eyes, T.eyes + 26) * 0.55 + ease(t, T.eyes + 42, T.eyes + 54) * 0.45 - pulse(t, T.eyes + 32, 7) - pulse(t, T.eyes + 104, 6) - 1.1 * pulse(t, T.drops + 4, 34)) * (1 - goes)
  const looks = -0.34 * (ease(t, T.eyes + 58, T.eyes + 64) - ease(t, T.eyes + 78, T.eyes + 84)) + 0.34 * (ease(t, T.eyes + 80, T.eyes + 86) - ease(t, T.eyes + 98, T.eyes + 104))
  for (const k of [-1, 1]) {
    const o: V3 = [0, 1, 2].map((i) => mid[i]! + x[i]! * k * 0.17 + z[i]! * 0.13) as unknown as V3, r = 0.125
    const at = (a: number, b: number, c: number): V3 => [0, 1, 2].map((i) => o[i]! + x[i]! * a + y[i]! * b + z[i]! * c) as unknown as V3
    if (t < T.eyes) continue
    ball(sink, { o, x, y, z }, [r, r * 1.12, r], WHITE, ALP.eye, 18)
    ball(sink, { o: at(Math.sin(looks) * r * 0.62, 0.004, Math.cos(looks) * r * 0.55), x, y, z }, [r * 0.62, r * 0.68, r * 0.55], IRIS, ALP.eye, 14)
    ball(sink, { o: at(Math.sin(looks) * r * 0.78, 0.004, Math.cos(looks) * r * 0.78), x, y, z }, [r * 0.38, r * 0.42, r * 0.4], [0.02, 0.015, 0.015], ALP.eye, 12)
    // Lids, from above and a little from below: half a shell each, whose top comes down over the eye.
    for (const side of [1, -1]) {
      const shut = 1 - open, a = side > 0 ? lerp(-0.42, 1.24, shut) : lerp(-0.5, 0.62, shut), up = (k: number, l: number): V3 => [0, 1, 2].map((i) => y[i]! * side * k + z[i]! * l) as unknown as V3
      ball(sink, { o, x, y: up(Math.cos(a), Math.sin(a)), z: up(-Math.sin(a), Math.cos(a)) }, [r * 1.13, r * 1.25, r * 1.13], LID, ALP.fur, 14, 0, 0.5)
    }
  }
}
const pulse = (t: number, at: number, long: number): number => (t > at && t < at + long ? Math.sin((Math.PI * (t - at)) / long) : 0)

/** He as he is, unless he is still in his cheese or only half on it. True: it has drawn him. */
export function hero(f: First, sink: Sink, s: State, w: World, shot: Shot): boolean {
  if (f.is !== 'sleeps') return false
  const t = s.tick - f.since, r = s.ride as Wheel
  if (t >= T.stands) return false
  const give = gives(s, r), stands = wheelFrame(s, r), hub = within({ ...stands, o: add(stands.o, [0, 1, 0], -low(r) - give) }, spin(turnSeen(r)))
  drawWheel(sink, s, hub, r.radius, { at: r.at, up: [0, 1, 0], give })
  if (t < T.up) eyes(sink, s, hub, shot, t)
  else himself(sink, w, s, shot, 'alp')
  return true
}

/** An eye beside something: so far round from the way it faces, in radians, so far off and so high; what it looks at, from its foot; and how wide. */
interface From { round: number; off: number; up: number; at: V3; wide: number }
const from = ({ at, yaw }: Spot, f: From): Eye => ({ at: [at[0] + Math.cos(yaw + f.round) * f.off, at[1] + f.up, at[2] - Math.sin(yaw + f.round) * f.off], aim: [at[0] + Math.cos(yaw) * f.at[0] + Math.sin(yaw) * f.at[2], at[1] + f.at[1], at[2] - Math.sin(yaw) * f.at[0] + Math.cos(yaw) * f.at[2]], up: [0, 1, 0], wide: f.wide })
const between = (a: From, b: From, u: number): From => ({ round: lerp(a.round, b.round, u), off: lerp(a.off, b.off, u), up: lerp(a.up, b.up, u), at: mix(a.at, b.at, u), wide: lerp(a.wide, b.wide, u) })
/** Along the shelf, and nearer and nearer to one of them; then up to where he is; then all of him. */
const ROW: From = { round: 0.62, off: 7.6, up: 1.7, at: [0, 1.35, 1.5], wide: 0.74 }, NIGH: From = { round: 0.2, off: 4.3, up: 1.05, at: [0, 1.0, 0.35], wide: 0.6 }, DOWN: From = { round: 0.42, off: 5.6, up: 1.0, at: [0, 1.15, 0.2], wide: 0.66 }, HIM: From = { round: 0.36, off: 6, up: 1.7, at: [0, 2.35, 0.5], wide: 0.82 }
/** Upright there is no room beside him, and more over him. */
const upright = (f: From, shape: number): From => (shape > 1.2 ? f : { ...f, off: f.off * 1.25, wide: f.wide * 1.25, at: [f.at[0], f.at[1], f.at[2] * 0.25] })

/** Round him on a bow, and never through him: from where it stood to where his own stands. */
function swings(at: V3, a: Eye, b: Eye, u: number): Eye {
  const polar = (e: Eye): readonly [number, number, number] => [Math.atan2(at[2] - e.at[2], e.at[0] - at[0]), Math.hypot(e.at[0] - at[0], e.at[2] - at[2]), e.at[1] - at[1]], [p, q] = [polar(a), polar(b)], turn = p[0] + wrap(q[0] - p[0]) * u, off = lerp(p[1], q[1], u) + 0.8 * Math.sin(Math.PI * u)
  return { ...b, at: [at[0] + Math.cos(turn) * off, at[1] + lerp(p[2], q[2], u), at[2] - Math.sin(turn) * off], aim: mix(a.aim, b.aim, u), wide: lerp(a.wide, b.wide, u), up: [0, 1, 0] }
}
export function eye(f: First, s: State, w: World, own: Eye, shape: number): Eye | null {
  if (f.is !== 'sleeps') return null
  const { bed } = spots(w), t = s.tick - f.since, here = waddles(w, t).at, down = ease(t, T.drops - 6, T.down + 14)
  // It stays where it is while the cheese comes towards it, and gives way as it comes down.
  const stands: Spot = { at: [lerp(bed.at[0], here[0], 0.35 + 0.65 * down), lerp(bed.at[1], here[1], down), lerp(bed.at[2], here[2], 0.35 + 0.65 * down)], yaw: bed.yaw }
  const near = between(upright(ROW, shape), upright(NIGH, shape), ease(t, 0, T.eyes + 40)), a = from(stands, between(between(near, upright(DOWN, shape), ease(t, T.walks + 20, T.down + 10)), upright(HIM, shape), ease(t, T.up - 10, T.stands + 10)))
  return t < T.goes ? a : swings(s.ride.at, { ...own, ...from({ ...stands, at: s.ride.at }, upright(HIM, shape)) }, own, ease(t, T.goes, T.there))
}

/** How dark the picture is, 0 to 1: at first one sees nothing at all. */
export const dark = (r: Rules, s: State): number => (r.first?.is === 'sleeps' ? 1 - ease(s.tick - r.first.since, T.dark, T.light) : 0)
/** What to show him now, until he has done it once: nothing else is ever explained. */
export function asks(r: Rules, s: State): 'go' | 'lean' | 'jump' | null {
  const f = r.first, t = f ? s.tick - f.since : 0
  // (And nobody who only looks on.)
  if (!f || s.held || s.fall || r.struck?.held || watched(r, s)) return null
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

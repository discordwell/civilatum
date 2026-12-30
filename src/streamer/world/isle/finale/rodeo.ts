import { add, clamp, lerp, mix3, smooth } from '../../../deadwatch/ending/mesh'
import { LATER } from '../../ride/fall'
import { say } from '../../ride/moments'
import { balance } from '../../ride/wheel'
import { leaning, spun, toQuat } from '../../ride/turns'
import { LEAN, wrap } from '../../ride/tuning'
import type { State, V3, Wheel, World } from '../../types'
import { deckFrame, onDeck, type Deck } from '../cursor/deck'
import { secs, type Cursor } from '../cursor/state'
import { inEnd, sets, SIZE } from './climb'
import { at, LEDGE, LEFT, LOOK, uvw } from './plan'
import { FINALE, to, type Finale } from './state'

// He is on its back. It is startled, tears itself out of the window, and bolts: down the mountain, round over the island and back again. He keeps upright on it as he does on any
// ground (ride/wheel.ts, `balance`), and what it does throws him to one side, as a slope across would. Whoever is thrown off comes down on the top of the window, and the next
// time it takes less.

/** Seconds: it does not know yet what that is; it tears itself out. */
const BEGINS = { still: 0.75, tears: 0.5 }
/** How long it lasts the first time, and after each time he has been thrown off; and how hard it throws him then. */
const LONG = [15, 10, 8, 7] as const, HARD = [9.2, 7.2, 5.4, 3.6] as const
/** So much of it goes on pulling past the point at which he goes over; and so often he is thrown off at most. */
const PAST = 0.3, GIVEN = 4
const nth = <T>(list: readonly T[], i: number): T => list[Math.min(i, list.length - 1)]!

/** Past these points it flies, once it is out: x, metres over whatever is there, z. The first time round over the ring road, after that close about the mountain. */
const FAR: readonly V3[] = [[96, 60, 26], [146, 30, 72], [128, 13, 128], [36, 12, 168], [-66, 11, 154], [-140, 13, 92], [-158, 26, 4], [-116, 52, -76], [-44, 60, -96]]
const NEAR: readonly V3[] = [[108, 56, -34], [96, 40, -104], [22, 38, -146], [-66, 40, -124], [-104, 52, -58], [-52, 60, -88]]
/** There it hangs in the end: before the window, where nothing is written on the glass, and points into it. */
export const HANGS = { u: -36, v: -9, w: 22, yaw: -Math.PI / 2 + 0.42, pitch: 0.2 } as const
export const hangs = (): Deck => ({ at: at(HANGS.u, HANGS.v, HANGS.w), yaw: HANGS.yaw, pitch: HANGS.pitch, roll: 0, size: SIZE, press: 0 })

const paths = new WeakMap<World, [V3[], V3[]]>()
function pathOf(w: World, n: number): V3[] {
  let both = paths.get(w)
  if (!both) paths.set(w, (both = [laid(w, FAR), laid(w, NEAR)]))
  return both[n ? 1 : 0]
}
const START: V3 = at(-LOOK.wide / 2 - 16, LEDGE.v + 2, LEDGE.w)
/** A soft line through them, so many metres over whatever stands there. */
function laid(w: World, points: readonly V3[]): V3[] {
  const all: V3[] = [START, ...points.map(([x, y, z]): V3 => [x, (w.solid.under(x, 300, z)?.y ?? 0) + y, z]), hangs().at]
  const get = (i: number): V3 => all[clamp(i, 0, all.length - 1)]!
  const out: V3[] = []
  for (let i = 0; i + 1 < all.length; i++) for (let k = 0; k < 12; k++) {
    const t = k / 12, [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)]
    out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j]! + (c[j]! - a[j]!) * t + (2 * a[j]! - 5 * b[j]! + 4 * c[j]! - d[j]!) * t * t + (3 * b[j]! - a[j]! - 3 * c[j]! + d[j]!) * t * t * t)) as unknown as V3)
  }
  out.push(all.at(-1)!)
  // Nothing stands in its way.
  const low = out.map(([x, y, z], i) => (i > 14 && i < out.length - 14 ? Math.max(y, ...[-7, 0, 7].flatMap((a) => [-7, 0, 7].map((b) => (w.solid.under(x + a, 300, z + b)?.y ?? 0) + 6))) : y))
  // It ends exactly where it hangs then.
  return out.map(([x, y, z], i) => i < 3 || i > out.length - 4 ? [x, y, z] : [x, [-3, -2, -1, 0, 1, 2, 3].reduce((sum, k) => sum + Math.max(low[clamp(i + k, 0, low.length - 1)]!, 0), 0) / 7, z])
}
const along = (p: readonly V3[], u: number): V3 => {
  const k = clamp(u) * (p.length - 1), i = Math.min(p.length - 2, Math.floor(k))
  return mix3(p[i]!, p[i + 1]!, k - i)
}

/** What it does to get him off: from when to when, in seconds from the end backwards, and to which side; it leans into it a moment before. Round 9.5 it goes over once, all the way: there one only holds on. */
interface Jerk { from: number; to: number; side: 1 | -1; much: number }
const JERKS: readonly Jerk[] = [
  { from: 13.5, to: 11.8, side: 1, much: 1 }, { from: 11.3, to: 9.6, side: -1, much: 1 },
  { from: 7.6, to: 6.2, side: 1, much: 1.05 }, { from: 5.9, to: 4.5, side: -1, much: 1.05 }, { from: 4.1, to: 2.2, side: 1, much: 1.1 },
]
const OVER = { from: 9.1, to: 8 }
const EASE = 0.28
/** What throws him now, -1 to 1, to his right; `left`: seconds to go. */
const thrownBy = (left: number): number => JERKS.reduce((sum, { from, to: end, side, much }) => sum + side * much * smooth((from - left) / EASE) * smooth((left - end) / EASE), 0)

/** How much of its way is behind it: off like a shot, and slower and slower in the end. */
const SOON = 0.06, LATE = 0.28, FAST = 1 / (1 - (SOON + LATE) / 2)
const gone = (u: number): number => (u < SOON ? (FAST * u * u) / (2 * SOON) : u < 1 - LATE ? FAST * (u - SOON / 2) : 1 - (FAST * (1 - u) ** 2) / (2 * LATE))

/** How the arrow lies `t` seconds after he has got onto it. */
function pose(me: Finale, s: State, w: World, t: number): Deck {
  const from = inEnd({ ...me, stuck: 0 }, s)
  if (t < BEGINS.still) return { ...from, roll: Math.sin(t * 70) * 0.02 * smooth(t / BEGINS.still) }
  const out = (t - BEGINS.still) / BEGINS.tears
  const long = nth(LONG, me.thrown), path = pathOf(w, me.thrown), start: V3 = [from.at[0] + (START[0] - from.at[0]), START[1], START[2]]
  // Tail first out of it, and round.
  if (out < 1) {
    const k = smooth(out)
    return { ...from, at: mix3(from.at, start, k), yaw: from.yaw + Math.PI * 0.86 * smooth((out - 0.35) / 0.65), pitch: 0.25 * Math.sin(out * Math.PI), roll: -0.3 * k }
  }
  const r = t - BEGINS.still - BEGINS.tears, left = long - r
  const u = r / long, k = gone(u)
  const here = along(path, k), next = along(path, Math.min(1, k + 0.012)), d: V3 = [next[0] - here[0], next[1] - here[1], next[2] - here[2]]
  const flat = Math.hypot(d[0], d[2]), end = hangs(), u1 = smooth((u - 0.86) / 0.14), tug = thrownBy(left)
  const heading = flat > 0.02 ? Math.atan2(-d[2], d[0]) : end.yaw
  const turns = left < OVER.from && left > OVER.to ? smooth((OVER.from - left) / (OVER.from - OVER.to)) * 2 * Math.PI : 0
  return {
    at: here, size: SIZE, press: 0,
    yaw: heading + wrap(end.yaw - heading) * u1 + tug * 0.22 * Math.sin(r * 2),
    pitch: lerp(clamp(Math.atan2(d[1], flat || 1), -0.7, 0.7), end.pitch, u1) + Math.abs(tug) * 0.07 * Math.sin(r * 21),
    // Into a bend to the left it leans to the left, and he is thrown to the right.
    roll: -tug * 0.62 + turns + tug * 0.06 * Math.sin(r * 27),
  }
}

/** He stands on it, and it is it that moves: his wheel only where that is. `ahead` as he looks. */
export function rides(s: State, d: Deck, yaw: number, v: number, ahead = 0, right = 0): void {
  const r = s.ride as Wheel
  Object.assign(r, { at: onDeck(d, ahead, right), yaw, up: deckFrame(d).y, v, vy: 0, side: 0, air: 0, wait: null, late: null, stuck: 0, lip: 0, wet: 0 })
}

/** His weight goes over to where the key says, as on the ground (ride/wheel.ts). */
export const shifts = (r: Wheel, lean: number): void => void (r.shift += (lean - r.shift) * (1 - Math.exp(-1 / (60 * LEAN.shift))))

export function boards(me: Finale, s: State): void {
  s.fall = s.rail = null
  s.held = FINALE
  s.act = null
  Object.assign(s.ride, { lean: (s.ride as Wheel).lean * 0.4, leanV: 0, trouble: 0, danger: 0, help: 60 })
  me.way = { from: s.ride.at, to: s.ride.at, long: 0.5 }
  me.waves = []
  me.moved = false
  to(me, s, 'rodeo')
  say(s, 'tk', 2, s.ride.at)
}

export function stepRodeo(me: Finale, c: Cursor, s: State, w: World): void {
  const t = secs(s, me.tick), d = pose(me, s, w, t), r = s.ride as Wheel, begins = BEGINS.still + BEGINS.tears
  c.hand!.deck = d
  c.at = d.at
  me.near = uvw(d.at)
  const long = nth(LONG, me.thrown), left = long - (t - begins)
  // He comes along it to its middle; and as it bolts he turns to where it goes.
  const on = smooth(t / me.way!.long), stands = deckFrame(d)
  const turned = smooth((t - BEGINS.still) / 0.45), yaw = wrap(LEFT + wrap(d.yaw - LEFT) * turned)
  const from = me.way!.from, off: V3 = [from[0] - stands.o[0], from[1] - stands.o[1], from[2] - stands.o[2]]
  const a = off[0] * stands.x[0] + off[2] * stands.x[2], b = off[0] * stands.z[0] + off[2] * stands.z[2]
  const lean = r.lean
  rides(s, d, yaw, t < 0.5 ? 5 * (1 - on) : 0.6, t < 0.6 ? a * (1 - on) : 0, (t < 0.6 ? b * (1 - on) : 0) + (on >= 1 ? clamp(lean, -1, 1) * 1.1 : 0))
  r.turn += t < 0.5 ? 0.09 * (1 - on) : -0.012 * (1 + Math.abs(r.lean) * 3)
  if (s.tick - me.tick === Math.round(BEGINS.still * 60)) {
    say(s, 'cork', 3, d.at, 1)
    say(s, 'bolts', 5, d.at, 1)
    s.act = { kind: 'fly', tick: s.tick }
    me.hats.push(...s.hats)
    Object.assign(s, { hats: [], sway: [], swayV: [] })
  }
  if (s.tick - me.tick === Math.round((BEGINS.still + 0.9) * 60)) s.act = null
  if (t < begins) return
  const pull = thrownBy(left), rolls = left < OVER.from + 0.2 && left > OVER.to - 0.3
  me.tug = pull
  me.moved ||= s.input.lean !== 0
  me.left = left
  if (JERKS.some((j) => Math.round(j.from * 60) === Math.round(left * 60))) say(s, 'swerves', 2, d.at, 1)
  if (Math.round(OVER.from * 60) === Math.round(left * 60) && long > OVER.from) say(s, 'rolls', 3, d.at, 1)
  // As on the ground at eight metres a second, on a slope that falls away to the side on which it throws him.
  r.v = 8
  r.crouch = s.input.jump ? Math.min(1, r.crouch + 0.05) : r.crouch * 0.85
  shifts(r, s.input.lean)
  // On the ground whoever lets go finds his feet. Not here: as long as it throws him somebody has to do something about it.
  const keys = { ...s.input, lean: s.input.lean || (Math.abs(pull) > 0.25 ? 0.11 : 0) }
  const cross = rolls ? 0 : (-pull * nth(HARD, me.thrown) * (1 - 0.2 * r.crouch)) / 7.5
  const lost = !rolls && balance(w, s, r, keys, { y: 0, slope: 0, cross, floor: 'plate', lip: 0, hollow: 0 }, 0)
  // And past the point at which he goes over it pulls all the same.
  if (!rolls) r.leanV += (pull * nth(HARD, me.thrown) * PAST) / 60
  else Object.assign(r, { lean: r.lean * 0.9, leanV: 0 })
  r.v = 0.6
  // Whoever has been thrown off that often stays on, whatever he holds down.
  r.help = me.thrown >= GIVEN ? 2 : Math.max(0, r.help - 1)
  if (lost) return loses(me, s, d)
  if (left > 0) return
  Object.assign(r, { danger: 0, trouble: 0 })
  me.tug = 0
  me.moved = false
  to(me, s, 'gives')
  say(s, 'givesUp', 3, d.at, 1)
}

// ---- off it

/** So long he flies back to the window, to a free place between the knobs. */
const FLIES = 1.9, BACK_AT = at(-32.8, LEDGE.v, LEDGE.w)
function loses(me: Finale, s: State, d: Deck): void {
  me.thrown++
  me.tug = 0
  const r = s.ride as Wheel, from = add(d.at, deckFrame(d).y, 2.2)
  me.way = { from, to: BACK_AT, long: FLIES }
  s.fall = null
  Object.assign(r, { danger: 0, trouble: 0 })
  say(s, 'thrown', 4, d.at)
  say(s, 'shot', 4, d.at, 1)
  flying(me, s, 0)
  to(me, s, 'thrown')
}
function flying(me: Finale, s: State, t: number): void {
  const { from, to: end, long } = me.way!, u = clamp(t / long), high = 26 + Math.max(0, end[1] - from[1]) * 0.5
  const p = (k: number): V3 => [lerp(from[0], end[0], k), lerp(from[1], end[1] + 2.2, k) + 4 * high * k * (1 - k), lerp(from[2], end[2], k)]
  const yaw = LEFT, him = p(u), it = p(Math.max(0, u - 0.05)), lands = smooth((u - 0.86) / 0.14)
  const spin = (by: number) => spun(toQuat(leaning(yaw, 0)), [0, 0, -1], by * (1 - lands))
  s.fall = {
    kind: 'thrown', tick: s.tick - 30, him: { at: him, q: spin(t * 7), v: [0, 0, 0], w: [0, 0, 0] }, thing: { at: add(it, [0, -1.4, 0]), q: spin(t * 11), v: [0, 0, 0], w: [0, 0, 0] },
    still: LATER, up: LATER, heave: LATER, on: LATER, alone: { yaw, lean: 0, turn: t * 9, v: 0, coin: LATER }, from: { at: from, yaw }, wet: false,
  }
  s.ride.at = [him[0], him[1] - 0.6, him[2]]
}
/** Back on the top of the window: and it means him again. */
export function stepThrown(me: Finale, c: Cursor, s: State): void {
  const t = secs(s, me.tick), { long } = me.way!
  flying(me, s, t)
  me.near = uvw(s.ride.at)
  // It goes back to where it came from, and gets stuck there a second time: it has learned nothing.
  c.hand!.deck = null
  c.at = at(-LOOK.wide / 2 - 40, LEDGE.v + 9, LEDGE.w)
  if (t < long) return
  sets(s, add(BACK_AT, [0, 0.9, 0]), LEFT, 1)
  puts(me, s)
  me.stuck = 0
  me.swats = 4
  to(me, s, 'climb')
  say(s, 'land', 3, s.ride.at, 1)
}
/** All his hats are on his head again. */
export function puts(me: Finale, s: State, most = 99): boolean {
  const all = me.hats
  for (let i = 0; i < most && all.length; i++) {
    const hat = all.shift()!
    s.hats.push(hat)
    s.sway.push([0, 0])
    s.swayV.push([0, 0])
    if (most < 9) say(s, 'plop', 2, s.ride.at, 1, hat)
  }
  return !all.length
}

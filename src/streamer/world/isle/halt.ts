import { bodiesNear } from '../ride/bodies'
import { touching } from '../ride/ground'
import { clamp, DT, wrap } from '../ride/tuning'
import { waterAt } from '../ride/water'
import type { State, V3, Wheel, World } from '../types'

// The bus pulls up at the stop. Whoever was nine to eighteen metres from where somebody wanted to be stood still there, and she went the rest on foot: on an upright phone one of the two was always as small as a thumb, or
// out of the picture (2026-12-31). So for the last metres the road has him: with her still on top he rolls in a bend to a mark beside her place and stops alongside, the round side of his cheese to whoever looks; from there
// she hops right into it, and the two of them are one picture (eyes.ts). Nobody falls on the way, and no hill is too steep for it.

/** Ticks for which he stops where he has brought somebody: one sees her get into her chair. */
export const HALT = 240
/** After so many of them one looks at whoever waits for him next, if there is somebody (next.ts), and until so many after he has his keys again. */
export const ONWARD = 176, STAYS = 66
/** And then the keys are his again sooner: so many ticks after one has seen that one. */
export const SEEN = 24
/** `State.held` while he pulls up. */
export const PULLS_UP = 'stop'
/** The bend to where he will stand: its points, one about every half metre; how far along it he is, in metres, and how fast; how long it is, and since when. */
export interface Mark { way: V3[]; long: number; gone: number; v: number; tick: number }
export const markOf = ({ way }: Mark): V3 => way.at(-1)!

/** Metres from her place to his mark, besides how far that reaches; beside whoever is smaller than so many metres so many more for each that he lacks, for he has to be nearer to whoever looks to be as large in the picture;
 * and how far round it from where he comes, in radians. */
const BESIDE = [1.7, 2.4, 3.3], SMALL = { than: 2.1, more: 2.6 }, ROUND = [0, 0.35, -0.35, 0.7, -0.7, 1.05, -1.05, 1.45, -1.45, 1.9, -1.9, 2.4, -2.4, 2.9]
/** So fast he comes in, in metres a second, and so hard he brakes, in metres a second and second; and a bend longer than so many metres is none. */
const FAST = [4.5, 8.4] as const, SPEEDS = 5, BRAKES = 6, LONG = 24
/** What is open on one side only (a carton) he stands before, at the corner of it, so far round from the middle of that, in radians. */
const CORNER = 1.05
/** From one point to the next it may go up or down by so much of its length. Rounder than he is it is not, in metres. */
const STEEP = 0.95, TIGHT = 1.5
const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])

/** From where he is, the way he rolls, to there, that way: on the ground all the way, dry, nothing in it, and not over whoever is there. Null: it cannot be rolled. */
function bend(w: World, s: State, to: V3, yaw: number, its: V3, reach: number): Mark | null {
  const { at, yaw: his } = s.ride, d = flat(at, to), near = bodiesNear(w, s), out: V3[] = [at], pull = Math.min(d * 1.1, 9), n = Math.max(4, Math.ceil(d * 2.2))
  const [ax, az, bx, bz] = [Math.cos(his) * pull, -Math.sin(his) * pull, Math.cos(yaw) * pull * 0.8, -Math.sin(yaw) * pull * 0.8]
  let [y, long, was] = [at[1], 0, his]
  for (let i = 1; i <= n; i++) {
    const u = i / n, [p, q, r, t] = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u]
    const x = p * at[0] + q * ax + r * to[0] + t * bx, z = p * at[2] + q * az + r * to[2] + t * bz, last = out.at(-1)!, step = Math.hypot(x - last[0], z - last[2])
    const g = w.solid.under(x, y + 1.2, z), goes = Math.atan2(last[2] - z, x - last[0]), turn = Math.abs(wrap(goes - was))
    if (!g || Math.abs(g.y - y) > Math.max(0.12, step * STEEP) || (waterAt(w, x, z) ?? -1e9) > g.y + 0.1 || (i > 1 && turn > step / TIGHT + 0.02)) return null
    if (Math.hypot(x - its[0], z - its[2]) < reach + 1.1) return null
    // Up a slope the ground beside him is no wall.
    if ([1.25, 2.9].some((h) => touching(w, near, [x, g.y + h, z], h < 2 ? 0.85 : 0.6).some((c) => c.n[1] < 0.55))) return null
    ;[y, was] = [g.y, goes]
    long += step
    out.push([x, y, z])
  }
  if (long > LONG || (w.solid.under(to[0], y + 1.2, to[2])?.n[1] ?? 0) < 0.93) return null
  return { way: out, long, gone: 0, v: clampSpeed(s.ride.v), tick: s.tick }
}
const clampSpeed = (v: number): number => clamp(Math.abs(v) / FAST[0]) * FAST[0] + Math.max(0, Math.min(FAST[1] * 1.3, Math.abs(v)) - FAST[0])

/** Where he pulls up beside her place; null: nowhere, and she goes on foot as ever. `reach`: how far that place reaches round its middle; `tall`: how high whatever is there; `faces`: the way she will look there; `open`: only from there one sees her at all. */
export function pullsUp(w: World, s: State, its: V3, reach: number, tall: number, faces?: number, open = false): Mark | null {
  const { at, yaw, v } = s.ride
  if (s.ride.kind !== 'wheel' || s.ride.air > 3 || v < -1) return null
  const from = Math.atan2(at[2] - its[2], at[0] - its[0]), tries: { a: number; r: number; way: number; dear: number }[] = []
  for (const by of BESIDE) for (const round of ROUND) for (const side of [1, -1]) {
    const a = from + round, r = reach + by + Math.max(0, SMALL.than - tall) * SMALL.more, to: V3 = [its[0] + Math.cos(a) * r, 0, its[2] + Math.sin(a) * r], d = flat(at, to), way = Math.atan2(-Math.cos(a) * side, -Math.sin(a) * side)
    // Not half round her, no hairpin, and not before her nose, or one of the two turns the back to whoever looks.
    const turn = Math.abs(wrap(Math.atan2(at[2] - to[2], to[0] - at[0]) - yaw)), after = Math.abs(wrap(way - Math.atan2(at[2] - to[2], to[0] - at[0])))
    tries.push({ a, r, way, dear: Math.abs(round) * 0.55 + (by - BESIDE[0]) * 0.3 + turn * clamp(d / 6) * 0.9 + after * 0.45 + (faces === undefined ? 0 : open ? 0.9 * Math.abs(Math.abs(wrap(a + faces)) - CORNER) : 1.2 * Math.max(0, Math.cos(a + faces) - 0.2)) })
  }
  for (const { a, r, way } of tries.sort((p, q) => p.dear - q.dear)) {
    const mark = bend(w, s, [its[0] + Math.cos(a) * r, its[1], its[2] + Math.sin(a) * r], way, its, reach)
    if (mark) return mark
  }
  return null
}

/** The way whoever gets off there turns, if he does not mind: past the mouse to whoever looks at the two of them, on the side on which there is more room for that. */
export function asideOf(w: World, its: V3, mark: V3): number {
  const away = Math.atan2(mark[2] - its[2], its[0] - mark[0]), room = (a: number): number => { const hit = w.solid.ray([its[0], its[1] + 1.6, its[2]], [its[0] + Math.cos(a) * 9, its[1] + 1.9, its[2] - Math.sin(a) * 9]); return hit ? Math.hypot(hit.at[0] - its[0], hit.at[2] - its[2]) : 9 }
  return wrap(away + (room(away + 0.6) >= room(away - 0.6) ? 0.6 : -0.6))
}

/** A tick of it. True: he stands there. */
export function rollsUp(s: State, me: Mark): boolean {
  const r = s.ride as Wheel, left = me.long - me.gone
  s.held = PULLS_UP
  me.v = Math.min(me.v + SPEEDS * DT, me.v > FAST[1] ? me.v - BRAKES * DT : FAST[1], Math.sqrt(2 * BRAKES * Math.max(0, left)) + 0.25)
  me.gone = Math.min(me.long, me.gone + me.v * DT)
  let [i, l] = [1, me.gone]
  for (; i < me.way.length - 1; i++) {
    const step = flat(me.way[i - 1]!, me.way[i]!)
    if (l <= step) break
    l -= step
  }
  const [a, b] = [me.way[i - 1]!, me.way[i]!], step = flat(a, b) || 1, u = clamp(l / step), was = r.yaw
  const yaw = wrap(r.yaw + clampTo(wrap(Math.atan2(a[2] - b[2], b[0] - a[0]) - r.yaw), 9 * DT)), turns = wrap(yaw - was) / DT
  r.turn += (me.v * DT) / r.radius
  // Into the bend he leans as he would.
  const lean = clampTo((-turns * me.v) / 9.8, 0.42)
  Object.assign(r, { at: [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u], yaw, v: me.v, lean: r.lean + (lean - r.lean) * 0.12, leanV: 0, side: 0, vy: 0, air: 0, crouch: r.crouch * 0.8, wait: null, danger: 0, trouble: 0, stuck: 0 } satisfies Partial<Wheel>)
  if (me.gone < me.long - 0.02) return false
  s.held = null
  Object.assign(r, { v: 0, lean: 0 })
  return true
}
/** While one looks at the two of them the keys are not his, so he does not have to keep his balance either: on the mountain's road he had stood there, leaned over, and fallen down it with nobody's hand on him; and if not, the wind had pushed him off
 * it (2026-12-31). `at`: where he stands since he came to rest; it is given back. */
export function standsFast(s: State, at: V3 | undefined): V3 | undefined {
  const r = s.ride
  // Whoever has been set down somewhere else meanwhile stays there.
  if (r.kind !== 'wheel' || s.fall || s.held || s.rail || r.air || Math.abs(r.v) > 0.8 || (at && flat(at, r.at) > 1)) return undefined
  Object.assign(r, { lean: r.lean * 0.85, leanV: 0, side: 0, danger: 0, trouble: 0 } satisfies Partial<Wheel>)
  if (at) Object.assign(r, { at: [at[0], r.at[1], at[2]], v: 0 } satisfies Partial<Wheel>)
  return at ?? (Math.abs(r.v) < 0.25 ? r.at : undefined)
}
const clampTo = (v: number, most: number): number => Math.max(-most, Math.min(most, v))

import { add, clamp, smooth, sub, unit } from '../../../deadwatch/ending/mesh'
import { lightAt } from '../../alp/hours'
import { tallAt } from '../../alp/flora/grows'
import { HALT } from '../../isle/halt'
import { justThere } from '../../isle/lift'
import { rolls, wayTo } from '../../isle/route'
import { bodyOf } from '../../ride/body'
import { composes, himOf } from '../../ride/compose'
import { fit } from '../../ride/lent'
import { skyline } from '../../ride/level'
import { sightOf, type Sight } from '../../ride/sight'
import { DT } from '../../ride/tuning'
import { heightAt } from '../../solid'
import type { Eye, State, V3, Wheel, World } from '../../types'
import type { Rules } from './state'

// The ride by itself is a film. Of eighty-four seconds of it every picture was good and the row was not: twenty-one times the same one, he from behind on the left (an art director, 2027-01-01). So while nobody plays another view comes every quarter of a minute, for three or four
// seconds: from low before him with the way he has come behind him, from the side with everything that lies under the alp, his face while something goes on in his head, and from above where the way winds. Most are found on the way (`finds`), some stand where somebody has put them (STANDS).
//
// Whoever touches a key has his own lens in the same picture, and for him nothing of this is there: `watched`.
//
// Which one it is, and the rails it runs on, `step` decides once; where it is now is worked out for each picture (`eye`). shots.check.ts rides five minutes of it and says what one sees.

export type Kind = 'front' | 'side' | 'face' | 'above' | 'stands'
/** What the autopilot is about, for whoever films it: when it had the keys last, where it goes from here, and how many metres on it gets narrow, 0 if it is that here (hands.ts). */
export interface Auto { tick: number; to: readonly V3[]; narrow: number }
/** `way`: where he will ride, a point every two metres; `u`: how far along it he is, in metres; `hid`: for so many ticks he has not been seen from there. */
export interface Shot { kind: Kind; tick: number; long: number; side: number; way: V3[]; u: number; hid: number; /** It does not go along. */ o?: V3; wide?: number }
/** Since when one sees him as always, and what there was before that, the last one first. */
export interface Row { since: number; was: Kind[] }

/** It had the keys in this tick: nobody plays. */
export const watched = (r: Rules, s: State): boolean => !!r.auto && s.tick - r.auto.tick <= 1

/** Ticks of the usual view between two others, and how soon it looks again if there was no room for any. */
const USUAL = 60 * 9.5, AGAIN = 12
/** Where it gets narrow in so many metres he is soon left alone for a long while: there another one comes after so many ticks already. And after so many one takes what is not as good. */
const SOON = { metres: 42, ticks: 60 * 3.6 } as const, POOR = { much: 0.1, after: 60 * 11.5 } as const
/** From one point of the way to the next, in metres; and so many of them it has to know. */
const STEP = 2, KNOWS = 46
/** How each of them stands to him: so far along the way before him, beside it, and over the ground there; how wide the lens is; where he stands in the picture, to the left of the middle, and `low`, his middle from its top, if not where he always is; for how long, in ticks; and by what part of his way it goes along. It comes with a cut, or in so many seconds. */
interface Stand { ahead: number; aside: number; up: number; wide: number; left: number; low?: number; long: number; along: number; takes: number; soft: number }
const VIEWS: Readonly<Record<Exclude<Kind, 'stands'>, readonly Stand[]>> = {
  front: [
    { ahead: 7.4, aside: 1.9, up: 0.95, wide: 1.04, left: -0.16, long: 215, along: 1, takes: 0, soft: 1.5 },
    { ahead: 6.6, aside: 2.6, up: 1.5, wide: 1.1, left: -0.16, long: 205, along: 1, takes: 0, soft: 1.5 },
  ],
  side: [
    { ahead: 2.5, aside: 12, up: 2.2, wide: 1.02, left: 0.24, low: 0.66, long: 225, along: 0.72, takes: 0, soft: 0.4 },
    { ahead: 2.5, aside: 9.5, up: 1.7, wide: 1.1, left: 0.24, low: 0.66, long: 220, along: 0.78, takes: 0, soft: 0.4 },
    { ahead: 2.5, aside: 12.5, up: 4.4, wide: 1.02, left: 0.24, low: 0.68, long: 225, along: 0.72, takes: 0, soft: 0.4 },
  ],
  face: [{ ahead: 2.9, aside: 2.1, up: 2.75, wide: 0.72, left: -0.1, long: 165, along: 1, takes: 0, soft: 2.2 }],
  above: [
    { ahead: -11, aside: 2.5, up: 9.5, wide: 1.08, left: 0.22, low: 0.72, long: 235, along: 1, takes: 1.1, soft: 0.4 },
    { ahead: -9.5, aside: 4.5, up: 7.5, wide: 1.12, left: 0.22, low: 0.72, long: 230, along: 1, takes: 1.1, soft: 0.4 },
  ],
}
/** No wall is nearer to the lens than that, in metres; and so high over its foot it is over every blade. */
const ROOM = 1.6, OVER = 0.35
/** So many metres before somebody gets off or a bell rings one has him as always. */
const ARRIVES = 14

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

// ---- where he will ride

/** As the autopilot goes: straight at what is near or open before him, and else along the ways. */
function lies(w: World, from: V3, to: readonly V3[]): V3[] {
  const out: V3[] = [[...from]]
  for (const goal of to) {
    const open = rolls(w, out.at(-1)!, goal)
    while (out.length * STEP < KNOWS && flat(out.at(-1)!, goal) > STEP) {
      const at = out.at(-1)!, l = flat(at, goal), next = open || l < 30 ? mix3(at, goal, STEP / l) : wayTo(w, at, goal, STEP * 1.5).to, d = flat(at, next)
      if (d < 0.1) return out
      const x = at[0] + ((next[0] - at[0]) * STEP) / d, z = at[2] + ((next[2] - at[2]) * STEP) / d
      out.push([x, w.solid.under(x, at[1] + 2.5, z)?.y ?? at[1], z])
    }
  }
  // A lens that runs on rails runs on bent ones.
  for (let n = 0; n < 6; n++) for (let i = 1; i < out.length - 1; i++) out[i] = mix3(out[i]!, mix3(out[i - 1]!, out[i + 1]!, 0.5), 0.5)
  return out
}
/** That many metres along it, and beyond its ends straight on. */
function on(way: readonly V3[], u: number): V3 {
  const i = Math.max(0, Math.min(way.length - 2, Math.floor(u / STEP)))
  return mix3(way[i]!, way[i + 1]!, u / STEP - i)
}
/** Which way it goes there, level; over some metres, or the lens would turn a corner with every point. */
const goes = (way: readonly V3[], u: number): V3 => { const d = sub(on(way, u + 3), on(way, u - 3)); return unit([d[0], 0, d[2]]) }
/** How far it turns on the next metres, in radians. */
function winds(way: readonly V3[], u: number, metres: number): number {
  let all = 0
  for (let a = goes(way, u), d = 4; d <= metres; d += 4) { const b = goes(way, u + d); all += Math.abs(Math.atan2(a[0] * b[2] - a[2] * b[0], a[0] * b[0] + a[2] * b[2])); a = b }
  return all
}

// ---- where the lens is

const standOf = (k: Shot): Stand => (k.kind === 'stands' ? VIEWS.side[0]! : VIEWS[k.kind][Math.floor(k.side / 2)]!)
/** It looks from here when he is `u` metres along. */
function place(k: Pick<Shot, 'kind' | 'side' | 'way' | 'o'>, u: number, from: number): V3 {
  if (k.o) return k.o
  const v = standOf(k as Shot), at = from + (u - from) * v.along + v.ahead, half = k.side % 2 ? 1 : -1, f = goes(k.way, at), o = on(k.way, at)
  return [o[0] - f[2] * v.aside * half, o[1] + v.up, o[2] + f[0] * v.aside * half]
}

/** Whether one sees him from there: his face, his heart and both sides of his head, over every blade and past everything that stands. */
function sees(w: World, see: Sight, o: V3, him: V3): boolean {
  const l = Math.hypot(o[0] - him[0], o[2] - him[2]) || 1, x = ((him[2] - o[2]) / l) * 0.8, z = ((o[0] - him[0]) / l) * 0.8
  for (const [a, h] of [[0, 3], [0, 1.2], [1, 2.6], [-1, 2.6]] as const) if (see(o, [him[0] + x * a, him[1] + h, him[2] + z * a]) < 1) return false
  for (let d = 0.6; d < l - 1.2; d += 0.9) { const u = d / l, p = mix3(o, [him[0], him[1] + 0.9, him[2]], u); if (heightAt(w.land, p[0], p[2]) + tallAt(w, p[0], p[2]) * 0.85 > p[1]) return false }
  return true
}
/** And whether a lens may be there at all. */
function room(w: World, o: V3): boolean {
  const y = w.solid.under(o[0], o[1] + 8, o[2])?.y
  return y !== undefined && y + Math.min(0.8, OVER + tallAt(w, o[0], o[2]) * 0.5) < o[1] && y + tallAt(w, o[0], o[2]) * 0.8 < o[1] && !w.solid.touch(o, Math.min(ROOM, o[1] - y - 0.1)).length
}

/** How much one likes it, more than nothing; 0: he is hidden, or it stands in something, now or before it is over. */
function good(w: World, s: State, see: Sight, k: Shot): number {
  const v = Math.max(5, Math.abs(s.ride.v)), last = (k.way.length - 1) * STEP, all = v * k.long * DT + 2, n = 7
  if (all + Math.max(0, standOf(k).ahead) > last + 1) return 0
  for (let i = 0; i <= n; i++) { const o = place(k, (all * i) / n, 0); if (!room(w, o) || !sees(w, see, o, on(k.way, (all * i) / n))) return 0 }
  // From above one has to see where the way goes; and from the side what lies under the alp, or it is a picture of a slope.
  const o = place(k, all / 2, 0), him = on(k.way, all / 2), line = skyline(w, o, Math.atan2(o[2] - him[2], him[0] - o[0])), open = clamp((0.03 - line) / 0.12)
  if (k.kind === 'above') return winds(k.way, 2, 34) < 0.5 ? POOR.much : 0.4 + 0.6 * open
  if (k.kind === 'side' && open < 0.35) return POOR.much
  // The sun on him, and best of all from the side.
  const sun = lightAt((s.game as Rules).hour).light.sun as V3, d = unit(sub(him, o)), bright = d[0] * sun[0]! + d[2] * sun[2]!
  return 0.5 + 0.3 * (1 - Math.abs(bright + 0.35)) + 0.7 * open
}

// ---- when

/** Somebody else has the picture, or something happens that one sees best as always. */
function busy(r: Rules, s: State, w: World): boolean {
  const ride = s.ride as Wheel
  return ride.kind !== 'wheel' || !!(s.fall || s.hang || s.rail || s.held || r.comes || r.first?.is.startsWith('s') || r.title || r.pause) || (!!r.struck && s.tick - r.struck.tick < 150) || !!justThere(w, s, HALT + 60) || ride.air > 8
}
const thinks = (s: State): boolean => { const m = bodyOf(s).mind; return !!m && m.is !== 'road' && m.at < 14 }

/** What is in turn: what one has not had for the longest time. His face only when something begins to go on in his head. One look a tick, or the picture would stand still for it. */
interface Search { tick: number; left: Shot[]; gone: number; best: Shot | null; much: number }
const searches = new WeakMap<State, Search>()
function finds(r: Rules, s: State, w: World, { was, since }: Row): Shot | null {
  let it = searches.get(s)
  if (!it || s.tick - it.tick > 1) {
    const way = lies(w, s.ride.at, r.auto!.to), f = goes(way, 3)
    // Whoever is still turning round is not on that way yet.
    if (way.length * STEP < 30 || f[0] * Math.cos(s.ride.yaw) - f[2] * Math.sin(s.ride.yaw) < 0.9) return null
    searches.set(s, (it = { tick: s.tick, gone: 0, best: null, much: 0, left: (['side', 'front', 'above', 'face'] as const).flatMap((kind) => was[0] === kind || (kind === 'face' && !thinks(s)) ? [] : VIEWS[kind].flatMap((v, i) => [0, 1].map((half): Shot => ({ kind, tick: 0, long: v.long, side: i * 2 + half, way, u: 0, hid: 0 })))) }))
    return null
  }
  it.tick = s.tick
  it.gone += s.ride.v * DT
  const k = it.left.shift()
  if (!k) return searches.delete(s), it.best && { ...it.best, tick: s.tick, u: it.gone }
  const much = good(w, s, sightOf(w, s), k), turn = was.indexOf(k.kind), poor = much <= POOR.much && s.tick - since < POOR.after, all = much && !poor ? much + (turn < 0 ? 1.5 : turn * 0.45) : 0
  if (all > it.much) Object.assign(it, { best: k, much: all })
  return null
}

export function step(r: Rules, s: State, w: World): void {
  const row = (r.row ??= { since: s.tick, was: [] }), k = r.shot
  if (!watched(r, s)) return void Object.assign(r, { shot: null, row: { since: s.tick, was: row.was } } satisfies Partial<Rules>)
  if (k) {
    const { at, v } = s.ride, last = (k.way.length - 1) * STEP
    k.u += v * DT
    // Where he is on it, for he does not ride on rails: the nearest of what lies right before and behind that.
    let near = k.u, far = Infinity
    for (let d = -3; d <= 3; d += 0.5) { const l = flat(on(k.way, k.u + d), at); if (l < far) [near, far] = [k.u + d, l] }
    k.u += (near - k.u) * 0.06
    if (s.tick % 4 === 0) k.hid = sees(w, sightOf(w, s), place(k, k.u, 0), at) ? 0 : k.hid + 4
    if (s.tick - k.tick < k.long && !busy(r, s, w) && k.hid < 10 && far < 5 && k.u < last) return
    return void Object.assign(r, { shot: null, row: { since: s.tick, was: [k.kind, ...row.was].slice(0, 6) } } satisfies Partial<Rules>)
  }
  if (busy(r, s, w)) return void (row.since = s.tick)
  if (!searches.has(s) && s.tick % AGAIN) return
  const { to, narrow } = r.auto!, soon = narrow < SOON.metres && narrow > Math.max(6, s.ride.v) * 3.4
  if (s.tick - row.since < (soon ? SOON.ticks : USUAL) || !narrow || !to.length || (s.ride as Wheel).trouble || s.ride.v < 3.5 || (to.length === 1 && flat(to[0]!, s.ride.at) < ARRIVES + 30)) return
  r.shot = finds(r, s, w, row)
}

export function eye(r: Rules, s: State, own: Eye, shape: number): Eye | null {
  const k = r.shot
  if (!k || !watched(r, s)) return null
  const v = standOf(k), at = place(k, k.u, 0), wide = fit(k.wide ?? v.wide, shape), him = himOf(s, 0, [0, 1, 0]), base = { ...own, at, up: [0, 1, 0] as V3, wide, both: true, near: undefined, on: add(s.ride.at, [0, 2, 0]), takes: v.takes, soft: v.soft }
  // His face is all of it: between his eyes and the crown of his helmet, and the rest of him is out of it.
  if (k.kind === 'face') { const d = sub(add(him.eyes, [0, -0.25, 0]), at), l = Math.hypot(d[0], d[2]), a = Math.atan2(d[2], d[0]) + Math.atan(v.left * Math.tan(wide / 2) * shape); return { ...base, aim: [at[0] + Math.cos(a) * l, at[1] + d[1], at[2] + Math.sin(a) * l] } }
  const { yaw, tilt } = composes(at, him, wide, shape, v.left), m = mix3(him.eyes, him.sole, 0.5)
  const looks = v.low === undefined ? tilt : Math.atan2(m[1] - at[1], flat(m, at)) + Math.atan((v.low - 0.5) * 2 * Math.tan(wide / 2))
  return { ...base, aim: [at[0] + Math.cos(yaw) * 10, at[1] + Math.tan(looks) * 10, at[2] + Math.sin(yaw) * 10] }
}

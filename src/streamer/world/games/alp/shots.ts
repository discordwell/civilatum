import { add, clamp, smooth, sub, unit } from '../../../deadwatch/ending/mesh'
import { lightAt } from '../../alp/hours'
import { tallAt } from '../../alp/flora/grows'
import { leaps } from '../../alp/folk/crowds'
import { hidden, learns } from '../../alp/folk/perches'
import { Lens } from '../../alp/folk/picture'
import { HALT } from '../../isle/halt'
import { justThere } from '../../isle/lift'
import { lens } from '../../land/lens'
import { bodyOf } from '../../ride/body'
import { composes, himOf, holdsAll, portrait } from '../../ride/compose'
import { wishesSide } from '../../ride/eye'
import { notices } from '../../ride/mind'
import { fit } from '../../ride/lent'
import { bars, lastLook, skyline, wears } from '../../ride/level'
import { meetsFor, sightOf, type Sight } from '../../ride/sight'
import { DT } from '../../ride/tuning'
import { heightAt } from '../../solid'
import type { Eye, State, V3, Wheel, World } from '../../types'
import { DAY } from './day'
import type { Rules } from './state'

// The ride by itself is a film. Of eighty-four seconds of it every picture was good and the row was not: twenty-one times the same one, he from behind on the left (an art director, 2027-01-01). So while nobody plays another view comes every quarter of a minute, for three or four
// seconds: from low before him with the way he has come behind him, from the side with everything that lies under the alp, his face while something goes on in his head, and from above where the way winds. Between two of those one rides along with him, once as always and once on his other side. Most are found on the way (`finds`), some stand where somebody has put them (STANDS).
//
// Whoever touches a key has his own lens in the same picture, and for him nothing of this is there: `watched`.
//
// Which one it is, and the rails it runs on, `step` decides once; where it is now is worked out for each picture (`eye`). shots.check.ts rides five minutes of it and says what one sees.

export type Kind = 'front' | 'side' | 'face' | 'above' | 'stands' | 'other'
/** Somebody rides for whoever looks on, and says where he goes (hands.ts): the tick in which he had the keys last; how many metres on it gets narrow, 0 if it is that here, and how many it is to where somebody gets on or off; and his way from here, a point every two metres. Beside the state, for it is nobody else's business. */
export interface Pilot { tick: number; narrow: number; arrives: number; way(): V3[] }
export const pilots = new WeakMap<State, Pilot>()
/** `way`: where he will ride, a point every two metres; `u`: how far along it he is, in metres; `side`: which of them, and on which side of him; `hid`: for so many ticks he has not been seen from there. */
export interface Shot { kind: Kind; tick: number; long: number; side: number; way: V3[]; u: number; hid: number; /** So far from him it goes along with him, in metres. */ off?: V3; /** It came right after the one on his other side. */ after?: true; /** The jackdaw has a part in it, and looks to that side of the picture. */ daw?: 1 | -1 }
/** Since when one sees him as always, and what there was before that, the last one first; when the jackdaw had her last part; and on which side of his way the last of them was, 1 his right. */
export interface Row { since: number; was: Kind[]; daw?: number; side?: number }

/** He had the keys in this tick: nobody plays. */
export const watched = (s: State): boolean => { const gone = s.tick - (pilots.get(s)?.tick ?? -9); return gone >= 0 && gone <= 1 }

/** Ticks of the usual view between two others, and how soon it looks again if there was no room for any. */
const USUAL = 60 * 8.6, AGAIN = 12
/** Where it gets narrow in so many metres he is soon left alone for a long while: there another one comes after so many ticks already. And after so many one takes what is not as good. */
const SOON = { metres: 42, ticks: 60 * 3.6, here: 90 } as const, POOR = { much: 0.1, after: 60 * 11.5 } as const
/** From one point of a way to the next, in metres. */
export const STEP = 2
/** How each of them stands to him: so far along the way before him, beside it, and over the ground there; how wide the lens is; where he stands in the picture, to the left of the middle, and `low`, his middle from its top, if not where he always is; for how long, in ticks; and by what part of his way it goes along. It comes with a cut, or in so many seconds. */
interface Stand { ahead: number; aside: number; up: number; wide: number; left: number; low?: number; long: number; along: number; takes: number; soft: number }
const VIEWS: Readonly<Record<Exclude<Kind, 'stands'>, readonly Stand[]>> = {
  // (As far to his side that one sees the label, and not only the tread: 25 degrees.)
  front: [
    { ahead: 6.8, aside: 3.6, up: 0.95, wide: 1.04, left: -0.16, long: 215, along: 1, takes: 0, soft: 1.5 },
    { ahead: 6.2, aside: 3.4, up: 1.5, wide: 1.1, left: -0.16, long: 205, along: 1, takes: 0, soft: 1.5 },
    // Right before him, for where the grass stands on both sides.
    { ahead: 5.4, aside: 2.5, up: 1.35, wide: 1.16, left: -0.1, long: 190, along: 1, takes: 0, soft: 1.5 },
  ],
  side: [
    { ahead: 2.5, aside: 12, up: 2.2, wide: 1.02, left: 0.24, low: 0.66, long: 225, along: 0.72, takes: 0, soft: 0.4 },
    { ahead: 2.5, aside: 9.5, up: 1.7, wide: 1.1, left: 0.24, low: 0.66, long: 220, along: 0.78, takes: 0, soft: 0.4 },
    { ahead: 2.5, aside: 12.5, up: 4.4, wide: 1.02, left: 0.24, low: 0.68, long: 225, along: 0.72, takes: 0, soft: 0.4 },
  ],
  // So far off that whoever sits on him is in it too; `up` is over the ground he is on and not over that before him: uphill one had looked down on his helmet, and its badge was what one saw (two art directors, 2027-01-02).
  face: [{ ahead: 3.5, aside: 2.6, up: 2.6, wide: 0.72, left: -0.1, long: 165, along: 1, takes: 0, soft: 2.2 }],
  above: [
    { ahead: -7, aside: 4, up: 9.6, wide: 0.86, left: 0.18, low: 0.66, long: 225, along: 0.95, takes: 0, soft: 0.4 },
    { ahead: -6.3, aside: 3.9, up: 8, wide: 0.9, left: 0.18, low: 0.66, long: 220, along: 0.95, takes: 0, soft: 0.4 },
  ],
  // His own stands behind him on the right (ride/level.ts), and this one on the left; or it goes along beside him, a little before him.
  other: [
    { ahead: -6.4, aside: 4.4, up: 2.8, wide: 0.96, left: -0.17, long: 60 * 7.6, along: 1, takes: 0, soft: 1.2 },
    { ahead: 3.8, aside: 6, up: 1.9, wide: 0.96, left: 0.14, long: 60 * 7, along: 1, takes: 0, soft: 1 },
  ],
}
/** A part for the jackdaw, whom he sees then and looks after: where she is in the picture, across it and up it from -1 to 1, and how many metres before the lens, at so many seconds. */
type Part = readonly (readonly [seconds: number, across: number, up: number, far: number])[]
/** The third that he leaves free is hers: out of the distance, along with him for two seconds, half a wheel and more from whoever sits on him, and off again. (Two art directors, 2027-01-01: in the whole clean sky she had flown right behind his head, and he had a moustache of wings. And: "stage the pair as two".) For a picture in which he is
 * right of the middle; where he is left of it she is on the other side. */
const PARTS: Partial<Record<Kind, Part>> = {
  front: [[0, -0.66, 0.6, 120], [0.75, -0.5, 0.36, 27], [1.3, -0.46, 0.3, 20.5], [2.3, -0.5, 0.36, 21], [2.9, -0.56, 0.5, 46], [3.6, -0.64, 0.66, 150]],
  side: [[0, 0.84, 0.62, 140], [0.9, 0.6, 0.42, 34], [1.5, 0.5, 0.36, 25], [2.6, 0.46, 0.42, 25], [3.2, 0.5, 0.54, 60], [3.8, 0.56, 0.66, 150]],
}
/** And once she comes down out of the sun right behind him, so near that her claws are at his ear, and he has not seen her: the one time that she does not keep off ("keep the near miss as a single exception"). */
const MISSES: Part = [[0, -0.5, 0.07, 130], [0.7, -0.42, 0.16, 32], [1.1, -0.45, 0.2, 17.4], [1.35, -0.36, 0.3, 17.6], [1.85, -0.02, 0.44, 25], [2.5, 0.32, 0.46, 46], [3.4, 0.42, 0.34, 78]]
/** In the morning: down from over him, and away to where the hut lies. His eyes are only just open then. */
const HOMEWARD: Part = [[1, 0.06, 0.88, 30], [1.6, 0.16, 0.76, 20], [2.2, 0.3, 0.68, 24], [3, 0.44, 0.64, 48], [3.9, 0.54, 0.61, 110], [5, 0.6, 0.58, 240]]
/** She has one no more often than that, in ticks, and none before the one at sunrise; not by night, for she is black; so long after one sees her come he sees her too, a quarter of a second; and no softer may be what lies behind him, or one does not see her bill. */
const DAW = { again: 60 * 40, first: 60 * 30, until: 0.8, seen: 0.45, sees: 0.25, soft: 0.45 } as const
/** And where somebody has put one and it stands still: he comes to `him`, no farther off than `near` and that way, and from there on one sees him from `at`. These know what he rides on there, narrow or not. `falls`: it sees him come down there, from so high up to so low. `rail`: it goes along with him on that one, and `at` is from him; so it is where it `goes` with him anyhow. */
const STANDS: readonly (Omit<Stand, 'ahead' | 'aside' | 'up' | 'along'> & { him: V3; yaw: number; near: number; at: V3; falls?: readonly [from: number, to: number]; /** He and his wheel take so much of the picture's height all the way down: it opens as he comes nearer, and never farther than `wide`. */ tall?: number; rail?: string; goes?: true; daw?: Part; /** A trout leaps in the free part of the picture, and he sees her. */ trout?: true; /** It comes at once, as soon as somebody else gives the picture back. */ now?: true; /** As he wakes: to which side of the picture the hut lies; where the lens is then it looks for itself (`wakesTo`). */ dawn?: 1 | -1 })[] = [
  // Up with the winch, as the hut has it too (alp/places/hut/lenses.ts); but there one goes over to it softly, and through the washing.
  { him: [46, 23, 67], yaw: 0, near: 9, rail: 'hut.hoist', at: [-7.7, 3, 1.7], wide: 0.94, left: 0.1, long: 60 * 9, takes: 0, soft: 1 },
  // Off the end of the ridge, past the geraniums and all the hearts of the balcony, and so high up that one sees him come down behind the gutter as well.
  { him: [0, 60, 63], yaw: 0, near: 9, falls: [88, 23], tall: 0.34, at: [0.5, 56, 85.4], wide: 0.66, left: 0.08, low: 0.55, long: 260, takes: 0, soft: 0.3 },
  // Up from the boards onto the trunk he turns round: behind him the sun comes up, and before him lies all of the ridge.
  { him: [1, 89.6, -47], yaw: 2.3, near: 2.6, at: [-7.5, 92.1, -57.5], wide: 0.98, left: 0.2, low: 0.66, long: 200, takes: 0, soft: 0.4, daw: MISSES },
  // He has come down from there, and rolls out along the trough into the morning.
  { him: [-12, 22, 87], yaw: -2.9, near: 5, at: [-32.7, 26, 89.5], wide: 0.94, left: 0.16, low: 0.64, long: 190, takes: 0, soft: 0.4 },
  // Up on the old snow for the first time, with a coat of it on his wheel: from before him and three quarters, the whole slope he has come up falls away behind him, and down there lies the old roof.
  { him: [108.6, 101.6, -283.5], yaw: 0.35, near: 1.7, goes: true, at: [3.1, 2.75, -7.3], wide: 0.86, left: -0.14, low: 0.6, long: 132, takes: 0, soft: 0.7 },
  // Down from the cairn, when its bell has rung: towards us, out from under it, and the bell, all of it, stays behind him in the last sun, over the clouds. From anywhere beside him a post of it goes through him there, and the lens had cut posts, bell and ribbon out of the picture for him, one after the other (two art directors, 2027-01-02).
  { him: [141.6, 109.4, -271.5], yaw: 2.86, near: 2.4, at: [127.6, 110.6, -277], wide: 0.6, left: -0.1, low: 0.6, long: 205, takes: 0, soft: 0.4, now: true },
  // Among the hens, who are as large as what ate his forefathers. From when he comes out beside one of them, for from behind him she is his hat (an art director, 2027-01-01), until they close in on him, for then one sees hens.
  { him: [-124.4, 22, 102.8], yaw: 2.2, near: 4.2, at: [-135.4, 26.2, 96], wide: 1, left: 0.16, low: 0.66, long: 132, takes: 0, soft: 0.4 },
  // Over the stepping stones of the brook, from right over the water: he comes in from the right, and before him a trout leaps. (Two art directors, 2027-01-02: the film goes by every place that asks a question before the answer comes.)
  { him: [191, 66.6, -172.3], yaw: 3, near: 3.6, at: [184.6, 67.5, -163.4], wide: 1, left: -0.3, low: 0.62, long: 168, takes: 0, soft: 0.5, trout: true },
  // The next morning: he and all who have come along with him by now, on one side; on the other, far down there, the hut out of which he came yesterday. The jackdaw goes there, and he looks after her.
  { him: [0, -1e6, 0], yaw: 0, near: 0, goes: true, at: [0, 0, 0], wide: 0.95, left: 0.24, low: 0.64, long: 60 * 5.4, takes: 0, soft: 0.45, dawn: 1, daw: HOMEWARD },
  { him: [0, -1e6, 0], yaw: 0, near: 0, goes: true, at: [0, 0, 0], wide: 0.95, left: -0.24, low: 0.64, long: 60 * 5.4, takes: 0, soft: 0.45, dawn: -1, daw: HOMEWARD },
]
/** No wall is nearer to the lens than that, in metres; and so high over its foot it is over every blade. */
const ROOM = 1.6, OVER = 0.35
/** So many metres before somebody gets off or a bell rings one has him as always. */
const ARRIVES = 12, LONG = 3.8

const flat = (a: V3, b: V3): number => Math.hypot(a[0] - b[0], a[2] - b[2])
const mix3 = (a: V3, b: V3, u: number): V3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u]

// ---- along his way

/** That many metres along it, and beyond its ends straight on. */
function on(way: readonly V3[], u: number): V3 {
  const i = Math.max(0, Math.min(way.length - 2, Math.floor(u / STEP)))
  return mix3(way[i]!, way[i + 1]!, u / STEP - i)
}
/** How far along it he is, looked for from there on to both sides; and how far beside it. */
function along(way: readonly V3[], at: V3, u: number, reach: number): { u: number; far: number } {
  let it = { u, far: Infinity }
  for (let d = -reach; d <= reach; d += 0.5) { const far = flat(on(way, Math.max(0, u + d)), at); if (far < it.far) it = { u: Math.max(0, u + d), far } }
  return it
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

/** By so much of how far off it should be it is too near. */
const CLOSE = 0.6
/** Ticks for which somebody may go by between the two of them. */
const GOES_BY = 40
/** He is where one of them waits for him, and comes as he should. */
const waits = (at: V3, yaw: number) => ({ him, near, yaw: his, falls, rail }: (typeof STANDS)[number]): boolean => !falls && !rail && flat(him, at) < near && Math.abs(him[1] - at[1]) < 2 && Math.cos(yaw - his) > 0.4
const standOf = (k: Shot): Stand => (k.kind === 'stands' ? { ahead: 0, aside: 0, up: 0, along: 0, ...STANDS[k.side]! } : VIEWS[k.kind][Math.floor(k.side / 2)]!)
/** It looks from here when he is `u` metres along. */
function place(k: Shot, u: number): V3 {
  if (k.kind === 'stands') return STANDS[k.side]!.at
  const v = standOf(k), at = u * v.along + v.ahead, half = k.side % 2 ? 1 : -1, f = goes(k.way, at), o = on(k.way, at)
  return [o[0] - f[2] * v.aside * half, (k.kind === 'face' ? on(k.way, u)[1] : o[1]) + v.up, o[2] + f[0] * v.aside * half]
}

/** And where it is now. */
function where(k: Shot, s: State): V3 {
  if (k.off) return add(s.ride.at, k.off)
  if (k.kind === 'stands') return STANDS[k.side]!.rail || STANDS[k.side]!.goes ? add(s.ride.at, STANDS[k.side]!.at) : place(k, k.u)
  // In a coat of snow he is higher up, and the lens with him: from the ground one had seen the snow and not him.
  return add(place(k, k.u), [0, 1.6 * Math.max(0, (s.ride as Wheel).radius - 1), 0])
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
function good(w: World, s: State, see: Sight, k: Shot, lead: number): number {
  const v = Math.max(5, Math.abs(s.ride.v)), last = (k.way.length - 1) * STEP, all = v * k.long * DT + 2, n = Math.max(7, Math.round(k.long / 32)), on_ = (i: number): number => lead + (all * i) / n
  if (lead + all + Math.max(0, standOf(k).ahead) > last + 1) return 0
  for (let i = 0; i <= n; i++) { const o = place(k, on_(i)); if (!room(w, o) || !sees(w, see, o, on(k.way, on_(i)))) return 0 }
  // A post behind his head for a moment is no matter; for half of it he wears it. A rail or the edge of a wall is as bad (ride/level.ts, `bars`).
  const meets = meetsFor(w, s, true)
  let worn = 0, tread = 0
  for (const u of [0.1, 0.3, 0.5, 0.7, 0.9]) {
    const o = place(k, lead + all * u), him = on(k.way, lead + all * u), by = sub(him, s.ride.at), f = goes(k.way, lead + all * u), x = o[0] - him[0], z = o[2] - him[2]
    worn += Math.max(wears(s, see, o, by), bars(s, meets, o, by)) / 5
    if (Math.abs(f[0] * x + f[2] * z) > TREAD * Math.hypot(x, z)) tread += 1 / 5
  }
  // From above one has to see where the way goes, and by day: in the evening what is bright is the sky, and there is none in it; and from the side what lies under the alp, or it is a picture of a slope.
  const o = place(k, on_(n / 2)), him = on(k.way, on_(n / 2)), line = skyline(w, o, Math.atan2(o[2] - him[2], him[0] - o[0])), open = clamp((0.03 - line) / 0.12)
  const hour = (s.game as Rules).hour
  if (k.kind === 'above') return hour > DAY.late ? 0 : winds(k.way, 2, 34) < 0.7 ? POOR.much : 0.2
  if (worn > 0.4 || (k.kind === 'side' && open < 0.35)) return POOR.much
  // The sun on him, and best of all from the side.
  const sun = lightAt(hour).light.sun as V3, d = unit(sub(him, o)), bright = d[0] * sun[0]! + d[2] * sun[2]!
  return 0.5 + 0.3 * (1 - Math.abs(bright + 0.35)) + 0.7 * open - 0.5 * worn - 0.45 * tread
}
/** The cosine of 25 degrees: nearer to the way he rolls one sees a red block, and neither the label nor the open strip. */
const TREAD = 0.906

// ---- when

/** Somebody else has the picture, or something happens that one sees best as always. */
function busy(r: Rules, s: State, w: World): boolean {
  const ride = s.ride as Wheel
  return ride.kind !== 'wheel' || !!(s.fall || s.hang || s.rail || s.held || r.comes || r.first?.is.startsWith('s') || r.title || r.pause) || (!!r.struck && s.tick - r.struck.tick < 150) || !!justThere(w, s, HALT + 60) || ride.air > 8
}
const thinks = (s: State): boolean => { const m = bodyOf(s).mind; return !!m && m.is !== 'road' && m.at < 14 }

/** So many ticks are left until somebody gets on or off, or it gets narrow. */
function free(s: State): number {
  const { narrow, arrives } = pilots.get(s)!
  return (Math.min(narrow - 2, arrives - ARRIVES) / Math.max(4, s.ride.v)) * 60
}

/** What is in turn: what one has not had for the longest time. His face only when something begins to go on in his head. One look a tick, or the picture would stand still for it. `lead`: it begins only when he is so many metres farther on. */
interface Search { tick: number; left: Shot[]; lead: number; best: Shot | null; much: number; poor: boolean; was: readonly Kind[] }
const searches = new WeakMap<State, Search>()
/** True: it has looked at all there is. */
function finds(r: Rules, s: State, w: World, kinds: readonly Exclude<Kind, 'stands'>[], was: readonly Kind[], lead: number, poor: boolean): boolean {
  let it = searches.get(s)
  if (!it || s.tick - it.tick > 1) {
    const way = pilots.get(s)!.way(), f = goes(way, 3), other = kinds[0] === 'other', most = free(s) - (lead / Math.max(4, s.ride.v)) * 60
    // Whoever is still turning round is not on that way yet; and where somebody has put one on it that one comes next.
    if (way.length * STEP < 30 || f[0] * Math.cos(s.ride.yaw) - f[2] * Math.sin(s.ride.yaw) < 0.72 || (!other && way.slice(0, 24).some((p, i) => STANDS.some(waits(p, i ? Math.atan2(way[i - 1]![2] - p[2], p[0] - way[i - 1]![0]) : s.ride.yaw))))) return searches.delete(s), true
    const left = kinds.flatMap((kind) => was[0] === kind || (kind === 'face' && !thinks(s) && !poor) ? [] : VIEWS[kind].flatMap((v, i) => [(sideOf(s, r) + 1) / 2].map((half): Shot => ({ kind, tick: 0, long: Math.round(Math.min(v.long, other ? most : 1e9)), side: i * 2 + half, way, u: 0, hid: 0 }))))
    // On his other side: behind him there is only one of those.
    searches.set(s, { tick: s.tick, lead, best: null, much: 0, poor, was, left: other ? left.filter((k) => k.side !== 1 && k.long > 60 * 4) : left })
    return false
  }
  it.tick = s.tick
  const k = it.left.shift()
  if (!k) return true
  const much = good(w, s, sightOf(w, s), k, it.lead), turn = it.was.indexOf(k.kind), all = much > (it.poor ? 0 : POOR.much) ? much + (turn < 0 ? 1.5 : turn * 0.45) : 0
  if (all > it.much) Object.assign(it, { best: k, much: all })
  return false
}
/** Where she is in it after so many seconds; her path is round where a point of it lies. Null: it is over. */
function partAt(part: Part, t: number, side: number): [number, number, number] | null {
  let i = 0
  while (i < part.length - 2 && part[i + 1]![0] < t) i++
  const [a, b] = [part[i]!, part[i + 1]!]
  if (t > b[0]) return null
  const before = part[i - 1] ?? a, after = part[i + 2] ?? b, h = b[0] - a[0], u = (t - a[0]) / h
  const at = (k: 1 | 2 | 3): number => { const p = k === 3 ? (v: number) => Math.log(v) : (v: number) => v, m = (p(b[k]) - p(before[k])) / (b[0] - before[0] || 1) * h, n = (p(after[k]) - p(a[k])) / (after[0] - a[0]) * h, v = (2 * u ** 3 - 3 * u * u + 1) * p(a[k]) + (u ** 3 - 2 * u * u + u) * m + (3 * u * u - 2 * u ** 3) * p(b[k]) + (u ** 3 - u * u) * n; return k === 3 ? Math.exp(v) : v }
  return [at(1) * side, at(2), at(3)]
}
const partOf = (k: Shot): Part | undefined => (k.kind === 'stands' ? STANDS[k.side]!.daw : PARTS[k.kind])
/** That view in a wide window, or what it will be when he is so many metres farther on; in any other he stands elsewhere, and she beside him. */
function seenBy(s: State, k: Shot, more = 0): Lens {
  const to = more && k.kind !== 'stands' ? { ...s, ride: { ...s.ride, at: on(k.way, k.u + more) } } as State : s
  return new Lens(lens(from({ ...k, u: k.u + more }, to, { at: [0, 0, 0], aim: [1, 0, 0], up: [0, 1, 0], wide: 1 }, 16 / 9), 1600, 900))
}
/** She has a part in it, if there is one, if the last is long enough ago, and if nothing stands where she would be. */
function casts(r: Rules, s: State, w: World, k: Shot): Shot {
  const part = partOf(k), row = r.row!
  if (!part || (k.kind !== 'stands' && s.tick - (row.daw ?? DAW.first) < DAW.again) || r.hour > DAW.until) return k
  const { left } = standOf(k), side = k.kind === 'stands' ? STANDS[k.side]!.dawn ?? 1 : (k.kind === 'front' ? left < 0 : left > 0) ? 1 : -1
  // Seen all the time that she is near: past the mill, past a trunk, over the beans.
  for (const t of [0.6, 0.9, 1.3, 1.7, 2.1, 2.5]) {
    const at = partAt(part, t + part[0]![0], side), l = seenBy(s, k, t * s.ride.v), q = l.put([at![0], at![1]], at![2])
    if (w.solid.ray(l.shot.at, q) || w.solid.touch(q, 3).length || (w.solid.under(q[0], q[1] + 20, q[2])?.y ?? -1e3) + tallAt(w, q[0], q[2]) + 3 > q[1] || hidden(w, l, q)) return k
  }
  row.daw = s.tick
  // She looks to where he is.
  return { ...k, daw: k.kind === 'stands' ? side : part[2]![1] * side < 0 ? 1 : -1 }
}
/** And there she is now; he sees her a quarter of a second after we do. */
function acts(r: Rules, s: State): void {
  const k = r.shot, part = k?.daw && partOf(k), t = k ? (s.tick - k.tick) * DT : 0
  const at = part && t >= part[0]![0] ? partAt(part, t, k!.kind === 'stands' ? STANDS[k!.side]!.dawn ?? 1 : part[2]![1] < 0 === k!.daw! > 0 ? 1 : -1) : null
  r.plays = at ? { at: seenBy(s, k!).put([at[0], at[1]], at[2]), side: k!.daw!, since: k!.tick, tick: s.tick } : null
  const sees = part === MISSES ? 1.35 : part === HOMEWARD ? 1.5 : DAW.seen
  if (at && s.ride.kind === 'wheel' && Math.round((sees + DAW.sees) * 60) === s.tick - k!.tick) notices(s.ride, 'jackdaw')
  // He looks there a quarter of a second before she is out of the water: so far before him that he has not caught up with her when she is back in it, and a little beyond his way.
  if (k?.kind === 'stands' && STANDS[k.side]!.trout && s.ride.kind === 'wheel' && s.tick - k.tick === TROUT.sees) {
    const { at: o, yaw, v } = s.ride, far = v * (TROUT.leaps / 60) + TROUT.ahead, from = where(k, s), d = unit([o[0] - from[0], 0, o[2] - from[2]])
    leaps(s, TROUT.leaps, [o[0] + Math.cos(yaw) * far + d[0] * TROUT.beyond, 0, o[2] - Math.sin(yaw) * far + d[2] * TROUT.beyond], yaw)
    notices(s.ride, 'trout')
  }
}
/** Ticks after the cut; ticks until she leaps; and metres. */
const TROUT = { sees: 10, leaps: 16, ahead: 9.4, beyond: 1.8 } as const
/** What it has found begins here and now. */
function begins(s: State, after?: true): Shot | null {
  const k = searches.get(s)?.best
  searches.delete(s)
  return k ? { ...k, tick: s.tick, u: along(k.way, s.ride.at, 6, 7).u, ...(after && { after }) } : null
}
/** To his right (1) or to his left (-1) of the way he rolls is where one sees him from: as always that is his right, and after one of these for a while the side on which that one was (ride/eye.ts, `sideways`). Nobody cuts to the other side of it, or left is right all at once and the sunrise is gone (two art directors, 2027-01-02: "pick a side"). Where nobody looks (a check that only rides) it is what it would most likely be. */
const sideOf = (s: State, { row, shot }: Rules): number => {
  const last = lastLook(s), x = last ? last.eye.at[0] - last.him[0] : 0, z = last ? last.eye.at[2] - last.him[2] : 0, right = x * Math.sin(s.ride.yaw) + z * Math.cos(s.ride.yaw)
  return shot ? rightOf(shot) : Math.abs(right) > 1 ? Math.sign(right) : row?.side && s.tick - row.since < STAYS ? row.side : 1
}
/** So many ticks his own lens stays on the side on which it got him back. */
const STAYS = 210
const rightOf = (k: Shot): number => (k.kind === 'stands' ? besides(STANDS[k.side]!) : k.side % 2 ? 1 : -1)
const besides = ({ at, him, yaw, rail, goes }: (typeof STANDS)[number]): number => { const x = at[0] - (rail || goes ? 0 : him[0]), z = at[2] - (rail || goes ? 0 : him[2]); return Math.sign(x * Math.sin(yaw) + z * Math.cos(yaw)) || 1 }
/** So many ticks after he has his own lens back it is decided on which side that shall be when the next of them comes; and how open it is behind him, seen from that side, 0 to 1. */
const WISHES = 264
function opens(w: World, s: State, side: number): number {
  const { at, yaw, v } = s.ride, far = Math.max(5, v) * 3, [x, z] = [Math.cos(yaw), -Math.sin(yaw)], o: V3 = [at[0] + x * far + Math.sin(yaw) * side * 9, at[1] + 2, at[2] + z * far + Math.cos(yaw) * side * 9]
  return clamp((0.03 - skyline(w, o, Math.atan2(Math.cos(yaw) * side, -Math.sin(yaw) * side))) / 0.12)
}
const SPECIAL = ['side', 'front', 'above', 'face'] as const
/** So many ticks before one is over it looks for the next, if that comes at once. */
const AHEAD = 42

export function step(r: Rules, s: State, w: World): void {
  const was = r.shot
  // (Where leaves stand that may hide her.)
  if (watched(s)) learns(w, s.tick)
  next(r, s, w)
  if (r.shot && r.shot !== was) r.shot = casts(r, s, w, r.shot)
  acts(r, s)
}
/** From where one sees him wake and the hut beside him: the hut lies as far to the one side of the picture as he does to the other, and nothing with an edge is behind his head. So far off, so high, and that many radians from there: with more than that the hut is out of the picture. */
const WAKES = { beside: 0.72, nose: 1.3, far: [8, 6.6, 9.6], up: [2.5, 3.6], turns: [0, 0.16, -0.2, -0.4] } as const
/** What one is to see of the hut. */
const ROOF: V3 = [0, 74, 20]
function wakesTo(s: State, w: World): Shot | null {
  const { at, yaw } = s.ride, way = pilots.get(s)!.way(), ways = [4, 9, 15].map((d) => on(way, d)), hut = Math.atan2(-at[2], -at[0]), see = sightOf(w, s), meets = meetsFor(w, s, true)
  let best: { k: Shot; dear: number } | null = null
  for (const [side, { dawn }] of STANDS.entries()) if (dawn) for (const turn of WAKES.turns) for (const far of WAKES.far) for (const up of WAKES.up) {
    const a = hut - (WAKES.beside + turn) * dawn, off: V3 = [-Math.cos(a) * far, up, -Math.sin(a) * far], o = add(at, off)
    if (!room(w, o) || !sees(w, see, o, at)) continue
    // He rolls on, and it goes along with him: through no bank and behind no trunk.
    const hid = ways.filter((p) => { const q = add(p, off); return !room(w, q) || !sees(w, see, q, p) }).length
    // The hut is in it and not behind a hill or an anthill, and no leaves are before it nor before him, now and nine metres on.
    const k: Shot = { kind: 'stands', tick: s.tick, long: STANDS[side]!.long, side, way: [at, at], u: 0, hid: 0, off }
    const lost = [at, ways[1]!].reduce((n, p) => { const l = seenBy({ ...s, ride: { ...s.ride, at: p } } as State, k), q = add(p, off), roof = w.solid.ray(q, ROOF); return n + +(!!roof && Math.hypot(roof.at[0], roof.at[2]) > 62) + +hidden(w, l, add(p, [0, 2.6, 0])) + 0.5 * +hidden(w, l, mix3(q, ROOF, 0.15)) }, 0)
    // Three quarters round from his nose, on the side to which that points: nearer to it he has the hut behind him, and from the other side one sees the back of his head while he looks home.
    const nose = Math.acos(clamp(-(Math.cos(yaw) * Math.cos(a) - Math.sin(yaw) * Math.sin(a)), -1, 1))
    const dear = 0.4 * hid + 0.7 * lost + 0.25 * Math.abs(nose - WAKES.nose) + Math.abs(turn) + 0.6 * bars(s, meets, o, [0, 0, 0]) + 0.08 * (up - WAKES.up[0]) + 0.05 * Math.abs(far - WAKES.far[0])
    if (!best || dear < best.dear) best = { dear, k }
  }
  return best?.k ?? null
}
/** So many ticks after his eyes have begun to fall shut it is morning (day.ts, a tick or two before that), and dark for a moment: then is the cut. */
const DARK = 52
function next(r: Rules, s: State, w: World): void {
  const row = (r.row ??= { since: s.tick, was: [] }), k = r.shot
  if (!watched(s)) return void Object.assign(r, { shot: null, row: { ...row, since: s.tick } } satisfies Partial<Rules>)
  if (r.dawn && s.tick - r.dawn === DARK) { const it = wakesTo(s, w); if (it) return void (r.shot = it) }
  const ends = (next: Shot | null = null): void => void Object.assign(r, { shot: next, row: { ...row, since: s.tick, was: (k && k.kind !== 'other' ? [k.kind, ...row.was] : row.was).slice(0, 6), ...(k && { side: rightOf(k) }) } } satisfies Partial<Rules>)
  const stand = (i: number): Shot => ({ kind: 'stands', tick: s.tick, long: STANDS[i]!.long, side: i, way: [s.ride.at, s.ride.at], u: 0, hid: 0 })
  const { at, v } = s.ride
  // These two see what nobody else does just then: how he falls, and how he goes up.
  const only = s.hang ? -1 : STANDS.findIndex(({ him, near, falls, rail }) => flat(him, at) < near && (rail ? s.rail?.id === rail : falls && at[1] < falls[0] && at[1] > falls[1] && (!!s.fall || (s.ride as Wheel).air > 0)))
  if (k) {
    if (s.tick % 4 === 0) k.hid = sees(w, sightOf(w, s), where(k, s), at) ? 0 : k.hid + 4
    const gone = s.tick - k.tick, over = gone >= k.long
    if (k.kind === 'stands') return STANDS[k.side]!.falls || STANDS[k.side]!.rail ? only !== k.side || over ? ends() : undefined // (Where he leaps down towards us he may be in the air.)
      : over || (STANDS[k.side]!.now ? !!(s.fall || s.held || s.hang) : busy(r, s, w)) || k.hid >= GOES_BY ? ends() : undefined
    // He does not ride on rails.
    const last = (k.way.length - 1) * STEP, is = along(k.way, at, k.u + v * DT, 5), here = k.kind === 'other' && gone > SOON.ticks ? STANDS.findIndex(waits(at, s.ride.yaw)) : -1
    k.u += v * DT
    k.u += (is.u - k.u) * 0.1
    // He has turned towards it, and would fill the picture with his cheese.
    const near = flat(place(k, k.u), at) < CLOSE * Math.hypot(standOf(k).ahead, standOf(k).aside)
    if (busy(r, s, w) || k.hid >= 10 || near || is.far > 5 || k.u > last) return searches.delete(s), ends()
    if (here >= 0) return ends(stand(here))
    // After one of those one rides on with him on his other side, if it came while one saw him as always; and after that the next of them comes.
    const to = k.kind === 'other' ? SPECIAL : k.after ? null : (['other'] as const)
    if (to && gone === k.long - AHEAD) searches.delete(s), finds(r, s, w, to, [k.kind, ...row.was], Math.max(5, v) * AHEAD * DT, false)
    else if (to && gone > k.long - AHEAD && searches.has(s)) finds(r, s, w, to, [], 0, false)
    if (over) ends(k.kind === 'other' && free(s) < LONG * 60 ? null : begins(s, k.kind === 'other' || undefined))
    return
  }
  if (only >= 0) return void (r.shot = stand(only))
  if (busy(r, s, w)) return void (row.since = s.tick)
  // (One that somebody has put there is there once, and does not wait as long as the others.)
  const soon = s.tick - row.since < SOON.here || searches.has(s), here = STANDS.findIndex((k) => (!soon || k.now) && waits(at, s.ride.yaw)(k))
  if (here >= 0) return void (r.shot = stand(here))
  if (!searches.has(s) && s.tick % AGAIN) return
  // Where somebody has put one on his way he is seen from that side by then.
  if (s.tick % 30 === 0) { const way = pilots.get(s)!.way().slice(0, 18), put = STANDS.find(({ him, near, dawn }) => !dawn && way.some((p) => flat(him, p) < near && Math.abs(him[1] - p[1]) < 3)); if (put && besides(put) !== sideOf(s, r)) wishesSide(s, besides(put)) }
  // Whether more lies under the alp to his other side: then one goes over to that in good time, and sees him before it in the next of them.
  if (s.tick - row.since === WISHES) { const own = sideOf(s, r), [here, there] = [own, -own].map((k) => opens(w, s, k)) as [number, number]; if (there > here + 0.25) wishesSide(s, -own) }
  const { narrow } = pilots.get(s)!, nears = narrow < SOON.metres && narrow > Math.max(6, v) * 3.4, age = s.tick - row.since
  if (age < (nears ? SOON.ticks : USUAL) || (s.ride as Wheel).trouble || v < 3.5 || (free(s) < LONG * 60 && !nears)) return void searches.delete(s)
  if (finds(r, s, w, SPECIAL, row.was, 1.5, age > POOR.after)) r.shot = begins(s)
}

export function eye(r: Rules, s: State, own: Eye, shape: number): Eye | null {
  return r.shot && watched(s) ? from(r.shot, s, own, shape) : null
}
/** What one sees of him in that view. */
function from(k: Shot, s: State, own: Eye, shape: number): Eye {
  const v = standOf(k), at = where(k, s), tall = k.kind === 'stands' ? STANDS[k.side]!.tall : undefined, off = sub(s.fall?.him.at ?? s.ride.at, at), wide = fit(tall ? Math.min(v.wide, 2 * Math.atan(HIGH / (2 * tall * Math.hypot(...off)))) : v.wide, shape), him = himOf(s, 0, [0, 1, 0]), base = { ...own, at, up: [0, 1, 0] as V3, wide, both: true, near: undefined, on: add(s.ride.at, [0, 2, 0]), takes: v.takes, take: k.tick, soft: k.daw ? Math.min(v.soft, DAW.soft) : v.soft }
  const looks = ({ yaw, tilt, wide }: { yaw: number; tilt: number; wide: number }): Eye => ({ ...base, wide, aim: [at[0] + Math.cos(yaw) * 10, at[1] + Math.tan(tilt) * 10, at[2] + Math.sin(yaw) * 10] })
  // His face is most of it, with both his hands, what he stands on and all of whoever sits on him. The rest of him is out of it.
  if (k.kind === 'face') return { ...looks(portrait(at, him, shape, v.left, STANDS_ON)), part: true }
  // Falling he is not where his cheese would have him.
  return looks(s.fall ? { wide, ...composes(at, him, wide, shape, v.left) } : holdsAll(at, him, wide, shape, v.left, v.low))
}
/** He on his wheel, in metres, as he falls: with arms and legs away from him. */
const HIGH = 4.4
/** A portrait begins so high over the ground: a third of his cheese is in it. */
const STANDS_ON = 1.25

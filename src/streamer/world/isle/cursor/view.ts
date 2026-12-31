import { atIn, clamp, turned } from '../../../deadwatch/ending/mesh'
import { crownsOf, standsNear, type Crown } from '../../ride/crowns'
import { towerHigh } from '../../ride/hats'
import { wrap } from '../../ride/tuning'
import type { State, V3, World } from '../../types'
import { CURSOR, flat, type Folder } from './state'

// Where the eye goes when the arrow is after him, for the rules: they know what stands beside the road, and the eye (eye.ts) does not.

/** Seconds it takes to go round him. */
export const SWINGS = 0.85
/** On its way round it stays so near him: over the road, and not in the trees beside it. */
export const PASSES = 5.2
/** Half way round, 0 to 1 and back: how far it is from both ends. */
export const between = (u: number): number => Math.sin(clamp(u) * Math.PI) ** 0.7

export const inCrown = (t: Crown, [x, y, z]: V3, by: number): boolean => y > t.low - by && y < t.high + by && Math.hypot(x - t.x, z - t.z) < t.r + by

/** On which side of him it goes round: 1 his right, -1 his left. On both it could; it takes the one where less is in its way, in the time it needs. `back`: from before him to behind him. */
export function sideOf(s: State, w: World, back = false): 1 | -1 {
  const { at, yaw, v } = s.ride, [c, n] = [Math.cos(yaw), Math.sin(yaw)]
  const near = crownsOf(w).filter((t) => Math.hypot(t.x - at[0], t.z - at[2]) < 26)
  const blocks = (side: 1 | -1): number => [0.2, 0.35, 0.5, 0.65, 0.8].reduce((sum, u) => {
    const a = side * u * Math.PI, far = 8 + (PASSES - 8) * between(u), on = v * (back ? 1 - u : u) * SWINGS
    // From right behind him to right before him.
    const [ahead, right] = [on - Math.cos(a) * far, Math.sin(a) * far]
    const p: V3 = [at[0] + c * ahead + n * right, at[1] + 4, at[2] - n * ahead + c * right]
    const hit = near.some((t) => inCrown(t, p, 0.6)) || !!w.solid.ray([at[0] + c * on, at[1] + 2.4, at[2] - n * on], p, false, true)
    return sum + Number(hit)
  }, 0)
  return blocks(1) <= blocks(-1) ? 1 : -1
}

// ---- beside the folder

/** With a tower on his head the eye goes back, until the top of that is in the picture: so much. */
export const more = (s: State): number => clamp((towerHigh(s) - 2.2) / 3.4, 0, 2)
/** He is before the folder, so many metres from it, when the arrow strikes; and that the eye sees over the grass, whatever the ground does there. */
const OUT = 7, OVER = 2.7
/** Where it is, seen from the folder, when he has rolled on so many metres: a little back with him, so that the two stay in the picture. On the road itself it stays before him. */
export const backs = ([ahead, up, right]: V3, on: number): V3 => (Math.abs(right) < 6 ? [ahead + on, up, right] : [ahead + on * 0.55, up, right + Math.sign(right) * on * 0.35])

/** Everything that stands or lies about within `far` metres, awake or not, for an eye that is not to be in it and wants to see past it: each as a post as wide as it is. */
export function clutter(w: World, s: State, at: V3, far: number): Crown[] {
  const folk = w.actors.flatMap((a): Crown[] => {
    // Where he is now: whoever can be taken along is written down with no height at all, and so a cake on its table was in nobody's way, and stood before his face (2026-12-31).
    const me = s.cast[a.id] ?? a.begin(() => 0.5), is = a.where?.(me, w) ?? a.at, there: V3 = is[1] < -900 ? [is[0], w.solid.under(is[0], 1e3, is[2])?.y ?? at[1], is[2]] : is
    if (a.id === CURSOR || flat(there, at) >= far) return []
    const bodies = a.body?.(me) ?? []
    // Whoever has no body is a hat, or as large as one.
    if (!bodies.length) return [{ x: there[0], z: there[2], low: there[1] - 1, high: there[1] + 3.2, r: 1.4 }]
    return bodies.map(({ f: { o, x, y, z }, half: [a, b, c], shape }) => {
      const wide = (k: 0 | 1 | 2): number => (shape === 'ball' ? a : Math.abs(x[k]) * a + Math.abs(y[k]) * b + Math.abs(z[k]) * (shape === 'post' ? a : c))
      return { x: o[0], z: o[2], low: o[1] - wide(1), high: o[1] + wide(1), r: Math.min(4, Math.max(wide(0), wide(2))) }
    })
  })
  return [...standsNear(w, s, at, far).map((t) => ({ ...t, r: Math.min(t.r, 4) })), ...folk]
}
/** Whether that post stands between two points, or so near the way from one to the other. */
function hinders(t: Crown, a: V3, b: V3, by: number): boolean {
  const [dx, dz] = [b[0] - a[0], b[2] - a[2]], u = clamp(((t.x - a[0]) * dx + (t.z - a[2]) * dz) / (dx * dx + dz * dz || 1))
  return inCrown(t, [a[0] + dx * u, a[1] + (b[1] - a[1]) * u, a[2] + dz * u], by)
}
/** An eye there is over the ground and in nothing. */
export const free = (w: World, things: readonly Crown[], eye: V3): boolean => !things.some((t) => inCrown(t, eye, 1.2)) && (w.solid.under(eye[0], eye[1] + 6, eye[2])?.y ?? -Infinity) < eye[1] - 1.6 && !w.solid.touch(eye, 0.7).length

/** His left first: there he is to the left of the picture, and to the right of it may be a streamer's face. The best first: how far ahead of the folder, how far to its side. */
const PLACES = ([[8, 11.8], [9.6, 10.2], [8, 9.2], [6.4, 13], [11, 12.6], [13, 10.4], [11.5, 7.6]] as const).flatMap(([ahead, side]) => [[ahead, -side], [ahead, side]] as const)
  .sort((a, b) => Number(Math.abs(b[1]) > 8) - Number(Math.abs(a[1]) > 8) || a[1] - b[1])
/** And where everything is full, from the road itself. */
const ONIT = [12.5, -4.4] as const
/** For so many metres that he rolls on, all of it has to be seen. */
export const ROLLS = 8
/**
 * From where one sees best how it ends, at that folder: he before it, and between the two what comes through its flap. All of the way is tried, for as far as he will roll on: once it had only
 * been the first place, and just as the prize came the eye was in a mug, and another time under the ground (2026-12-30).
 */
export function besideIt(w: World, s: State, { at, yaw }: { at: V3; yaw: number }, things = clutter(w, s, at, 30)): { from: V3; room: number; /** For so many metres of ROLLS one sees all of it. */ good: number } {
  const f = turned(at, yaw), to = (p: V3): V3 => atIn(f, p), k = more(s)
  const sees = (p: V3, eye: V3): boolean => !w.solid.ray(to(p), eye, false, true) && !things.some((t) => hinders(t, to(p), eye, 0.25))
  /** The door, the arrow in it, and he, so far on. */
  const all = (from: V3, back: number, on: number): boolean => {
    const eye = to(backs(from, back))
    return free(w, things, eye) && ([[-1, 1.6, 0], [-1, 5.5, 0], [4, 2.6, 0], [OUT + on, 1.4, 0], [OUT + on + 1, 4.6 + k, 0]] as const).every((p) => sees(p, eye))
  }
  let best: { from: V3; room: number; good: number } | null = null, most = -1
  for (const [ahead, right] of PLACES) {
    const flat = to([ahead * (1 + 0.1 * k), 0, right * (1 + 0.13 * k)]), ground = w.solid.under(flat[0], at[1] + 7, flat[2])?.y ?? at[1]
    const from: V3 = [ahead * (1 + 0.1 * k), Math.max(3 + 0.4 * k, ground + OVER - at[1]), right * (1 + 0.13 * k)]
    // From high above one sees his hats, and not his face.
    if (from[1] > 6) continue
    if (!all(from, 0, 0)) continue
    // Back with him while it can; from there it only looks after him.
    let [room, good] = [0, 0]
    while (good < ROLLS && (room === good && all(from, good + 1, good + 1) ? ++room : all(from, room, good + 1))) good++
    // One that can go back with him a good way is better than one that has to stay.
    const much = good + Math.min(room, 4) * 0.5
    if (much > most) [best, most] = [{ from, room, good }, much]
    if (good === ROLLS && room >= 4) break
  }
  return best ?? { from: [ONIT[0] + 2 * k, 3 + 0.4 * k, ONIT[1]], room: 99, good: -1 }
}
/** How far he is from the folder: along the road, and to the side on which the eye is. */
export function before({ at, yaw, from }: Folder, [x, , z]: V3): { on: number; near: number } {
  const [c, n] = [Math.cos(yaw), Math.sin(yaw)], [dx, dz] = [x - at[0], z - at[2]]
  return { on: dx * c - dz * n, near: (dx * n + dz * c) * Math.sign(from[2]) }
}
/** Where the eye is now, and how many metres he has gone on without it. */
export function eyeAt(f: Folder, s: State): { at: V3; on: number; past: number } {
  const on = clamp(before(f, s.ride.at).on - OUT, 0, 16), back = Math.min(on, f.room ?? 3)
  return { at: atIn(turned(f.at, f.yaw), backs(f.from, back)), on: back, past: on - back }
}
/** He goes out of the picture, or into the lens. */
export const leaves = (f: Folder, s: State): boolean => eyeAt(f, s).past > 9 || flat(eyeAt(f, s).at, s.ride.at) < 5

/** By how much it turns round him on that side, from one way to look at him to another: from behind him to before him, round his right (1), the angle gets less on this map. */
export function turnsBy(from: number, to: number, side: 1 | -1): number {
  const short = wrap(to - from)
  return Math.abs(short) < 1.2 || Math.sign(short) === -side ? short : short - Math.sign(short) * 2 * Math.PI
}
/** On which side of him it gets back behind him from there: the shorter way first, for whoever stands there is not to be in the picture either. 0: on none. */
export function wayBack(w: World, s: State, [x, y, z]: V3, short: 1 | -1): 1 | -1 | 0 {
  const { at, yaw, v } = s.ride, things = clutter(w, s, at, 22), [c, n] = [Math.cos(yaw), Math.sin(yaw)], [dx, dz] = [x - at[0], z - at[2]]
  // Right behind him the way he looks is -yaw in the plane.
  const [a, r] = [Math.atan2(dz, dx), Math.hypot(dx, dz)], behind = Math.atan2(n, -c)
  const open = (side: 1 | -1): boolean => [0.08, 0.16, 0.24, 0.32, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].every((u) => {
    const turn = a + turnsBy(a, behind, side) * u, wide = r + (8 - r) * u, far = wide + (Math.min(wide, PASSES) - wide) * between(u), on = v * SWINGS * u
    const him: V3 = [at[0] + c * on, at[1] + 2.4, at[2] - n * on], eye: V3 = [at[0] + c * on + Math.cos(turn) * far, y + (at[1] + 4 - y) * u, at[2] - n * on + Math.sin(turn) * far]
    return !things.some((t) => inCrown(t, eye, 0.5)) && !w.solid.ray(him, eye, false, true) && !w.solid.touch(eye, 0.4).length
  })
  return open(short) ? short : open(-short as 1 | -1) ? (-short as 1 | -1) : 0
}

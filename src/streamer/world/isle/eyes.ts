import { moves, seen, stands } from '../film/coarse'
import { sunk } from '../hats/works/sea'
import { filled, past, sightOf } from '../ride/sight'
import { add, clamp, cross, dot, mix3, Sink, smooth, sub, unit } from '../../deadwatch/ending/mesh'
import { fit } from '../ride/lent'
import { waterAt } from '../ride/water'
import type { Eye, State, V3, World } from '../types'
import { between, stand } from './antics'
import { justThere } from './lift'
import { machineEye } from './machine'
import { skyEye } from './sky'
import { topOf } from './tower'
import type { Room } from './trashkeys'

/** A postcard: the eye goes back and up and opens, and he sits small in the corner of it. With a folder behind it, it only opens. */
function wider(w: World, s: State, eye: Eye, card: number): Eye {
  const him = s.ride.at
  const [x, z] = [eye.at[0] - him[0], eye.at[2] - him[2]]
  const back = (u: number): V3 => [him[0] + x * (1 + 0.32 * u), eye.at[1] + 2.4 * u, him[2] + z * (1 + 0.32 * u)]
  return { ...eye, at: back(w.solid.ray([him[0], him[1] + 2.2, him[2]], back(1.15)) ? 0 : card), aim: [eye.aim[0] - x * 0.6 * card, eye.aim[1] + 0.8 * card, eye.aim[2] - z * 0.6 * card], wide: eye.wide + 0.12 * card }
}

/** What he takes up in the pause, in metres: his cheese and the sign beside him; from the ground to over the sign; and how far to the right of him its middle is. */
const TAKES = { wide: 4.1, tall: 5, right: 0.7 }
/** From the ground to over his helmet: where not all of him fits, one sees his face and not the foot of his cheese. */
const CROWN = 4.5
/** The picture is at least so many metres high there, so that he does not fill it; and of its height the eye is so far away, for from nearer whatever
 * stands at the edge of it is drawn out. */
const HIGH = 9.4, TILE = 6, FAR = 1.4
/** Without the sign he takes up no more than his arms do. */
const broad = (room: Room): number => (room.bare ? 3.1 : TAKES.wide)

/** From `o`, so that so much of him is in the middle of this part of the picture; from too near he is larger than it. */
function into(own: Eye, o: V3, him: V3, tall: number, wants: number, room: Room, shape: number, over: V3 = [0, 0, 0]): Eye {
  const l = Math.hypot(him[0] - o[0], him[2] - o[2]) || 1
  const [x, z] = [(him[0] - o[0]) / l, (him[2] - o[2]) / l]
  // On a bank he and his cheese lean over: then he takes up more room, to that side.
  const leans = over[2] * x - over[0] * z
  const beside = room.x + room.w / 2 - 0.5
  // At the edge he takes up more room than in the middle.
  const high = Math.min(Math.max(wants, ((broad(room) + Math.abs(leans)) * (1 + (beside * shape * (wants / l)) ** 2)) / (room.w * shape)), l * 1.3)
  const right0 = (room.bare ? 0 : TAKES.right) + leans / 2
  const mid: V3 = [him[0] - z * right0, him[1] + Math.max(Math.min(tall, high * room.h) / 2, CROWN - (high * room.h) / 2), him[2] + x * right0]
  // How far beside the middle of the picture and above it, a metre before the eye.
  const [right, up] = [beside * shape * (high / l), (0.5 - room.y - room.h / 2) * (high / l)]
  const far = Math.hypot(mid[0] - o[0], mid[2] - o[2])
  const pitch = Math.atan((mid[1] - o[1]) / far / Math.cos(Math.atan(right))) - Math.atan(up)
  const yaw = Math.atan2(o[2] - mid[2], mid[0] - o[0]) + Math.atan(right * Math.cos(pitch))
  return { ...own, at: o, aim: [o[0] + Math.cos(yaw) * l, o[1] + Math.tan(pitch) * l, o[2] - Math.sin(yaw) * l], up: [0, 1, 0], wide: 2 * Math.atan(high / l / 2), on: him, still: true }
}

/** The window called Trash lies over most of the picture: he stands in what is left of it, all of him, and looks at whoever has stopped him. */
export function pauseEye(w: World, s: State, own: Eye, shape: number, room: Room = { x: 0.76, y: 0, w: 0.24, h: 1 }): Eye | null {
  if (s.foot) return null
  const { at, yaw } = s.ride
  const top = topOf(s).o, over: V3 = [top[0] - at[0], 0, top[2] - at[2]]
  const tall = Math.max(TAKES.tall, top[1] - at[1] + (s.load?.tall ?? 0) + 0.4)
  const high = Math.min(15, Math.max(room.tile ? TILE : HIGH, broad(room) / (room.w * shape), tall / room.h))
  // Lying or falling he is seen from where one saw him.
  if (s.fall) return into(own, own.at, s.fall.him.at, TAKES.tall, high, room, shape)
  const o = freeFrom(w, s, own, high * FAR, (from) => into(own, from, at, tall, high, room, shape, over), shape, tall)
  return into(own, o ?? own.at, at, tall, high, room, shape, over)
}

/** From in front of him, from beside him, from behind; nearer, where it is narrow all round; lower, and higher up, where something grows. */
const WAYS = [0, -1.3, 2, 4.6].flatMap((up) => [1, 0.75, 0.55].flatMap((near) => [0.5, -0.5, 1.4, -1.4, 2.4, -2.4].map((round) => ({ round, near, up })))).sort((a, b) => dear(a) - dear(b))
/** How little one likes it: his face from in front is what it is about, and he turns round only so far. */
function dear({ round, near, up }: { round: number; near: number; up: number }): number { return Math.abs(round) * 0.5 + (Math.abs(round) > 2 ? 1.2 : 0) + (1 - near) + Math.abs(up) * 0.22 }
/** So much of his face, of him and of the picture may be behind something; and so many places are looked at before the best of them is good enough. */
const HIDES = { face: 0.05, him: 0.2, picture: 0.15 }, LOOKS = 40
const found = new WeakMap<State, { key: string; at: V3 | null }>()
const room_ = new Sink()
/** Where nothing stands or lies between the two, solid or not: among flowers as tall as houses there was a petal over all of him (2026-12-31). Asked once, for in the pause nothing moves. Null: nowhere. */
function freeFrom(w: World, s: State, own: Eye, far: number, eyeFrom: (o: V3) => Eye, shape: number, tall: number): V3 | null {
  const { at, yaw } = s.ride, key = [s.tick, shape.toFixed(2), far.toFixed(1), ...at.map((x) => x.toFixed(1))].join(' ')
  const had = found.get(s)
  if (had?.key === key) return had.at
  const see = sightOf(w, s), full = filled(w, s), face: V3 = [at[0], at[1] + 2.2, at[2]], up = (h: number): V3 => [at[0], at[1] + h, at[2]]
  const about = [...stands(w, at, far + 2, new Map()), ...moves(w, null, s, own, room_, new Set())].filter(({ o, r }) => Math.hypot(o[0] - at[0], o[2] - at[2]) - r < far + 2)
  let [best, least, looks]: [V3 | null, number, number] = [null, Infinity, 0]
  for (const way of WAYS) {
    const a = yaw + way.round, l = far * way.near
    const o: V3 = [at[0] + Math.cos(a) * l, at[1] + 2.6 + way.up, at[2] - Math.sin(a) * l]
    if ((w.solid.under(o[0], at[1] + 9, o[2])?.y ?? -99) > o[1] - 0.6 || full(o, 0.5) || past(see, face, o) < 1) continue
    const eye = eyeFrom(o), head = seen(eye, about, { foot: up(2), top: up(3.5), half: 0.7, under: 0 }, shape)
    const all = head.hid < 0.5 ? seen(eye, about, { foot: at, top: up(tall), half: 0.7, under: 1.9 }, shape) : { hid: 1, near: 1 }
    if (head.hid < HIDES.face && all.hid < HIDES.him && all.near < HIDES.picture) {
      best = o
      break
    }
    const cost = head.hid * 3 + all.hid + all.near + dear(way) * 0.2
    if (cost < least) [best, least] = [o, cost]
    if (++looks >= LOOKS) break
  }
  found.set(s, { key, at: best })
  return best
}

/** Ticks for which he stops where he has brought somebody: one sees her get into her chair. */
export const HALT = 240
const halts = new WeakMap<State, { since: number; at: V3 | null }>()
/** From one side, he who has brought her and she who is there; null when nothing of it is new, or it cannot be seen. */
function thereEye(w: World, s: State, own: Eye, shape: number): Eye | null {
  const there = s.fall ? null : justThere(w, s, HALT)
  if (!there) return null
  const { at, yaw, v } = s.ride
  let here = halts.get(s)
  if (here?.since !== there.since) {
    // He rolls on a little before he stands.
    const on = (v * Math.abs(v)) / 9.2
    halts.set(s, (here = { since: there.since, at: stand(w, [at[0] + Math.cos(yaw) * on, at[1], at[2] - Math.sin(yaw) * on], there.at, there.faces) }))
  }
  if (!here.at) return null
  // And then nearer to whoever it is about, the smaller he is the more; he who has brought him stays at the edge of it.
  const t = (s.tick - there.since) / 60, u = clamp((t - 0.7) / 1.1), k = u * u * (3 - 2 * u) * clamp(0.78 - there.tall * 0.24, 0.2, 0.62), mid = between(at, there.at), to: V3 = [there.at[0], there.at[1] + Math.max(0.7, there.tall * 0.75), there.at[2]]
  // Not after somebody who flies off.
  const far = Math.hypot(there.at[0] - at[0], there.at[1] - at[1], there.at[2] - at[2]), in_ = k * clamp((28 - far) / 9)
  const e: Eye = { ...own, at: mix3(here.at, to, in_), aim: mix3(mid, to, Math.min(1, in_ * 1.3)), up: [0, 1, 0], wide: fit(0.9, shape), on: at }
  return holds(w, e, shape, far > 26 ? [at, add(at, [0, 1, 0], 4.2)] : [at, add(at, [0, 1, 0], 4.2), there.at, add(there.at, [0, 1, 0], there.tall)])
}
/** So near the edge of the picture they may be, 1 is the edge. */
const INSIDE = 0.8
/**
 * It turns and goes back until all of these are in the picture, whatever shape that has. He who had brought somebody had been out of it for two and a half seconds, on an upright telephone nearly every time: "it is the moment they
 * have worked for", and there was an empty hillside (2026-12-31).
 */
function holds(w: World, e: Eye, shape: number, them: readonly V3[]): Eye {
  const tan = Math.tan(e.wide / 2)
  let { at, aim } = e
  for (let i = 0; i < 24; i++) {
    const z = unit(sub(aim, at)), x = unit(cross(z, [0, 1, 0])), y = cross(x, z)
    let [l, r, b, t] = [Infinity, -Infinity, Infinity, -Infinity]
    for (const p of them) {
      const d = sub(p, at), deep = Math.max(0.5, dot(d, z)), u = dot(d, x) / deep / (tan * shape), v = dot(d, y) / deep / tan
      ;[l, r, b, t] = [Math.min(l, u), Math.max(r, u), Math.min(b, v), Math.max(t, v)]
    }
    // Only so far as it has to: whoever it is about stays nearer to the middle than he.
    const over = (low: number, high: number): number => (high - low > 2 * INSIDE ? (low + high) / 2 : Math.max(0, high - INSIDE) + Math.min(0, low + INSIDE))
    aim = add(at, unit(add(add(z, x, over(l, r) * tan * shape), y, over(b, t) * tan)), 10)
    if (r - l <= 2 * INSIDE && t - b <= 2 * INSIDE) break
    const back = add(at, z, -0.8)
    if (w.solid.touch(back, 0.5).length) break
    at = back
  }
  return { ...e, at, aim }
}

/** So deep the cheese is under, and the water is about to come to his face: then the eye goes down after him, and up again a little before that. From above his face had been a grey ghost under the water for as
 * long as it takes to go down a flat shore; from below he is in one piece, whatever of him is still out (draw/paint.ts). */
const DIVES = 2.45, RISES = 2.15
/** So near to the water's skin no eye stays, over it or under it: half of the picture would be on either side, and the edge of the water across his face. */
const SKIN = 0.35
/** So much water the eye wants over the ground, or it looks out of the sand. */
const ROOM = 1.35
const dives = new WeakMap<State, { tick: number; since: number; under: boolean; near: number }>()
/** Down on the ground of the sea it is down there with him, and he looms before the light from above. It goes under from one picture to the next, and only where there is water for it: on a steep
 * shore it had gone after him through the rock (2026-12-31). */
function deepEye(w: World, s: State, own: Eye, deep: number): Eye {
  const him = s.ride.at, level = him[1] + deep
  const at = (k: number): V3 => [him[0] + (own.at[0] - him[0]) * k, own.at[1], him[2] + (own.at[2] - him[2]) * k]
  const ground = (k: number): number => w.solid.under(at(k)[0], Math.max(level, own.at[1]) + 1, at(k)[2])?.y ?? -Infinity
  // As far behind him as there is water all the way.
  let room = 0.4
  while (room < 1 && ground(room + 0.1) < level - ROOM) room += 0.1
  let me = dives.get(s)
  if (!me || s.tick < me.tick || s.tick - me.tick > 60) dives.set(s, (me = { tick: s.tick, since: s.tick - 60, under: false, near: 1 }))
  const under = deep > (me.under ? RISES : DIVES) && (me.under || room > 0.55)
  if (under !== me.under) Object.assign(me, { under, since: s.tick, near: room })
  me.near = Math.min(room, me.near + (s.tick - me.tick) * 0.006)
  me.tick = s.tick
  if (!under) {
    // As he goes down it comes down to the water, but not into the shore behind him.
    const shore = w.solid.under(...own.at)?.y ?? -Infinity
    const low = Math.max(level + SKIN, Math.min(own.at[1], Math.max(level + 0.6, shore + 1.2)))
    return { ...own, at: [own.at[0], own.at[1] + (low - own.at[1]) * clamp((deep - 1) / 1.2), own.at[2]] }
  }
  const lies = Math.min(level - 0.9, Math.max(own.at[1], ground(me.near) + 0.6, him[1] + 1)), sinks = smooth((s.tick - me.since) / 40)
  const [x, , z] = at(me.near)
  return { ...own, at: [x, level - SKIN + (lies - level + SKIN) * sinks, z], aim: [own.aim[0], own.aim[1] + (him[1] + 2.4 - own.aim[1]) * 0.7, own.aim[2]] }
}

/** The eye on the island: his own, or that of whatever has him in its hands. For Game.eye. */
export function islandEye(w: World, s: State, own: Eye, card = 0, shape = 16 / 9): Eye | null {
  const held = machineEye(w, s) ?? skyEye(w, s, own.shape) ?? thereEye(w, s, own, shape)
  if (held) return held
  if (card > 0) return wider(w, s, own, card)
  const deep = s.fall ? 0 : sunk(s)
  if (deep > 1) return deepEye(w, s, own, deep)
  // He has fallen over down there and comes up without his bowl: the eye is over the water at once, and does not lie in its skin.
  const me = s.fall && dives.get(s), level = me && s.tick - me.tick < 400 ? waterAt(w, s.fall!.him.at[0], s.fall!.him.at[2]) : null
  return level !== null && own.at[1] < level + 0.7 ? { ...own, at: [own.at[0], level + 0.7, own.at[2]] } : null
}

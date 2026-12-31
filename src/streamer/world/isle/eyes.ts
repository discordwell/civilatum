import { Sink } from '../../deadwatch/ending/mesh'
import { moves, seen, stands } from '../film/coarse'
import { eyeUnder, sunk } from '../hats/works/sea'
import { filled, past, sightOf } from '../ride/sight'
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
export const HALT = 150
const halts = new WeakMap<State, { since: number; at: V3 | null }>()
/** From one side, he who has brought her and she who is there; null when nothing of it is new, or it cannot be seen. */
function thereEye(w: World, s: State, own: Eye): Eye | null {
  const there = s.fall ? null : justThere(w, s, HALT)
  if (!there) return null
  const { at, yaw, v } = s.ride
  let here = halts.get(s)
  if (here?.since !== there.since) {
    // He rolls on a little before he stands.
    const on = (v * Math.abs(v)) / 9.2
    halts.set(s, (here = { since: there.since, at: stand(w, [at[0] + Math.cos(yaw) * on, at[1], at[2] - Math.sin(yaw) * on], there.at) }))
  }
  return here.at && { ...own, at: here.at, aim: between(at, there.at), up: [0, 1, 0], wide: 0.9, on: at }
}

/** The eye on the island: his own, or that of whatever has him in its hands. For Game.eye. */
export function islandEye(w: World, s: State, own: Eye, card = 0): Eye | null {
  const held = machineEye(w, s) ?? skyEye(w, s, own.shape) ?? thereEye(w, s, own)
  if (held) return held
  if (card > 0) return wider(w, s, own, card)
  // Down on the ground of the sea it is down there with him, and he looms before the light from above.
  const deep = sunk(s)
  if (deep > 1.8) {
    const under = s.ride.at[1] + deep - 0.9, u = Math.min(1, (deep - 1.8) / 1.4)
    const y = Math.min(own.at[1], Math.max(s.ride.at[1] + 1, under))
    const high = own.at[1] + (y - own.at[1]) * u
    // A hand before it is there: under water nobody sees for a moment as in the air.
    eyeUnder.set(s, high < s.ride.at[1] + deep + 0.15)
    return { ...own, at: [own.at[0], high, own.at[2]], aim: [own.aim[0], own.aim[1] + (s.ride.at[1] + 2.4 - own.aim[1]) * u * 0.7, own.aim[2]] }
  }
  if (deep) eyeUnder.set(s, false)
  return null
}

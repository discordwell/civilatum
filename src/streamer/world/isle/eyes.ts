import { moves, seen, stands, type Chunk } from '../film/coarse'
import { sunk } from '../hats/works/sea'
import { towerHigh } from '../ride/hats'
import { filled, past, sightOf } from '../ride/sight'
import { add, clamp, cross, dot, mix3, mul, Sink, smooth, sub, unit } from '../../deadwatch/ending/mesh'
import { fit } from '../ride/lent'
import { waterAt } from '../ride/water'
import type { Eye, State, V3, World } from '../types'
import { between } from './antics'
import { justThere, meOf } from './lift'
import { machineEye } from './machine'
import { skyEye } from './sky'
import { topOf } from './tower'
import type { Room } from './trashkeys'

/** A postcard: the eye goes back and up and opens a little, and there is land all round him. With a folder behind it, it only opens. */
function wider(w: World, s: State, eye: Eye, card: number): Eye {
  const him = s.ride.at
  const [x, z] = [eye.at[0] - him[0], eye.at[2] - him[2]]
  const back = (u: number): V3 => [him[0] + x * (1 + 0.2 * u), eye.at[1] + 0.5 * u, him[2] + z * (1 + 0.2 * u)]
  return { ...eye, at: back(w.solid.ray([him[0], him[1] + 2.2, him[2]], back(1.15)) ? 0 : card), aim: [eye.aim[0] - x * 0.6 * card, eye.aim[1] + 0.6 * card, eye.aim[2] - z * 0.6 * card], wide: eye.wide + 0.06 * card }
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
/** Whoever is nearer than this to him, in metres, is in one picture with him. */
const PAIR = 30
/** From where one sees the two: so far round whoever has been brought, from behind that one (0, he looks at us over its head) to beside them; so high; and how high. */
const PAIRS = [0.9, 0.6, 1.25, 0.35, 1.6, 2].flatMap((round) => [1, -1].flatMap((side) => [1.5, 3.2, 5.4].map((up) => ({ round: round * side, up }))))
/** So many of them it looks at in a tick, once it knows what stands about there; and what of a face may be behind something before it looks on for a better one. */
const LOOKS_A_TICK = 2, FREE = 0.06
/** How little one likes a place: from a little behind whoever has been brought one sees both faces best; not from high up; and not from half round the two of them, for there the eye is not. */
const unloved = (round: number, up: number, turn: number): number => Math.abs(Math.abs(round) - 0.9) + up * 0.16 + Math.abs(Math.atan2(Math.sin(turn), Math.cos(turn))) * 0.45
/** Whoever gets off goes from here to there: right past an eye that stands beside that way. */
function goesPast(o: V3, from: V3, to: V3, tall: number): boolean {
  const d = sub(to, from), u = clamp(dot(sub(o, from), d) / (dot(d, d) || 1)), p = add(from, d, u)
  return Math.hypot(o[0] - p[0], o[1] - p[1] - tall / 2, o[2] - p[2]) < 3.4
}
/** What goes about by itself is open on one side only: from behind it one saw a carton and nobody in it (Lift.moves). `a`: from there to the eye, as an angle on the map. */
const shut = (a: number, faces: number | undefined): number => (faces === undefined || Math.cos(a + faces) > 0.45 ? 0 : 0.5)
/** Whoever waited there comes to meet the two: ticks after which it looks once more, and what may be before a face then; seconds in which it goes over to a better place. */
const AGAIN = [45, 100, 160], HIDDEN = 0.25, OVER = 0.7
/** Whoever is at home within so many metres of there belongs to it: the mother duck has crossed a road. */
const HERS = 12
interface Pair {
  since: number; tick: number
  /** What stands there, and what moves; and the world with nobody in it but those near by, and with nobody but whoever waited there: they do what they do for whoever looks, wherever that is (feasts.ts). */
  about: Chunk[]; moving: Chunk[]; near: World; hers: World
  /** Its places, the best first. */
  ways: typeof PAIRS
  next: number; cost: number; best: V3 | null; again: number
  /** Where the eye is, where it came from, and since when. */
  o: V3 | null; from: V3 | null; went: number
}
const pairs = new WeakMap<State, Pair>()
/** So far a lens opens: in a wide window, and upright, where it has to for two beside each other. */
const opens = (shape: number): number => (shape < 1 ? 1.85 : 1.3)
/** From one point the two of them, from their feet to over their heads, whatever shape the window has; `walks`: she is not there yet, but here. `needs`: so wide a lens it takes to have both, though none opens as far. */
export function both(own: Eye, o: V3, a: V3, high: number, b: V3, tall: number, shape: number, walks: V3 = b): Eye & { needs: number } {
  // Whoever comes past right before the eye is let go: it had turned after them into the sky, and opened to ninety-nine degrees (2026-12-31).
  const passes = 1 - smooth((Math.hypot(walks[0] - o[0], walks[1] + tall / 2 - o[1], walks[2] - o[2]) - 3.2) / 2.6), goes = mix3(walks, b, passes)
  const points = [[a, high, 1], [b, tall, Math.max(0.5, tall * 0.4)], [goes, tall, Math.max(0.5, tall * 0.4)]].flatMap(([p, h, r]) => { const [x, y, z] = p as V3, l = Math.hypot(x - o[0], z - o[2]) || 1, [ax, az] = [(-(z - o[2]) / l) * (r as number), ((x - o[0]) / l) * (r as number)]; return [-1, 1].flatMap((k) => [y - 0.2, y + (h as number)].map((v): V3 => [x + ax * k, v, z + az * k])) })
  const start = between(a, b), l = Math.max(2, Math.hypot(start[0] - o[0], start[1] - o[1], start[2] - o[2]))
  let f = unit(sub(start, o)), needs = 0.6
  // It looks at the middle of all of them as they are in the picture, and not in the world. In angles, so that it finds it from between the two as well.
  for (let i = 0; i < 4; i++) {
    const flat = Math.hypot(f[0], f[2]) || 1, r: V3 = [-f[2] / flat, 0, f[0] / flat], u = cross(r, f)
    const all = points.map((p) => { const e = sub(p, o), far = dot(e, f); return [Math.atan2(dot(e, r), far), Math.atan2(dot(e, u), Math.max(1, far))] as const })
    const [left, right, low, top] = [Math.min(...all.map((q) => q[0])), Math.max(...all.map((q) => q[0])), Math.min(...all.map((q) => q[1])), Math.max(...all.map((q) => q[1]))]
    const [aside, over, half] = [(left + right) / 2, (low + top) / 2, Math.min(1.5, (right - left) / 2)]
    f = unit(add(add(mul(f, Math.cos(aside) * Math.cos(over)), r, Math.sin(aside) * Math.cos(over)), u, Math.sin(over)))
    needs = 2 * Math.atan(Math.max(Math.tan((top - low) / 2), Math.tan(half) / shape) * 1.22)
  }
  const aim = add(o, f, l)
  // What has to stay in sight begins before the nearer one: whoever is nearer than that and large is left out by the painter (draw/way.ts), and it had been Grandma herself.
  const [p, q] = [a, b].map((e): V3 => [e[0] - o[0], e[1] + 1.5 - o[1], e[2] - o[2]]) as [V3, V3], d = Math.hypot(...p) < Math.hypot(...q) ? p : q, k = Math.max(0.3, 1 - 1.6 / (Math.hypot(...d) || 1))
  return { ...own, at: o, aim, up: [0, 1, 0], wide: clamp(needs, 0.5, opens(shape)), needs, on: [o[0] + d[0] * k, o[1] + d[1] * k, o[2] + d[2] * k], both: true }
}
/** He who has brought her and she who is there, both of them for as long as it lasts, their faces and nothing before them: "Grandma gets to her deck chair, and the picture looks through the legs of a bench" (a
 * stranger, 2026-12-31). What is drawn is asked, solid or not, a little in each tick, while he still rolls to a stop. Null when nothing of it is new, or the two are too far apart. */
function thereEye(w: World, s: State, own: Eye): Eye | null {
  const there = s.fall ? null : justThere(w, s, HALT)
  if (!there) return null
  const { at, yaw, v } = s.ride, shape = own.shape ?? 16 / 9, high = CROWN - 0.3 + towerHigh(s), its = there.at
  if (Math.hypot(its[0] - at[0], its[1] - at[1], its[2] - at[2]) > PAIR) return null
  let me = pairs.get(s)
  if (me?.since !== there.since) {
    // All that stands there in one tick, and all that moves in the next: together they take as long as a picture.
    const within = (from: number, to: number): World => ({ ...w, loose: from ? w.loose : [], actors: w.actors.filter((a) => { const l = Math.hypot(a.at[0] - its[0], a.at[2] - its[2]); return l >= from && l < to }) })
    const way = Math.atan2(its[2] - at[2], its[0] - at[0]), here = Math.atan2(own.at[2] - its[2], own.at[0] - its[0]), dearer = ({ round, up }: (typeof PAIRS)[number]): number => unloved(round, up, way + round - here) + shut(way + round, there.faces)
    pairs.set(s, { since: there.since, tick: s.tick, about: stands(w, between(at, its), Math.hypot(its[0] - at[0], its[2] - at[2]) * 0.6 + 9, new Map()), moving: [], near: within(HERS, PAIR), hers: within(0, HERS), ways: [...PAIRS].sort((a, b) => dearer(a) - dearer(b)), next: 0, cost: Infinity, best: null, again: 0, o: null, from: null, went: 0 })
    return null
  }
  // He rolls on a little before he stands.
  const on = (v * Math.abs(v)) / 9.2, him: V3 = [at[0] + Math.cos(yaw) * on, at[1], at[2] - Math.sin(yaw) * on], far = Math.hypot(its[0] - him[0], its[2] - him[2])
  const stirs = (): void => void (me!.moving = moves(me!.near, null, s, own, room_, new Set()).map((c) => ({ ...c, data: c.data.slice(c.from, c.to), from: 0, to: c.to - c.from })))
  /** What one does not see of the two faces from there, 0 to 1; more when he would be small in it, or drawn out at the edge of a lens that is open too far. */
  const hides = (o: V3): number => {
    const eye = both(own, o, him, high, its, there.tall, shape), all = [...me!.about, ...me!.moving, ...moves(me!.hers, null, s, eye, room_, new Set())]
    const face = (p: V3, low: number, top: number, half: number): number => seen(eye, all, { foot: [p[0], p[1] + low, p[2]], top: [p[0], p[1] + top, p[2]], half, under: 0 }, shape).hid
    return Math.max(face(him, 2, 3.6, 0.7), face(its, there.tall * 0.35, there.tall, Math.max(0.3, there.tall * 0.25))) + (past(sightOf(w, s), [him[0], him[1] + 2.3, him[2]], o) < 1 ? 1 : 0) + Math.max(0, eye.needs - 1.15) * 0.8 + (eye.needs > opens(shape) + 0.05 ? 1 : 0)
  }
  const gone = Math.max(1, s.tick - me.tick), age = s.tick - there.since
  me.tick = s.tick
  if (me.o && me.again < AGAIN.length && age > AGAIN[me.again]!) {
    me.again++
    stirs()
    if (hides(me.o) > HIDDEN) Object.assign(me, { next: 0, cost: Infinity, best: null })
  } else if (me.next === 0) stirs()
  // The longer it looks the less it asks for: whoever has got off does not wait.
  const good = (): boolean => me!.cost <= FREE + me!.next * 0.012, looking = me.next < PAIRS.length && !good() && (!me.o || me.best !== me.o)
  for (let n = LOOKS_A_TICK * gone; n > 0 && looking && me.next < PAIRS.length && !good(); n--) {
    const { round, up } = me.ways[me.next++]!, back = 3.6 + there.tall * 1.3 + far * 0.12, a = (far > 0.5 ? Math.atan2(its[2] - him[2], its[0] - him[0]) : -yaw) + round
    const o: V3 = [its[0] + Math.cos(a) * back, Math.max(its[1], at[1] - 2) + up, its[2] + Math.sin(a) * back]
    if ((w.solid.under(o[0], o[1] + 3, o[2])?.y ?? -99) > o[1] - 0.6 || w.solid.touch(o, 0.6).length) continue
    const cost = hides(o) + me.next * 0.002 + shut(a, there.faces) + (goesPast(o, meOf(s, there.id)?.at ?? him, its, there.tall) ? 0.4 : 0)
    if (cost < me.cost) [me.cost, me.best] = [cost, o]
  }
  if (me.best && me.best !== me.o && (good() || me.next >= PAIRS.length) && me.cost < 1) Object.assign(me, { from: me.o, o: me.best, went: s.tick })
  if (!me.o) return null
  const k = me.from ? smooth((s.tick - me.went) / 60 / OVER) : 1
  const she = meOf(s, there.id)?.at
  return both(own, k < 1 ? mix3(me.from!, me.o, k) : me.o, at, high, its, there.tall, shape, she && Math.hypot(she[0] - its[0], she[1] - its[1], she[2] - its[2]) < PAIR ? she : its)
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
export function islandEye(w: World, s: State, own: Eye, card = 0): Eye | null {
  const held = machineEye(w, s) ?? skyEye(w, s, own.shape) ?? thereEye(w, s, own)
  if (held) return held
  if (card > 0) return wider(w, s, own, card)
  const deep = s.fall ? 0 : sunk(s)
  if (deep > 1) return deepEye(w, s, own, deep)
  // He has fallen over down there and comes up without his bowl: the eye is over the water at once, and does not lie in its skin.
  const me = s.fall && dives.get(s), level = me && s.tick - me.tick < 400 ? waterAt(w, s.fall!.him.at[0], s.fall!.him.at[2]) : null
  return level !== null && own.at[1] < level + 0.7 ? { ...own, at: [own.at[0], level + 0.7, own.at[2]] } : null
}

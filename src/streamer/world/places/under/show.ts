import { add, clamp, dice, dirIn, dot, len, sub, unit, within, turned, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { blink } from '../../cast/craft/alive'
import type { State, Wires } from '../../types'
import { armBones, bodyBones, eyeBones, headBones, models, pawBones, POSES, SHOULDER, type Cat, type PoseId } from './cat'
import { comes, headAt, lastsOf, SEATS, sized, stand, T, type CatMe, type Push, type Wave } from './mind'
import { NO_CAT } from './wires'

// How the cat looks at a tick: all of it comes from the State, and a film tells it again.

type Body = Wires['bodies'][number]
export interface Seen { bodies: Body[]; lines: { data: Float32Array; at?: V3; frame?: Float32Array }[]; touches: Wires['touches'][number][]; /** Its eyes, if they are open, and how far. */ eyes: { at: V3; open: number } | null }

const soft = (x: number): number => { const u = clamp(x); return u * u * (3 - 2 * u) }
const ease = (t: number, from: number, to: number): number => soft((t - from) / (to - from))
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** Which way a head looks: to its left, up, and tilted. */
interface Turn { yaw: number; nod: number; cock: number }
const towards = (f: Frame, o: V3, p: V3): Turn => {
  const d = unit(sub(p, add(f.o, dirIn(f, o)))), [x, y, z] = [dot(d, unit(f.x)), dot(d, unit(f.y)), dot(d, unit(f.z))]
  return { yaw: Math.atan2(-z, x), nod: Math.asin(clamp(y, -1, 1)), cock: 0 }
}
const within_ = (t: Turn, mid: number, side: number, low: number, high: number): Turn => ({ yaw: mid + clamp(wrap(t.yaw - mid), -side, side), nod: clamp(t.nod, low, high), cock: t.cock })
const mix = (a: Turn, b: Turn, u: number): Turn => ({ yaw: a.yaw + (b.yaw - a.yaw) * u, nod: a.nod + (b.nod - a.nod) * u, cock: a.cock + (b.cock - a.cock) * u })
/** How far its pupils go after what its head does not reach. */
const rest = (a: Turn, b: Turn): readonly [number, number] => [clamp(-wrap(a.yaw - b.yaw) * 0.5, -0.24, 0.24), clamp((a.nod - b.nod) * 0.5, -0.2, 0.2)]

/** Now and then it closes its eyes slowly and opens them again: that is what a cat does when it likes somebody. */
const slowly = (now: number): number => { const t = (now + 2.2) % 7.4; return Math.max(ease(t, 0, 0.35) * (1 - ease(t, 0.6, 1.1)), blink(now, 3)) }
/** One ear at a time turns to where something might have been. */
const twitch = (now: number, k: number): number => { const n = Math.floor(now / 1.7), t = now / 1.7 - n; return Math.floor(dice(n + 5) * 3) === k ? 0.8 * ease(t, 0.05, 0.14) * (1 - ease(t, 0.5, 0.75)) : 0 }
const tap = (now: number, awake: boolean): number => { const t = now % (awake ? 1.9 : 5.3); return ease(t, 0, 0.12) * (1 - ease(t, 0.2, 0.5)) * (awake ? 1 : 0.6) }

const whole = ({ o, x, y, z }: Frame): Float32Array => Float32Array.from([...x, 0, ...y, 0, ...z, 0, ...o, 1])
function foot(cat: Cat, f: Frame, out: Seen): void {
  out.bodies.push({ mesh: cat.paw, bones: pawBones(f) })
  out.lines.push({ data: cat.toes, frame: whole(f) })
}
function head(cat: Cat, f: Frame, o: V3, turn: Turn, ears: readonly [number, number], gaze: readonly [number, number], pupil: number, open: number, out: Seen): void {
  const h = within(f, turned(o, turn.yaw, turn.cock, turn.nod)), rows = headBones(h, ears)
  out.bodies.push({ mesh: cat.head, bones: rows })
  out.lines.push({ data: cat.pen, frame: whole(h) })
  for (const side of [1, -1] as const) {
    const bones = eyeBones(h, side)
    out.bodies.push({ mesh: cat.eye, bones, eye: { gaze: [gaze[0], gaze[1], pupil, open], shines: 1, side } })
    // Its eyes light its own nose a little.
    if (open > 0.05) out.touches.push({ at: add([bones[3]!, bones[7]!, bones[11]!], [bones[2]!, bones[6]!, bones[10]!], 0.5), far: 2.3, age: 0, much: 0.42 * open })
  }
  // And a little of the rest of its head, its ears too: one is never quite sure how much one sees of it.
  if (open > 0.05) out.touches.push({ at: add(add(h.o, h.x, 0.5), h.y, 0.9), far: 4.8, age: 0, much: 0.21 * open })
  const mid = add(h.o, h.x, 1.4)
  if (open > 0.05) out.eyes = { at: mid, open }
}
/** From light, 0 to 1, to how wide its pupils are. */
const wide = (light: number): number => 0.62 - 0.5 * light

function sitting(cat: Cat, c: CatMe, waves: readonly Wave[], s: State, out: Seen): void {
  const seat = SEATS[c.seat]!, f = sized(turned(seat.at, seat.yaw)), pose = POSES[seat.pose], now = s.tick / 60, at = headAt(c), him = s.fall?.him.at ?? s.ride.at, awake = c.woke > 0 && s.tick >= c.woke, lasts = lastsOf(c, s.tick), till = lasts * 60
  // While a squeak is on it, it looks at something else, and it was in time; only when it first wakes does it look at him.
  let [minds, light] = [1, 0]
  for (const v of waves) {
    const t = s.tick - comes(v, at)
    light = Math.max(light, t < 0 ? 0 : ease(t, 0, 7) * (1 - 0.8 * ease(t, till * 0.4, till)))
    if (comes(v, at) > c.woke - 20) minds = Math.min(minds, t < 0 ? 1 - ease(t, -13, -4) : ease(t, till - 30, till + 14))
  }
  const base: Turn = seat.pose === 'asleep' ? { yaw: -0.75, nod: 0.16, cock: -0.06 } : { yaw: 0, nod: 0, cock: 0 }, [mid, side] = seat.pose === 'asleep' ? [-0.6, 1.1] : [0, 1.5]
  const to = towards(f, pose.head.o, add(him, [0, 2.4, 0])), near = within_(to, mid, side, -0.7, 0.6)
  const away = seat.pose === 'asleep' ? within_({ ...towards(f, pose.head.o, seat.sees), cock: 0 }, mid, 0.9, -0.3, 0.5) : within_({ ...towards(f, pose.head.o, seat.sees), cock: 0.1 }, 0, 1.25, -0.5, 0.75)
  const rises = c.woke ? ease(s.tick, c.woke - 6, c.woke + 40) : 0
  const turn = mix(base, mix(away, near, minds), rises), o: V3 = seat.pose === 'asleep' ? add(pose.head.o, [0, 0.55 * rises, 0]) : pose.head.o
  const open = awake ? ease(s.tick, c.woke, c.woke + 26) * (1 - slowly(now)) * (c.next ? 1 - ease(s.tick, c.next - 13, c.next - 3) : 1) * (c.came ? ease(s.tick, c.came + 6, c.came + 20) : 1) : 0
  // The ear that is nearer to him has heard it.
  const heard = c.heard > 1 && !awake ? 1 : Math.max(0, 1 - (s.tick - c.bump) / 60), hears = (to.yaw < base.yaw ? 0 : 1), ears = [0, 1].map((k) => (awake ? twitch(now, k) + 0.1 : 0.12) + (k === hears && !awake ? 0.85 * heard : 0)) as [number, number]
  out.bodies.push({ mesh: cat.bodies[seat.pose], bones: bodyBones(seat.pose, f, Math.sin(now * (awake ? 1.9 : 1.35)), tap(now, awake)) })
  if (seat.pose === 'peeks') arm(cat, f, add(f.o, dirIn(f, [0.35, 0.42, 1.7])), out)
  head(cat, f, o, turn, ears, minds > 0.5 ? rest(to, near) : [0, 0], wide(light), open, out)
  for (const b of out.bodies) b.lasts = lasts
  // Whoever is beside it is a little light himself: else a black shape would stand before him.
  if (len(sub(him, at)) < seat.wide + 6) out.touches.push({ at: add(him, [0, 1, 0]), far: seat.wide + 6, age: 0, much: 0.45 })
  out.lines.push({ data: NO_CAT, at: add(seat.at, [0, HIGH[seat.pose], 0]) })
}
const HIGH: Record<PoseId, number> = { asleep: 6.7, sits: 12.4, steps: 11.2, peeks: 6 }

function arm(cat: Cat, f: Frame, paw: V3, out: Seen): void {
  const from = add(f.o, dirIn(f, SHOULDER)), wrist = add(add(paw, f.z, 0.6), [0, 0.12, 0]), to = sub(wrist, from), l = Math.hypot(...to)
  // Its elbow goes up and out, the more the nearer the paw is.
  const elbow = add(add(add(from, to, 0.45), [0, Math.max(1.2, 4.6 - 0.35 * l), 0]), f.z, 1.3), way = unit(sub(paw, elbow)), x = unit([way[0], way[1] * 0.35, way[2]]), z = unit([-x[2], 0, x[0]])
  out.bodies.push({ mesh: cat.arm, bones: armBones(from, elbow, wrist) })
  foot(cat, sized({ o: paw, x, y: [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]], z }), out)
}

function pushing(cat: Cat, p: Push, s: State, out: Seen): void {
  const t = s.tick - p.since, now = s.tick / 60, him = s.fall?.him.at ?? add(s.ride.at, [0, 2.4, 0]), over = p.off ? s.tick - p.off : -1
  if (over >= T.gone) {
    // It has come to the edge and looks after him, both ears forward, a paw on either side of its chin.
    const rim = add(p.from, p.way, dot(sub(edgeOf(p), p.from), p.way)), f = sized({ o: rim, x: p.way, y: [0, 1, 0], z: unit([-p.way[2], 0, p.way[0]]) }), u = ease(over, T.gone + 6, T.gone + 46), o: V3 = [-1.5 + 2.3 * u, 1.75 + 0.35 * (1 - u), 0]
    const to = towards(f, o, him), turn = within_(to, 0, 0.5, -0.62, 0.4)
    head(cat, f, o, { ...turn, cock: 0.16 * ease(over, 60, 90) }, [0, 0], rest(to, turn), 0.75, 1 - slowly((over - 80) / 60), out)
    out.touches.push({ at: add(rim, p.way, 3), far: 7.5, age: 0, much: 0.75 })
    for (const k of [1.9, -1.9]) foot(cat, { ...f, o: add(add(rim, f.z, k), [0, 0.45, 0]) }, out)
    return
  }
  const low = 7.2 * (1 - ease(t, T.rise, T.up)), f = stand(p, low), pose = POSES.peeks
  const k = p.touch ? s.tick - p.touch : -1, near = within_(towards(f, pose.head.o, him), 0, 1.2, -0.6, 0.5)
  // It looks at him; at the paw, as if it belonged to somebody else; at him again, and shuts its eyes for a moment; and then it pushes.
  const paw = within_(towards(f, pose.head.o, p.paw), 0, 1.2, -0.7, 0.5), looks = t > T.arm + 24 && !p.touch ? ease(t, T.arm + 24, T.arm + 40) * (1 - ease(t, T.touches - 26, T.touches - 8)) : 0
  const turn = mix(near, paw, looks), shut = k >= 0 ? ease(k, 14, 22) * (1 - ease(k, 27, 40)) : 0
  out.bodies.push({ mesh: cat.bodies.peeks, bones: bodyBones('peeks', f, Math.sin(now * 1.9), tap(now, true)) })
  if (t > T.arm - 20) arm(cat, f, p.paw, out)
  head(cat, f, pose.head.o, { ...turn, cock: 0.14 * ease(k, 0, 16) }, [0.05 + 0.5 * looks, 0], [0, 0], 0.42 + 0.5 * ease(k, 0, 40), ease(t, T.rise - 14, T.rise) * (1 - shut) * (over >= 0 ? 1 - ease(over, 2, T.gone - 1) : 1), out)
  // Where its paw is there is a little light, as wherever something is touched.
  if (t > T.arm) out.touches.push({ at: p.paw, far: 3.8, age: 0, much: 0.75 * ease(t, T.arm, T.arm + 30) }, { at: add(f.o, [0, low + 0.3, 0]), far: 5, age: 0, much: 0.6 })
}
/** The point of the edge he went over. */
const edgeOf = (p: Push): V3 => p.rim ?? p.from

/** Null as long as it is not modelled: that is done bit by bit while he comes near, and at once when there is light. */
export function seen(c: CatMe, waves: readonly Wave[], s: State): Seen | null {
  const cat = models(c.push || waves.length ? Infinity : 2.5)
  if (!cat) return null
  const out: Seen = { bodies: [], lines: [], touches: [], eyes: null }
  if (c.push) pushing(cat, c.push, s, out)
  else sitting(cat, c, waves, s, out)
  return out
}

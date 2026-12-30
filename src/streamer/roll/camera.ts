import { dot, sub, turned, type Frame, type V3 } from '../deadwatch/ending/mesh'
import { along, missed, passes } from './arcs'
import { aside, turnedFrom } from './aside'
import { courseOf, floor, gapAt, nextGap } from './course'
import { clamp, ease, mix, wrap } from './math'
import { overhead, wished } from './glitcheye'
import { point, spotAt } from './model'
import { apart } from './pose'
import type { Course, Fall, Look, Shot, Spot, State } from './types'

// The eye: no perspective, from the open side and a little above, his feet always at the same spot of the picture. Where it
// looks comes from the state alone; it only knows how wide it was, so that it can ease. The rules know nothing of it.

/** Heights of the picture in metres, for a ride of 9.1 (Feel.size moves them all). While he lies back in a long fall it stays
 * near him, and opens for the landing: at the well's 28 m he would be too small to be seen waiting. */
export const SIZE = { ride: 9.1, crouch: 8.6, lip: 12, slip: 11.5, lounge: 10, drop: 16, well: 28, whole: 40, top: 7 }
/** Where his feet are, in the picture: -1 to 1 from left to right and from bottom to top. */
export const FEET = { x: -0.36, y: -0.42 }
const DEEP = 90
/** How far down it looks. It is a lens (lens.ts): on him, below the middle of the picture, it looks down some eight degrees more. */
export const PITCH = 0.2

function ortho(f: Frame, width: number, height: number, depth: number, dx = 0, dy = 0) {
  const { x, y, z, o } = f
  const a = 2 / width, b = 2 / height, c = -2 / depth
  return new Float32Array([
    x[0] * a, y[0] * b, z[0] * c, 0,
    x[1] * a, y[1] * b, z[1] * c, 0,
    x[2] * a, y[2] * b, z[2] * c, 0,
    dx - dot(o, x) * a, dy - dot(o, y) * b, -dot(o, z) * c, 1,
  ])
}

/** Where a place in the world stands in the picture, 0 to 1 from its left and from its top: for words laid over it. */
export function onPicture({ vp }: Shot, [x, y, z]: V3): { left: number; top: number } {
  const on = (row: number) => vp[row] * x + vp[4 + row] * y + vp[8 + row] * z + vp[12 + row]
  const deep = Math.max(0.1, on(3))
  const [u, v] = [on(0) / deep, on(1) / deep]
  return { left: 0.5 + u / 2, top: 0.5 - v / 2 }
}

/** What is at this height at x of the way is in the picture, and not round the bend behind the Heap. */
export function inPicture(shot: Shot, c: Course, x: number, y: number) {
  const p = point(c, x, y)
  const { left, top } = onPicture(shot, p)
  return left > 0 && left < 1 && top > 0 && top < 1 && (c.id === 'test' || p[0] * shot.eye[0] + p[2] * shot.eye[2] > 0)
}

/** What it looks at, and where in the picture that is; in the Heap's own space, so that from one to the next it goes round it.
 * `feet` is how high the way is that he is on, when it looks elsewhere (Shot.aim). `home` has him ride on already. */
interface Aim { at: Spot; feet?: number; size: number; x: number; y: number; where: number; fit: number; home?: boolean }
/** The picture it is for: without motion, how wide for its height, a small one, which never opens further than `most`, how
 * high it was as he fell, and whether something this large is all in it, beside your face, when it looks there. */
interface View { calm: boolean; aspect: number; small: boolean; most: number; rode: number
  holds: (a: Aim, middle: V3, half: number) => boolean }
const blend = (a: Aim, b: Aim, u: number): Aim => u <= 0 ? a : u >= 1 ? b : {
  at: [mix(a.at[0], b.at[0], u), mix(a.at[1], b.at[1], u), mix(a.at[2], b.at[2], u)],
  feet: mix(a.feet ?? a.at[2], b.feet ?? b.at[2], u), size: mix(a.size, b.size, u), x: mix(a.x, b.x, u), y: mix(a.y, b.y, u),
  where: mix(a.where, b.where, u), fit: mix(a.fit, b.fit, u),
}
/** As he rides at x, his wheel this high. */
const ride = (c: Course, x: number, z: number, height: number): Aim =>
  ({ at: [c.shape.bearing(x), c.shape.rad(x) + z * 0.35, mix(floor(c, x), height, 0.54)], size: SIZE.ride, ...FEET, where: x, fit: 1 })

/** All of him over his feet, whichever way he is turned, and on his wheel; and what stands under the place he comes down on. */
const HIM = { up: 2.3, down: 0.5, rides: 4.4 }, STANDS = 3.1, WAGON = 2.4
/** Has all of him in it between two moments, down to the foot of what catches him if it is one of them. It looks down on
 * them, so what is further out stands lower in it. */
function stage(f: Fall, x: number, feet: number | undefined, from = 0, to = f.leaves): Aim {
  const rides = f.kind === 'up'
  const low = rides ? to : Math.min(to, f.hit)
  const a = along(f.mouse, from), b = along(f.mouse, low)
  const turn = mix(a.turn, b.turn, 0.7), out = mix(a.out, b.out, 0.5)
  const { y } = turned([0, 0, 0], turn - 0.4, -PITCH)
  const high = (t: number, up: number) => {
    const p = along(f.mouse, t)
    return dot(spotAt([p.turn, p.out, p.up + up]), y)
  }
  let top = -Infinity
  for (let t = from; t < to; t += 0.03) top = Math.max(top, high(t, rides ? HIM.rides : HIM.up))
  const under = rides ? 0 : to < f.hit || f.by === 'junk' ? HIM.down : f.kind === 'slip' ? STANDS : WAGON
  const foot = high(rides ? from : low, -under)
  const size = Math.max(SIZE.slip, (top - foot) * 1.05)
  // The place on that line round the Heap that lies in the middle.
  const middle = (top + foot) / 2 - dot(spotAt([turn, out, 0]), y)
  return { at: [turn, out, middle / y[1]], feet, size, x, y: 0, where: f.from, fit: 0 }
}

/** The same without motion: a still picture with the whole fall in it, or two where it is too deep for one (in the first
 * Grandma waves after him), and a cut to the place where he sits down as soon as all of him is in that. */
function still(f: Fall, start: Aim, end: Aim, x: number, { aspect, most, holds }: View): Aim {
  const t = f.time
  if (f.by === 'void') return t > f.leaves ? end : start
  const up = f.kind === 'up'
  const has = (at: number) => {
    const p = along(f.mouse, at)
    const half = up ? HIM.rides / 2 : (HIM.up + HIM.down) / 2
    return holds(end, spotAt([p.turn, p.out, p.up + half - (up ? 0 : HIM.down)]), half)
  }
  let back = f.seat
  while (back > f.leaves && has(back - 1 / 30)) back -= 1 / 30
  if (t >= back) return end
  // Down a long way the mist begins under him, so that one sees what he comes by.
  const long = f.kind === 'drop' || f.kind === 'well'
  const shows = (from: number, to: number) => stage(f, x, long ? along(f.mouse, Math.min(to, f.hit)).up : start.at[2], from, to)
  const all = shows(0, back)
  const high = Math.min(most, SIZE.drop)
  // Up the well he goes a good way round the Heap as well.
  if (f.kind === 'slip' || (all.size <= high && (!up || aspect > 1))) return all
  let half = missed(f) ? passes(f) + 0.4 : up ? f.seat * 0.3 : mix(f.hang, f.hit, 0.5)
  while (half < f.hit - 0.34 && shows(half, back).size > high * 1.04) half += 1 / 30
  return t < half ? shows(0, half) : shows(half, back)
}

/**
 * A fall. In a slip the eye stands still: he, the edge and what will catch him are all in the picture, and he falls through it.
 * Down a long way it goes with him, a little ahead. Then it is where he comes down before he is.
 */
function falling(c: Course, s: State, f: Fall, view: View): Aim {
  const { calm, aspect, small, most, rode } = view
  const t = f.time
  const { from } = f.mouse[0]
  const start = { ...ride(c, f.from, s.z, from[2] - 1.9 * s.radius), size: rode }
  const home = ride(c, f.to, 0, floor(c, f.to))
  // The Heap's turns lie over each other: the same place, counted on from where he fell.
  const end: Aim = { ...home, at: [from[0] + wrap(home.at[0] - from[0]), home.at[1], home.at[2]], home: calm }
  const back = f.seat - f.leaves
  // In half the stream your face takes the other side.
  const x = mix(-0.42, -0.2, ease((aspect - 0.9) / 0.5))
  if (f.by === 'floor') return end
  if (calm) return still(f, start, end, x, view)
  if (f.by === 'void') return blend(start, end, ease((t - f.leaves) / 0.4))
  if (f.kind === 'slip')
    return blend(blend(start, stage(f, x, start.at[2]), ease(t / 0.2)), end, ease((t - f.leaves) / (back + 0.05)))
  // Far enough ahead that one sees what is coming, and wider the longer he is under way.
  const far = f.kind === 'well' ? mix(SIZE.drop, SIZE.well, clamp((f.deep - 8) / 13)) : SIZE.drop
  const wide = (u: number) => Math.min(most, mix(SIZE.lounge, far, u))
  const seen = (at: number, u: number): Aim => {
    const p = along(f.mouse, Math.min(at, f.seat))
    // Never so far ahead that he himself goes out at the top.
    const least = along(f.mouse, Math.min(t, at)).up - (wide(u) * 0.46 - 2.3)
    return { at: [p.turn, p.out, Math.max(p.up, least) + 0.9], size: wide(u), x, y: 0.1, where: f.from, fit: 0 }
  }
  if (f.kind === 'up') return blend(blend(start, seen(t + 0.1, 0.7), ease(t / 0.4)), end, ease((t - f.seat + 0.6) / 0.6))
  // Wider for the landing; thrown up again he comes nearer. The longest one opens for Grandma, and is near him again.
  const opens = missed(f) ? 0.35 : Math.min(ease((t - f.hit + 0.7) / 0.5), 1 - 0.75 * ease((t - f.leaves) / (back * 0.6)))
  const lead = 0.2 * ease((t - f.hang) / 0.4) * (1 - ease((t - f.hit + 0.16) / 0.16)) + 0.1 * ease((t - f.leaves) / 0.3)
  const goes = seen(t + lead, opens)
  if (missed(f) && t < f.hit) {
    // He goes by her. The eye stays with her while she claps her hands shut, and then has both of them in it, and the canvas;
    // a small picture goes after him.
    const met = passes(f)
    const by: Aim = { ...seen(met, 0), size: SIZE.slip, y: 0.32 }
    const all = small ? seen(t + 0.2, 0.5) : stage(f, x, undefined, met)
    const her = blend(blend(start, seen(Math.min(met, t + 0.1), 0), ease(t / 0.4)), by, ease((t - met + 0.4) / 0.4))
    return blend(blend(her, all, ease((t - met - 0.4) / 0.3)), goes, ease((t - f.hit + 0.26) / 0.26))
  }
  return blend(blend(start, goes, ease(t / 0.4)), end, ease((t - f.seat + back * 0.45) / (back * 0.45)))
}

function riding(c: Course, s: State, { calm }: View): Aim {
  const w = ride(c, s.x, s.z, s.height)
  if (!calm) w.size = mix(SIZE.ride, SIZE.crouch, ease(s.charge))
  const gap = nextGap(c, s.x)
  if ((gap && (gap.from - s.x) / Math.max(1.5, s.speed) < 1.5) || (s.jumping && (gapAt(c, s.x) || s.vy > 4 || s.boost))) w.size = SIZE.lip
  if (s.goal && s.course === 'full') w.size = SIZE.top
  return w
}

/** What it wants to look at this moment. */
interface Want { at: V3; feet?: number; turn: number; size: number; x: number; y: number; where: number; fit: number; home?: boolean }
function wanted(s: State, view: View): Want {
  const c = courseOf(s)
  const { at, ...rest } = s.fall ? falling(c, s, s.fall, view) : riding(c, s, view)
  return { at: spotAt(at), turn: at[0], ...rest }
}

/** A blow is felt: the picture gives once and swings back, in shares of its height. */
const blow = (age: number, hard: number) => age < 0 || age > 0.5 ? 0 : hard * Math.exp(-age * 13) * Math.cos(age * 46)
function jolt(s: State) {
  const f = s.fall
  if (f) {
    const hard = f.by === 'canvas' ? 0.085 : f.by === 'car' ? 0.075 : f.by === 'void' ? 0 : 0.05
    return blow(f.time - f.hit, hard) + blow(f.time - f.seat, 0.022) + blow(f.time - f.scoop + 0.03, 0.03)
  }
  const landed = s.landed === s.reset ? 0 : 0.045
  return blow((s.tick - s.landed) / 60, landed) + blow((s.tick - s.thud) / 60, 0.009) + blow((s.tick - s.stopped) / 60, 0.03)
}

export function camera() {
  let tick = -1
  let size = 0
  let far = 0
  let rode = SIZE.ride
  const clear = aside()

  return (s: State, width: number, height: number, look: Look = {}): Shot => {
    const c = courseOf(s)
    const aspect = width / height
    const calm = !!look.calm
    const past = (s.tick - tick) / 60
    const fresh = tick < 0 || past < 0 || past > 1.5
    const time = fresh || calm ? Infinity : past
    tick = s.tick
    const small = (look.px ?? 600) < 300
    const k = s.feel.size / SIZE.ride
    const most = small ? 16 / k : Infinity
    if (!s.fall) rode = fresh ? SIZE.ride : size / k
    const tall = (a: { size: number }) => Math.max(Math.min(most, a.size) * k, 10.5 / aspect)
    const beside = overhead(s, look)
    const lay = <P extends Aim | Want>(a: P): P => clear(a, !!s.fall && !a.home, beside, aspect, time, s.goal)
    const holds: View['holds'] = (a, middle, half) => {
      const p = lay(a)
      const eye = turned(spotAt(a.at), a.at[0] - 0.4, -PITCH)
      const d = sub(middle, eye.o)
      const [high, wide] = [1 / tall(p), 1 / tall(p) / aspect]
      const [left, top] = [0.5 + p.x / 2 + dot(d, eye.x) * wide, 0.5 - p.y / 2 - dot(d, eye.y) * high]
      const over = (at: number, share: number, from: number, long: number) => at + half * share > from && at - half * share < from + long
      const { face } = beside
      return Math.abs(left - 0.5) < 0.5 - half * wide && Math.abs(top - 0.5) < 0.5 - half * high
        && !(face && over(left, wide, face.x, face.w) && over(top, high, face.y, face.h))
    }
    const want = lay(wished(s, wanted(s, { calm, aspect, small, most, rode, holds })))
    const { at, turn, x, y } = want

    const goal = tall(want)
    // A fall's views join on by themselves: where they look and how much they show belong together.
    size = fresh || calm || s.fall ? goal : size + (goal - size) * (1 - Math.exp(-time * 7))
    // Standing, or a while after the top, it draws back until the whole Heap is in the picture; the first key brings it back.
    const title = s.menu?.kind === 'title'
    const away = s.goal ? ease(((s.tick - s.goalTick!) / 60 - 5) / 4) : apart(s.still)
    const back = title ? 1 : small || s.fall ? 0 : calm ? +(away > 0.5) : away
    far = fresh || calm ? back : back > far ? back : Math.max(back, far - time * 2)
    const all = ease(far)
    const top = floor(c, c.long)
    const whole = Math.max(s.course === 'test' ? 19 : SIZE.whole, 48 / aspect)
    const high = mix(size, whole, all)

    const o: V3 = [mix(at[0], 0, all), mix(at[1], top * 0.45, all), mix(at[2], 0, all)]
    const view = turned(o, turn - 0.4 + turnedFrom(look) * all, -PITCH)
    return {
      vp: ortho(view, high * aspect, high, DEEP, mix(x, -0.16, all), mix(y, 0, all) - (calm ? 0 : jolt(s))),
      eye: view.z, aim: want.feet === undefined ? at : [at[0], want.feet, at[2]],
      size: high, where: want.where, fit: want.fit, far: all,
      roll: 0, inside: 0, night: 0, hub: [0, 0, 0],
    }
  }
}

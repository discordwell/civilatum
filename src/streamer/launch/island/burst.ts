import { add, cross, dice, hex, mix3, Sink as Draft, stamp, sub, unit, type Frame, type RGB, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import { shell } from '../../roll/head'
import { pair, standing, type Pose } from '../../roll/pose'
import { hatOf } from '../../world/hero/hats'
import { STUFF, type Shot, type State } from '../../world/types'
import { COMES, FIREWORKS, launch } from '../timing'
import { at, clamp, near, out, over, place, pop, right, round, sized, TAU, TOP } from './beats'
import { whole } from './mice'

// What flies: the light that goes out over the island when the button is down, rockets, his whole tower with the helmet at the
// bottom of it, like a cork; and who has been sitting under that helmet all the time.

const helmet = shell(0)
/** The helmet's brim over the soles of him who stands on the cheese. */
const BRIM = 2 + 0.73

const hats = new Map<string, Sink>(), draft = new Draft()
/** Made one a picture before they are needed (stage.ts): all thirty at the toss would be a hitch. */
export function hatPart(id: string): Sink {
  let p = hats.get(id)
  if (!p) {
    draft.clear()
    hatOf(id).draw(draft)
    hats.set(id, (p = Object.assign(Object.create(Draft.prototype) as Sink, { data: draft.data.slice(0, draft.n), n: draft.n })))
  }
  return p
}

/** Seconds the helmet is under way to Greg, and what draws it down. */
const TO_GREG = COMES.helmet - launch.toss, PULL = 15

/** The tower goes off. The helmet comes down on Greg, and stays. */
export function cork(sink: Sink, t: number, worn: readonly string[], crown: Frame | null): void {
  const since = t - launch.toss
  if (since < 0) return
  const u = clamp(since / TO_GREG)
  if (crown) {
    const from: V3 = [TOP[0], TOP[1] + BRIM, TOP[2]]
    const o = mix3(from, add(crown.o, crown.y, -0.1), u)
    const bonk = u === 1 ? Math.exp(-(since - TO_GREG) * 9) * Math.abs(Math.sin((since - TO_GREG) * 17)) * 0.5 : 0
    const f: Frame = u < 1 ? at([o[0], o[1] + 4 * 5.2 * u * (1 - u), o[2]], round(t), u * TAU * 2, 0) : { ...crown, o: add(o, unit(crown.y), bonk) }
    stamp(sink, helmet, sized({ o: f.o, x: unit(f.x), y: unit(f.y), z: unit(f.z) }, 0.65 + 0.35 * u))
  }
  if (since > 3) return
  const eye = round(launch.reveal + 0.3)
  let high = BRIM + 0.4
  worn.forEach((id, i) => {
    const k = 1 / (1 + 0.052 * i)
    // To both sides and away from the eye: before it they would hide who sits on his head.
    const aside = (i % 2 ? 1 : -1) * (0.7 + 3.6 * dice(i * 7 + 1)), away = 0.6 + 4 * dice(i * 9 + 4)
    const up = 9.5 + 0.4 * i + 3.5 * dice(i * 5 + 2)
    const o = place(eye, aside * since, -away * since, high + up * since - (PULL / 2) * since * since)
    high += (hatOf(id).tall - 0.02) * k
    stamp(sink, hatPart(id), at(o, since * (3 + 5 * dice(i + 3)), since * (dice(i * 3) - 0.5) * 9, since * (dice(i * 11) - 0.5) * 9), k * (1 + 0.25 * out(clamp(since * 3))))
  })
}

/** The one who drove him all the time: `top` is his head. And whoever watches to the end sees that that one is driven too. */
export function drivers(sink: Sink, s: State, t: number, top: V3): void {
  const up = pop(over(t, launch.reveal, 0.4))
  if (up <= 0.02) return
  const a = round(t), yaw = -(a - 0.12)
  const lifts = over(t, COMES.tiny, 0.34)
  const wave = Math.sin(t * 15)
  const p: Pose = { ...standing(), yaw: 0, turn: 0, nod: 0.12, up: 0.56 + 0.12 * Math.abs(Math.sin((t - launch.slam) * (Math.PI / 0.4))), ears: 0.7, mouth: 0.8, wide: 0.35,
    hands: lifts ? [[0.05, 1.24 + 0.1 * wave, -0.5], [0.2, 1.05, 0.95]] : [[0.3, 0.12, -0.62], [0.25, 1.1, 0.66 + 0.3 * wave]], wag: 1 }
  const k = 0.46
  const lid = whole(sink, s, at([top[0], top[1] - 0.05 - 0.5 * (1 - clamp(up)), top[2]], yaw), p, k * up, undefined, lifts > 0)
  if (!lifts) return
  // It takes the helmet off, and holds it up; and there is somebody under it.
  const o = add(lid.o, [0, 1, 0], 0.62 * out(lifts))
  stamp(sink, helmet, sized(at(add(o, [Math.sin(a), 0, -Math.cos(a)], -0.42 * out(lifts)), yaw, 0, 0.3 * lifts), 0.65 * k))
  const tiny = pop(over(t, COMES.tiny + 0.18, 0.3))
  if (tiny > 0.02) whole(sink, s, at(add(lid.o, [0, 1, 0], -0.02), yaw), { ...p, hands: pair(0.1, 1.15 + 0.12 * wave, 0.8) }, 0.24 * tiny)
}

const green = hex(0x4dff8e), pale = hex(0xf0fff0), gold = hex(0xffd83a), white = hex(0xfffbe0)
/** A ring of light that goes out over the whole island, from the button. */
export function rings(sink: Sink, t: number): void {
  for (const [when, c] of [[launch.press, green], [launch.slam, gold]] as const) {
    const since = t - when
    if (since < 0 || since > 1.5) continue
    const n = 72
    sink.room(n * 12)
    for (const [r0, wide, tint, y] of [[3 + 210 * since, 3 + 15 * since, c, -1.4], [2 + 200 * since, 1 + 4 * since, pale, -1.5]] as const) {
      const w = wide * (1 - since / 1.5)
      const p = (i: number, r: number): V3 => [TOP[0] + Math.cos((i / n) * TAU) * r, TOP[1] + y - 34 * out(clamp(since * 1.2)), TOP[2] + Math.sin((i / n) * TAU) * r]
      for (let i = 0; i < n; i++) sink.quad(p(i, r0), p(i + 1, r0), p(i + 1, r0 + w), p(i, r0 + w), [0, 1, 0], tint, STUFF.glow)
    }
  }
}

const PAPER: readonly RGB[] = [hex(0xff3954), hex(0xfffbe1), hex(0x3cf5ff), hex(0xffdb1f), hex(0xff67d7), hex(0x66ffc0)]
/** Paper comes down before the eye, from the last one on: it bursts out of the middle, and then it falls. */
export function confetti(sink: Sink, t: number, shot: Shot): void {
  const since = t - launch.slam
  if (since < 0) return
  const ahead = unit(sub(shot.aim, shot.at)), x = unit(cross(ahead, shot.up)), y = cross(x, ahead)
  const n = 120, high = Math.tan(shot.wide / 2), wide = (high * shot.w) / shot.h
  const fly = out(clamp(since / 0.7))
  sink.room(n * 6)
  for (let i = 0; i < n; i++) {
    const r = (k: number) => dice(i * 13.7 + k * 57.1)
    const far = 4.5 + 11 * r(1)
    const down = 1.15 - (((since * (0.24 + 0.4 * r(2)) + r(3) * 2.3) % 2.3) + 2.3) % 2.3 + 0.1 * Math.sin(t * 3 + i)
    const u = (2.2 * r(4) - 1.1 + 0.05 * Math.sin(t * 4 + i * 2)) * fly, v = (down - 0.1) * fly + 0.1
    const o = add(add(add(shot.at, ahead, far), x, u * wide * far), y, v * high * far)
    const f = at(o, t * (2 + 5 * r(5)) + i, t * (3 + 5 * r(6)), i)
    const k = 0.1 + 0.07 * r(7)
    const p = (a: number, b: number): V3 => add(add(o, f.x, a * k), f.z, b * k * 0.7)
    sink.quad(p(-1, -1), p(1, -1), p(1, 1), p(-1, 1), f.y, PAPER[i % PAPER.length]!, STUFF.flat)
  }
}

const rind = hex(0xff293c), flesh = hex(0xffc63c), cut = hex(0xffad1c)
/** Pieces of cheese are thrown up from the button with him. */
export function wedges(sink: Sink, t: number): void {
  const since = t - launch.slam
  if (since < 0 || since > 2.6) return
  for (let i = 0; i < 12; i++) {
    const age = since - 0.13 * i
    if (age < 0 || age > 1.7) continue
    const o = place(round(launch.toss + 0.4), (i % 2 ? 1 : -1) * (2 + 4 * dice(i * 3)) * age, -(1 + 4 * dice(i * 5)) * age, (11 + 5 * dice(i)) * age - 8.5 * age * age)
    const f = at(o, age * 5 + i, age * 4, age * 6), k = 0.75
    const p = (x: number, y: number, z: number): V3 => add(add(add(o, f.x, x * k), f.y, y * k), f.z, z * k)
    for (const y of [-0.25, 0.25]) {
      sink.room(3)
      for (const q of [p(-0.7, y, 0), p(0.6, y, -0.45), p(0.6, y, 0.45)]) sink.corner(...q, f.y[0] * y * 4, f.y[1] * y * 4, f.y[2] * y * 4, flesh, 0)
    }
    for (const z of [-0.45, 0.45]) sink.quad(p(-0.7, -0.25, 0), p(0.6, -0.25, z), p(0.6, 0.25, z), p(-0.7, 0.25, 0), z < 0 ? [-f.z[0], -f.z[1], -f.z[2]] : f.z, cut, 0)
    sink.quad(p(0.6, -0.25, -0.45), p(0.6, -0.25, 0.45), p(0.6, 0.25, 0.45), p(0.6, 0.25, -0.45), f.x, rind, STUFF.gloss)
  }
}

/** At its middle and at its end; the middle is brighter than white. */
const BEAMS: readonly (readonly [RGB, RGB])[] = [[[1.5, 1.2, 0.62], [0.95, 0.55, 0.12]], [[1.6, 1.45, 1], [0.95, 0.72, 0.36]]]
/** Behind the island, over all the sky: he is the king of the world. */
export function sunburst(sink: Sink, t: number): void {
  const since = t - launch.slam
  if (since < 0) return
  const a = round(t), n = 15, open = out(clamp(since / 0.35))
  const mid = place(a, 6, -900, -40), u = right(a)
  const z: V3 = near(a)
  sink.room(n * 3)
  for (let i = 0; i < n; i++) {
    const b = (i / n) * TAU + since * 0.22, half = (Math.PI / n) * 0.5 * open
    const p = (c: number, r: number): V3 => add([mid[0] + u[0] * Math.cos(c) * r, mid[1] + Math.sin(c) * r, mid[2] + u[2] * Math.cos(c) * r], z, 0)
    const [mid_, end] = BEAMS[i % 2]!
    sink.corner(...p(b, 0), ...z, mid_, STUFF.glow)
    for (const q of [p(b + half, 1500), p(b - half, 1500)]) sink.corner(...q, ...z, end, STUFF.glow)
  }
}

const PAINTS: readonly RGB[] = [hex(0xfff586), hex(0x46fff0), hex(0xff67d7), hex(0xffec3c), white, hex(0xff3591), hex(0x7dff6a), hex(0xff5a3c)]
/** Metres to the right, up and away from the eye, for each of FIREWORKS (timing.ts): they are heard at those seconds. */
const SKY: readonly [number, number, number][] = [[-52, 40, 90], [66, 46, 100], [18, 44, 110], [40, 30, 80], [-46, 34, 90], [60, 44, 100], [-12, 40, 90], [44, 34, 80]]
export function rockets(sink: Sink, t: number, shot: Shot): void {
  FIREWORKS.forEach((when, i) => {
    const since = t - when
    if (since < -0.42 || since > 1.35) return
    const [x, y, far] = SKY[i]!
    const a = round(when)
    const mid = place(a, x, -far, y)
    const z = unit(sub(shot.at, mid)), u = unit(cross([0, 1, 0], z)), v = cross(z, u)
    const c = PAINTS[i % PAINTS.length]!
    if (since < 0) {
      // On its way up.
      const o = add(mid, [0, 1, 0], since * 130), low = add(o, [0, 1, 0], -9)
      sink.quad(add(low, u, -0.1), add(low, u, 0.1), add(o, u, 0.7), add(o, u, -0.7), z, white, STUFF.glow)
      return
    }
    const p = since / 1.35, r = out(p) * 27, n = 22
    const drop = -11 * p * p
    sink.room(n * 9)
    for (let k = 0; k < n; k++) {
      const b = (k / n) * TAU + i
      const d = add([u[0] * Math.cos(b), u[1] * Math.cos(b), u[2] * Math.cos(b)], v, Math.sin(b))
      const e = add([u[0] * -Math.sin(b), u[1] * -Math.sin(b), u[2] * -Math.sin(b)], v, Math.cos(b))
      const to = r * (k % 2 ? 0.68 : 1), from = to * (0.35 + 0.65 * p)
      const w = 1.5 * (1 - p)
      const tip = add(add(mid, d, to), [0, 1, 0], drop), low = add(add(mid, d, from), [0, 1, 0], drop * 0.6)
      sink.quad(low, low, add(tip, e, w * 0.6), add(tip, e, -w * 0.6), z, c, STUFF.glow)
      sink.quad(add(tip, e, w), add(tip, d, w * 1.5), add(tip, e, -w), add(tip, d, -w * 1.5), z, white, STUFF.glow)
    }
  })
}

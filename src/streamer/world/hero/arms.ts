import { add, atIn, dot, len, mix3, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../roll/math'
import { bodyOf, headOf } from '../../roll/mouse'
import { toward, type Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3 } from '../types'
import { relative } from './frame'

// His arms on top of the cheese: how they are held out, how they come after him, and that they never lie before his face.

/** Where an arm comes out of his chest (rig.ts). */
export const shoulder = (d: number): V3 => [0.075, 0.098, 0.31 * d]
/** How high each is held, in radians over the level; how long; how far behind his sides; and how far over to the right all of him is, for the arms are meant over the road. */
export interface Arms { left: number; right: number; far?: number; back?: number; tilt?: number }

/** Is this arm between his face and whoever looks at him? 1: it points that way, on the side he has turned his face to. */
function before(p: Pose, eye: number, d: number): number {
  const arm = p.yaw - (d * Math.PI) / 2, face = Math.sign(Math.sin(p.yaw + p.turn - eye)) || 1
  return clamp(Math.cos(arm - eye) * 3 + 0.3) * clamp(Math.sin(arm - eye) * face * 3 + 0.4)
}

/**
 * Both arms held out: how high each is, in radians over the level, seen from the road; he may have turned round. The one that would lie before his face stays under his chin,
 * long and level, and the other one goes up for both of them.
 */
export function holds(p: Pose, u: number, eye: number, { left, right, far = 1.05, back = 0.22, tilt = 0 }: Arms) {
  if (u <= 0) return
  const turned = Math.cos(p.yaw), hand = (d: -1 | 1): V3 => {
    const wants = (left + right) / 2 + (d * turned * (right - left)) / 2, hides = before(p, eye, d)
    // The lower one with a bent elbow.
    const low = clamp((left + right) / 2 - wants), level = mix(wants, Math.min(wants, 0.34), hides), long = far * (1 + 0.14 * hides) * (1 - 0.24 * low), k = back * (1 - hides)
    const e = clamp(level + d * turned * tilt, -1.1, 1.35)
    return add(shoulder(d), [-Math.sin(k) * Math.cos(e) * long, Math.sin(e) * long, d * Math.cos(k) * Math.cos(e) * long])
  }
  toward(p, u, { hands: [hand(-1), hand(1)] })
}

interface Swing { tick: number; map: string; x: [V3, V3]; v: [V3, V3] }
const swings = new WeakMap<Sink, Swing>()
/** How stiff they follow, and how much of their swing they keep from one tick to the next. */
const PULL = 0.2, KEEP = 0.64
/** His hands come a moment after him and go past where they are going. Seen only: beside the state, like his ears (springs.ts). `foot` is what he stands on, `loose` how free they are. */
export function trails(out: Sink, s: State, foot: Frame, p: Pose, loose: number) {
  const body = bodyOf(foot, p), to = p.hands.map((h) => relative(foot, atIn(body, h))) as [V3, V3]
  const last = swings.get(out), gone = last ? s.tick - last.tick : 0
  if (!last || last.map !== s.map || gone < 0 || gone > 10 || loose <= 0) return void swings.set(out, { tick: s.tick, map: s.map, x: to, v: [[0, 0, 0], [0, 0, 0]] })
  for (let n = 0; n < gone; n++) for (const i of [0, 1] as const) {
    last.v[i] = mul(add(last.v[i], sub(to[i], last.x[i]), PULL), KEEP)
    last.x[i] = add(last.x[i], last.v[i])
  }
  last.tick = s.tick
  p.hands = [0, 1].map((i) => relative(body, mix3(atIn(foot, to[i]!), atIn(foot, last.x[i]!), loose))) as [V3, V3]
}

/** Where his elbow is: a limb of this length from a to b, that bends this way. */
export function elbow(a: V3, b: V3, length: number, bend: V3): V3 {
  const way = sub(b, a), x = unit(way), hinge = sub(bend, mul(x, dot(x, bend)))
  const h = Math.sqrt(Math.max(0, length * length - dot(way, way))) * 0.46
  return add(mix3(a, b, 0.5), hinge, h / Math.max(len(hinge), 0.05))
}
export const ELBOW = (d: number): V3 => [-0.75, -1, d * 0.56]

/** The middle of his face, seen from his head, and how much room it wants round it; how thick an arm and a paw are. */
const FACE: V3 = [0.62, -0.1, 0], ROOM = { side: 0.47, front: 0.62, arm: 0.15, paw: 0.24 }
/** Whatever he does with them: an arm or a paw that would lie before eyes, nose or mouth goes out past them, from where whoever plays looks; and if there is no way out, down to
 * his hips. `foot` in his measure. */
export function clears(p: Pose, foot: Frame, at: V3) {
  const body = bodyOf(foot, p), head = headOf(foot, p), eye = relative(body, at)
  const face = relative(body, atIn(head, FACE)), way = unit(sub(face, eye)), deep = dot(sub(face, eye), way)
  const [ahead, side] = [head.x, head.z].map((v) => unit(relative(body, add(body.o, v)))) as [V3, V3]
  // Turned away there is nothing to hide.
  const seen = ease((0.45 - dot(ahead, way)) / 0.5)
  if (seen <= 0) return
  const room = mix(ROOM.front, ROOM.side, Math.abs(dot(side, way))) * mix(0.8, 1, seen)
  for (const i of [0, 1] as const) {
    const d = i * 2 - 1, from = shoulder(d)
    /** How far this arm is in the way, which way out is, and how much of his hand it takes. */
    const lies = (hand: V3) => {
      const mid = elbow(from, hand, p.arms, ELBOW(d)), tip = add(hand, unit(sub(hand, mid)), 0.2)
      let [most, out, share]: [number, V3, number] = [0, [0, -1, 0], 1]
      const look = (o: V3, thick: number, k: number) => {
        const v = sub(o, eye), along = dot(v, way)
        if (along > deep + 0.12) return
        const off = sub(sub(o, mul(way, along)), sub(face, mul(way, deep))), far = len(off), need = room + thick - far
        // Right before it: down, for up there is his helmet.
        if (need > most) [most, out, share] = [need, far > 0.05 ? unit(off) : [0, -1, 0], k]
      }
      for (const t of [0.5, 1]) look(mix3(from, mid, t), ROOM.arm, 0.35 + 0.25 * t)
      for (const t of [0.33, 0.66]) look(mix3(mid, hand, t), ROOM.arm, 0.6 + 0.4 * t)
      look(hand, ROOM.paw, 1)
      look(tip, ROOM.arm, 1)
      return { most, out, share }
    }
    let hand = p.hands[i]
    for (let n = 0; n < 10; n++) {
      const { most, out, share } = lies(hand)
      if (most < 0.01) break
      hand = add(hand, out, (most / share) * 0.8)
      const reach = sub(hand, from)
      if (len(reach) > 1.45) hand = add(from, unit(reach), 1.45)
    }
    // No way out: as far as it has to towards his hip, or behind his back, whichever is less in the way.
    let least = lies(hand).most
    if (least > 0.05) {
      const stuck = hand
      for (const rest of [[-0.2, -0.62, d * 0.52], [-0.78, -0.4, d * 0.24]] as const) for (let k = 1; k <= 6; k++) {
        const to = mix3(stuck, add(from, rest), k / 6), { most } = lies(to)
        if (most < least - 0.02) [hand, least] = [to, most]
        if (most < 0.05) break
      }
    }
    p.hands[i] = hand
  }
}

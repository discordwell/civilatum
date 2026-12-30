import { add, along, atIn, ball, bend, dot, hex, len, mix3, mul, sub, tube, unit, type Frame, type RGB, type Sink,
  type V3 } from '../deadwatch/ending/mesh'
import { crumb, fur, head, local, pink, umber } from './head'
import { clamp } from './math'
import type { Pose } from './pose'
import { poseOf } from './tumble'
import type { State } from './types'

const vanilla = hex(0xffdfa2)

/** From a to b, `long` when it is stretched; nearer than that it bends towards `pole`. */
function limb(m: Sink, a: V3, b: V3, long: number, pole: V3, r: number, c: RGB) {
  const way = sub(b, a)
  const d = len(way)
  const slack = Math.sqrt(Math.max(0, long * long - d * d)) / 2
  const k = unit(way)
  const out = unit(add(pole, k, -dot(pole, k)))
  const points = slack < 0.04 ? [a, b] : bend(a, add(mix3(a, b, 0.5), out, slack), b, 5, 0.7)
  tube(m, along(points, () => r, out), { c, segs: 8 })
}

/** The tail: from his back in one bow after another, each point a step on from the last. */
function tail(m: Sink, body: Frame, p: Pose, tick: number) {
  const points: V3[] = []
  let [x, y, a] = [-0.31, -0.108, Math.PI + 0.15 - p.lift * 0.8]
  const n = 18
  const step = 1.95 / n
  for (let i = 0; i <= n; i++) {
    const u = i / n
    points.push(atIn(body, [x, y, 0.05 + 0.5 * clamp(u / 0.44)]))
    const whip = p.wag * Math.sin(tick / 5.5 - u * 4.2) * 0.13 * u
    a += whip - p.curl * (u < 0.4 ? -0.02 : 0.42 * clamp((u - 0.36) / 0.2)) + (1 - p.curl) * -0.03
    x += Math.cos(a) * step
    y += Math.sin(a) * step
  }
  tube(m, along(points, u => 0.067 - u * 0.039, [0, 0, 1]), { c: pink, segs: 7 })
}

export const bodyOf = (foot: Frame, p: Pose) => local(foot, [p.fore, p.up - p.coil * 0.21, 0], p.yaw, p.side, p.roll)
/** Where his head is, and which way it looks. */
export const headOf = (foot: Frame, p: Pose) => local(bodyOf(foot, p), [0.142, 0.582 - 0.334 * p.coil, 0], p.turn, p.cock, p.nod)

export function torso(m: Sink, body: Frame, { coil }: Pose, draw = ball) {
  draw(m, body, [0.495 + coil * 0.057, 0.52 - coil * 0.19, 0.48 + coil * 0.03], fur, 0, 20)
  draw(m, local(body, [0.298, -0.036, 0]), [0.248, 0.391 - coil * 0.121, 0.371], vanilla, 0, 16)
}

/** Arm and leg lengths are world distances. The small island mouse has slightly bigger paws. */
export function limbs(m: Sink, foot: Frame, body: Frame, p: Pose, draw = ball, size = 1, paw = 1) {
  const hips = local(foot, [0, 0, 0], p.hips)
  for (const i of [0, 1] as const) {
    const side = i * 2 - 1
    const hand = atIn(body, p.hands[i])
    const pole = add(mul(body.y, -0.8), body.z, side)
    limb(m, atIn(body, [0.09, 0.12, side * 0.37]), hand, p.arms * size, pole, 0.113 * size, fur)
    draw(m, { ...body, o: hand }, [0.145 * paw, 0.15 * paw, 0.145 * paw], pink, 0, 12)
    const toe = local(hips, p.feet[i], 0, 0, p.toes[i])
    limb(m, atIn(body, [0, -0.14, 0.22 * side]), toe.o, 0.5 * size, hips.x, 0.104 * size, umber)
    draw(m, toe, [0.22 * paw, 0.108, 0.138 * paw], pink, 0, 14)
  }
}

type Figure = (m: Sink, foot: Frame, p: Pose, s: State) => void
let hand: Figure | null = null
/** While `work` draws, he is drawn by somebody else: the island draws its own mouse in the climb's poses (world/places/heap/inside.ts). */
export function drawnBy(who: Figure, work: () => void) {
  hand = who
  try { work() } finally { hand = null }
}
/** Draws him as he holds himself, standing in `foot`. */
export function figure(m: Sink, foot: Frame, p: Pose, s: State) {
  if (hand) return hand(m, foot, p, s)
  const body = bodyOf(foot, p)
  torso(m, body, p)
  head(m, headOf(foot, p), p, s)
  limbs(m, foot, body, p)
  if (p.crumb > 0.05) crumb(m, atIn(body, p.hands[0]), atIn(body, p.hands[1]), p.crumb, body.x)
  tail(m, body, p, s.tick)
}

/** The mouse as the state has him; the frame is the ground he stands on, +x up the way. It may be any size and lie any way. */
export const mouse = (m: Sink, foot: Frame, s: State) => figure(m, foot, poseOf(s), s)

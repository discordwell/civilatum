import { add, along, atIn, ball as round, hex, mix3, mul, Sink, stamp, tube, within, WORLD } from '../../deadwatch/ending/mesh'
import { crumb, ears, face, fur, lidOf, local, pink, shell } from '../../roll/head'
import { bodyOf, headOf, limbs, torso } from '../../roll/mouse'
import { clamp } from '../../roll/math'
import { standing, type Pose } from '../../roll/pose'
import type { Frame, Shot, State, V3 } from '../types'
import { bird } from './bird'
import { small } from './round'
import { gear, goldenCone, headgear } from './gear'
import { act } from './act'
import { carryFrame, cave, drop, signFrame, type HeroFrames } from './props'
import { bearing, relative, scale, size } from './frame'

const helmets = [0, 1, 2, 3].map((dents) => shell(dents, small))

// The tail grows out of his rump, but the last two thirds swing independently of his shoulders.
// Push the arc sideways, so one can still see the hook from dead astern. The Cone Rally podium shows it by itself, thicker.
export function tail(m: Sink, foot: Frame, body: Frame, p: Pose, tick: number, side: number, thick = size) {
  const root = atIn(body, [-0.34, -0.1, 0])
  const points = [root]
  let a = -0.2 + p.lift * 0.7
  const yaw = p.yaw * 0.35 + side * (0.53 + 0.23 * p.lift)
  const back = add(mul(foot.x, -Math.cos(yaw)), foot.z, Math.sin(yaw))
  for (let i = 0; i < 18; i++) {
    const t = i / 17
    a += 0.024 + p.curl * 0.43 * clamp((t - 0.36) * 4) + p.wag * t * Math.sin(tick / 6 - t * 5) * 0.085
    const d = add(mul(back, Math.cos(a)), foot.y, Math.sin(a))
    points.push(add(points[i], d, 0.117))
  }
  tube(m, along(points, t => thick * (0.078 - t * 0.041), foot.z), { c: pink, segs: 6 })
}

const work = new Sink()
const hot = hex(0xff342a)
const wetGold = hex(0xffbb0e)
const painted: typeof small = (m, f, r, c, stuff, ...args) =>
  small(m, f, r, c === pink ? wetGold : c, c === pink ? 1 : stuff, ...args)

/** The climb's poses use his own units. Scale about his soles, including the reach of his legs. */
export function mouse(out: Sink, s: State, sole: Frame, p: Pose, tailSide: number, shot?: Shot,
  frames: HeroFrames = {}, reins?: (body: Frame) => void) {
  // In a fall and on foot he is one too, and lies as he would lie.
  if (s.gear?.flamingo) return bird(out, local(sole, [0, 0, 0], 0, 0, p.roll), { turn: p.yaw * 0.6 + p.turn, nod: -0.3 * p.nod, wobble: 0 })
  const fx = act(s, sole, shot, p)
  // In the climb one looks at him from so near that he is drawn larger (places/heap/inside.ts).
  const big = size * (s.tall ?? 1)
  const ball = (s.tall ?? 1) > 1.2 ? round : small
  const base = fx.deep ? local(sole, [0, -fx.deep, 0]) : sole
  if (headgear(s) === 'golden') {
    const f = scale(base, big)
    tail(out, f, local(f, [0, 0.24, 0]), { ...p, lift: 0.1, wag: 0.72, curl: 0.62 }, s.tick, tailSide)
    return goldenCone(out, base, s.tick)
  }
  // Squash the entire drawing together, even the tubes that have their own width.
  const stretch: V3 = [1 + fx.tip * 0.56, 1 - fx.flat * 0.958 - fx.tip * 0.39, 1 - fx.tip * 0.49]
  const m = fx.flat || fx.tip || fx.ears ? work : out
  if (m === work) m.clear()
  const foot = scale(m === work ? WORLD : base, big)
  const body = bodyOf(foot, p)
  const head = headOf(foot, p)
  const lid = lidOf(head, p)
  if (fx.ears) {
    ears(out, within(base, head), p, s.tick, false, ball, 1)
    if (fx.ears >= 1) return within(base, lid)
  }
  torso(m, body, p, ball)
  const colour = fx.red ? mix3(fur, hot, fx.red) : fur
  const tint: typeof small = (m, f, r, c, ...args) => ball(m, f, r, c === fur ? colour : c, ...args)
  face(m, head, p, s.tick, false, s.input.squeak ? 1 : 0, fx.red ? tint : ball, 1, 0, !fx.ears)
  if (fx.tear) drop(m, local(head, [0.53 - 0.15 * fx.drop, -0.16 - 0.41 * fx.drop, 0.466], -0.61), fx.tear * 1.13)
  if (fx.bite) frames.mouth = cave(m, head, fx.bite)
  let top = gear(m, s, head, lid, helmets[clamp(s.gear?.dents ?? 0, 0, 3)]!, body, p, fx.breath, fx.full)
  if (fx.tip && !s.foot && !s.fall && s.ride.kind === 'car' && s.ride.model !== 'wagon') {
    // The driver stretches in the tunnel. His two points of contact with the rim stay put.
    for (const i of [0, 1]) {
      const [x, y, z] = atIn(body, p.hands[i])
      p.hands[i] = relative(body, [x / stretch[0], y / stretch[1], z / stretch[2]])
    }
  }
  limbs(m, foot, body, p, s.gear?.goldPaws ? painted : ball, big, big < 0.8 ? 1.16 : 1)
  tail(m, foot, body, p, s.tick, tailSide, big)
  if (p.crumb > 0.05) crumb(m, atIn(body, p.hands[0]), atIn(body, p.hands[1]), p.crumb, body.x)
  if (fx.sign) {
    frames.sign = signFrame(m, body, p, fx.sign)
    frames.what = fx.what
  }
  if (fx.carry) frames.carry = carryFrame(body, p)
  if (m === work) {
    const into = scale(local(base, [0, 0.81 * fx.ears, 0]), 1 - fx.ears)
    stamp(out, m, into, stretch)
    const here = (f: Frame): Frame => within(into, { ...f,
      o: [f.o[0] * stretch[0], f.o[1] * stretch[1], f.o[2] * stretch[2]] })
    top = { ...within(base, top), o: here(top).o }
    if (frames.carry) frames.carry = here(frames.carry)
    if (frames.mouth) frames.mouth = here(frames.mouth)
    if (frames.sign) frames.sign = here(frames.sign)
  }
  reins?.(bodyOf(scale(base, big), p))
  return top
}

export function onFoot(m: Sink, s: State, base: Frame, shot: Shot, frames?: HeroFrames) {
  const p = standing()
  p.yaw = p.turn = 0
  p.up += 0.026 * Math.sin(s.tick / 13)
  return mouse(m, s, base, p, Math.sign(bearing(base, shot)) || -1, shot, frames)
}

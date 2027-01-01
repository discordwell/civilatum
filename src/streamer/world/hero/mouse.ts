import { bounds } from './bones'
import { add, along, atIn, mul, Sink, stamp, tube, within, WORLD } from '../../deadwatch/ending/mesh'
import { local, pink } from '../../roll/head'
import { bodyOf } from '../../roll/mouse'
import { clamp } from '../../roll/math'
import { standing, type Pose } from '../../roll/pose'
import type { Frame, Shot, State, V3 } from '../types'
import { bird } from './bird'
import { follow } from './springs'
import { grown } from './splat'
import { dressed, earsOf, portrait } from './rig'
import { gear, goldenCone, headgear, lidOn } from './gear'
import { act } from './act'
import { clears, outside } from './arms'
import { carryFrame, cave, drop, morsel, signFrame, type HeroFrames } from './props'
import { bearing, headOn, relative, scale, size } from './frame'

// When he's a golden cone, or just a tail on the Cone Rally podium, there's no body to attach the cord to.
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
/** The cheese is his stage. Give the hero room to act there while cars and on-foot scenes keep their fit. In the climb one looks at him from so near that
 * he is larger still (State.tall). */
export const ON_CHEESE = size * 1.25
/** The climb's poses use his own units. Scale about his soles, including the reach of his legs. */
export function mouse(out: Sink, s: State, sole: Frame, p: Pose, tailSide: number, shot?: Shot,
  frames: HeroFrames = {}, reins?: (body: Frame) => void, cap?: (lid: Frame) => Frame, rests?: (foot: Frame) => void) {
  // In a fall and on foot he is one too, and lies as he would lie.
  if (s.gear?.flamingo) return bird(out, local(sole, [0, 0, 0], 0, 0, p.roll), {
    turn: p.yaw * 0.6 + p.turn, nod: -0.3 * p.nod, wobble: 0,
  })
  const fx = act(s, sole, shot, p)
  const base = fx.deep ? local(sole, [0, -fx.deep, 0]) : sole
  if (headgear(s) === 'golden') {
    const f = scale(base, size)
    tail(out, f, local(f, [0, 0.24, 0]), { ...p, lift: 0.1, wag: 0.72, curl: 0.62 }, s.tick, tailSide)
    return goldenCone(out, base, s.tick)
  }
  // Squash the entire drawing together, even the tubes that have their own width.
  const stretch: V3 = [1 + fx.tip * 0.56, 1 - fx.flat * 0.958 - fx.tip * 0.39, 1 - fx.tip * 0.49]
  const m = fx.flat || fx.tip || fx.ears ? work : out
  if (m === work) m.clear()
  const heroSize = (s.foot ? size : size * grown(s)) * (s.tall ?? 1)
  const foot = scale(m === work ? WORLD : base, heroSize)
  const body = bodyOf(foot, p)
  const head = headOn(foot, p)
  frames.body = body
  const motion = follow(out, s, sole, p)
  const sits = local(lidOn(head, p, headgear(s) === 'cowboy' ? 0 : undefined), [0, motion.lid, 0], 0, motion.lid * 0.59, motion.lid * 0.91)
  const lid = cap && m === out ? cap(sits) : sits
  Object.assign(frames, { head, lid })
  const ears = earsOf(head, p, s.tick, motion, s), rides = shot && m === out && !s.act && !s.foot && !s.fall && s.ride.kind === 'wheel'
  // What has to go round his head must not end up before his face, nor go back in from there.
  for (let i = 0; i < (rides ? 2 : 1); i++) {
    outside(p, foot, head, lid, ears)
    if (rides) clears(p, foot, shot.at)
  }
  // And last of all out of what he rides on.
  if (m === out) rests?.(foot)
  if (fx.ears) {
    portrait(out, within(base, head), within(base, lid), p, s.tick, 'ears', motion, s, 0, false, 0, 0, within(base, foot), shot?.at)
    bounds(out, within(base, head), 0.62, 0.94, 1.24)
    if (fx.ears >= 1) return within(base, lid)
  }
  if (fx.tear) drop(m, local(head, [0.53 - 0.15 * fx.drop, -0.16 - 0.41 * fx.drop, 0.466], -0.61), fx.tear * 1.13, s.map === 'alp')
  if (fx.bite) frames.mouth = cave(head, fx.bite)
  let top = gear(m, s, head, lid, body, p, fx.breath, fx.full)
  if (fx.tip && !s.foot && !s.fall && s.ride.kind === 'car' && s.ride.model !== 'wagon') {
    // The driver stretches in the tunnel. His two points of contact with the rim stay put.
    for (const i of [0, 1]) {
      const [x, y, z] = atIn(body, p.hands[i])
      p.hands[i] = relative(body, [x / stretch[0], y / stretch[1], z / stretch[2]])
    }
  }
  const from = m === work && shot ? relative(base, shot.at) : shot?.at
  portrait(m, head, lid, p, s.tick, 'mouse', motion, s, fx.red, !!fx.ears, 0, fx.bite, foot, from)
  dressed(m, s, foot, body, head, p, tailSide, motion, fx.sign, from)
  if (p.crumb > 0.05) morsel(m, atIn(body, p.hands[0]), atIn(body, p.hands[1]), p.crumb, body.x)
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
    Object.assign(frames, { head: here(head), lid: here(lid), body: here(body) })
  }
  reins?.(bodyOf(scale(base, heroSize), p))
  return top
}

export function onFoot(m: Sink, s: State, base: Frame, shot: Shot, frames?: HeroFrames) {
  const p = standing()
  p.yaw = p.turn = 0
  p.up += 0.026 * Math.sin(s.tick / 13)
  return mouse(m, s, base, p, Math.sign(bearing(base, shot)) || -1, shot, frames)
}

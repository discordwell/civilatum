import { add, along, atIn, mul, tube } from '../../deadwatch/ending/mesh'
import { face, lidOf, local, pink, shell } from '../../roll/head'
import { bodyOf, headOf, limbs, torso } from '../../roll/mouse'
import { clamp } from '../../roll/math'
import type { Pose } from '../../roll/pose'
import type { Frame, Sink, State } from '../types'
import { swell } from './acts'
import { small } from './round'
import { gear } from './gear'
import { scale, size } from './frame'

const helmet = shell(0, small)

// The tail grows out of his rump, but the last two thirds swing independently of his shoulders.
// Push the arc sideways, so one can still see the hook from dead astern.
function tail(m: Sink, foot: Frame, body: Frame, p: Pose, tick: number, side: number) {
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
  tube(m, along(points, t => size * (0.078 - t * 0.041), foot.z), { c: pink, segs: 6 })
}

/** The climb's poses use his own units. Scale about his soles, including the reach of his legs. */
export function mouse(m: Sink, s: State, base: Frame, p: Pose, tailSide: number) {
  const foot = scale(base, size)
  const body = bodyOf(foot, p)
  const head = headOf(foot, p)
  torso(m, body, p, small)
  face(m, head, p, s.tick, false, s.input.squeak ? 1 : 0, small, 1)
  const lid = lidOf(head, p)
  gear(m, s.ride.kind === 'car' ? s.ride.model : null, head, lid, helmet, swell(s))
  limbs(m, foot, body, p, small, size, 1.16)
  tail(m, foot, body, p, s.tick, tailSide)
  return local(lid, [0, 0.605, 0])
}

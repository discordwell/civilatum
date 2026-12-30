import { add, atIn, cross, dot, len, mix3, mul, sub, unit, within, WORLD } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import { clamp } from '../../roll/math'
import type { Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3 } from '../types'
import { bone, bounds, type Model } from './bones'
import { hatIsHis } from './act'
import { still } from './springs'
import { headgear } from './gear'
import { handle } from './props'
import { relative, rimOf, scale } from './frame'

const sin = Math.sin, cos = Math.cos
const sides = [-1, 1] as const
type Follow = typeof still

/** Axes on successive sections of a limb. The first one points along it. */
function section(o: V3, axis: V3, across: V3): Frame {
  const x = len(axis) > 0.0001 ? unit(axis) : WORLD.x
  const up = cross(across, x)
  const y = unit(len(up) > 0.001 ? up : cross(Math.abs(x[1]) > 0.9 ? WORLD.x : WORLD.y, x))
  return { o, x, y, z: cross(x, y) }
}

export function portrait(m: Sink, head: Frame, lid: Frame, p: Pose, tick: number, kind: Model,
  motion = still, s?: State, red = 0, hide = false, glance = 0, bite = 0) {
  const act = s?.act?.kind
  const box = s && headgear(s) === 'box'
  const bare = s && ['box', 'bare', 'cowboy'].includes(headgear(s))
  const his = act === 'hat' && s ? hatIsHis((tick - s.act!.tick) / 60) : 0
  const wheel = s?.ride.kind === 'wheel' ? s.ride : null
  // It goes thunk at each turn of the wheel. Only when it has thrown him into the air it is the best day of his life.
  const thunk = !!wheel?.air && !!s?.moments.some(m => m.kind === 'thunk' && s.tick - m.tick < wheel.air + 7)
  const scared = !!wheel && !wheel.air && wheel.danger > 0.1, braced = !!wheel && !wheel.air && Math.abs(wheel.lean) > 0.3
  const happy = act === 'cheer' || act === 'tada' || act === 'sail' || act === 'yawn' || his > 0.5 || thunk
  const worry = act === 'cry' || act === 'shrug' || act === 'where'
  const wide = p.wide
  const blink = tick + 12 * sin(tick * 0.021) + 14 * sin(tick * 0.032)
  const shut = Math.max(p.shut, (1 - wide) * clamp(1.3 - Math.abs(blink % 173 - 99) * 0.29))
  const grit = !happy && !worry && (act === 'push' || act === 'pull' || act === 'carry' ||
    act === 'shove' || !!s?.input.drive && p.shut > 0.4 && !p.mouth)
  const whistle = act === 'lookUp' || act === 'where' || (act === 'hat' && his <= 0.5)
  const grin = whistle ? -1 : grit ? -0.33 : scared ? -0.45 : happy ? 1 : braced ? -0.25 : worry ? -0.8 : 0.68 - wide * 1.18
  const open = grit ? -1 : whistle ? -2 : scared ? 0.8 : happy && (act === 'cheer' || act === 'sail' || act === 'yawn' || thunk) ? 1
    : Math.max(p.mouth, s?.input.squeak ? 0.78 : 0)
  const look = clamp(act === 'point' ? 0 : -p.turn * 0.55 + sin(tick * 0.041) * 0.09, -0.78, 0.78)
  const down = act === 'lookUp' ? 0.47 : act === 'hat' ? 0.86 * (1 - his) + 0.06 : s?.ride.air && !happy ? -0.52 : 0.06
  const up = glance * 7 + down + p.nod * 0.24
  // 0 head, 1 lid, 2 & 3 ears. Spare row of each matrix carries the expression.
  bone(m, head, kind, shut, wide, open, grin)
  bone(m, lid, undefined, p.cheeks, red, look, up)
  for (const d of sides) {
    const speed = s?.foot ? 0 : clamp(Math.abs(s?.ride.v ?? 0) / 14)
    const stand = p.ears + motion.ear + 0.04 * sin(tick * 0.13 + d)
    const ear = local(head, [-0.23 - speed * 0.109, 0.392 + 0.123 * stand, d * (0.858 - stand * 0.033)],
      -d * (0.44 + speed * 0.33 - p.ears * 0.19), -d * (0.14 + 0.28 * stand), stand * 0.34)
    const f = hide ? scale(ear, 0) : ear
    if (d < 0) bone(m, f, undefined, box ? 2 : +!!bare, p.dizzy, tick, motion.whisker)
    else bone(m, f, undefined, worry ? 1 : 0, motion.belly, +!!s?.gear?.goldPaws, bite)
  }
}

function joint(m: Sink, body: Frame, a: V3, b: V3, length: number, bend: V3) {
  const delta = sub(b, a)
  const x = unit(delta)
  const hinge = sub(bend, mul(x, dot(x, bend)))
  const h = Math.sqrt(Math.max(0, length * length - dot(delta, delta))) * 0.4
  const mid = add(mix3(a, b, 0.5), hinge, h / Math.max(len(hinge), 0.05))
  const across = cross(delta, hinge)
  bone(m, within(body, section(a, sub(mid, a), across)))
  bone(m, within(body, section(mid, delta, across)))
  bone(m, within(body, section(b, sub(b, mid), across)))
}

/** In order, palms, soles, sleeves and trousers. All starts and ends are in chest space. */
export function dressed(m: Sink, s: State, foot: Frame, body: Frame, head: Frame, p: Pose,
  side: number, motion: Follow, sign: number) {
  const act = s.act?.kind
  const drive = !s.foot && !s.fall && s.ride.kind === 'car'
  const holding = !act || ['look', 'lookUp', 'hat', 'wheelie', 'tip', 'breath', 'where', 'feet'].includes(act)
  const rim = drive && s.ride.kind === 'car' && s.ride.model !== 'wagon' && (!s.ride.bare || s.ride.bare.rim)
    && (holding || act === 'nothing' && s.ride.bare?.rim) ? rimOf(s.ride.steer) : null
  bone(m, body, undefined, p.coil)
  const hands: Pose['hands'] = [...p.hands]
  const arms = (d: number): V3 => [0.075, 0.098, 0.31 * d]
  for (const d of sides) {
    const h = hands[d < 0 ? 0 : 1]
    const direction = sub(h, arms(d))
    const point = act === 'point' && len(direction) > 1.1
    const grab = act === 'climb' || act === 'reins' || act === 'cheer' || act === 'pull' || act === 'hang' ||
      s.ride.kind === 'wheel' && (s.ride.danger > 0.32 || !!s.hang)
    const grip = grab || point ? 1 : drive ? 0.78 : s.fall || act === 'paw' ? 0.53 : 0.23 - 0.62 * p.wide
    if (sign && d < 0) {
      const f = handle(body, p)
      const o = atIn(f, [-0.076, 0, -0.118])
      hands[0] = relative(body, o)
      bone(m, { o, x: f.x, y: mul(f.z, -1), z: f.y }, undefined, d, 0.96, 0, 2)
    } else if (rim) {
      const q = relative(rim, atIn(body, h))
      const radial = unit([q[0], 0, q[2]])
      const x = mul(radial, -1)
      const z = unit([-radial[2], 0, radial[0]])
      const y = cross(z, x)
      const inRim = (v: V3): V3 => add(add(mul(rim.x, v[0]), mul(rim.y, v[1])), mul(rim.z, v[2]))
      const wrist = within(foot, { o: WORLD.o, x: inRim(x), y: inRim(y), z: inRim(z) })
      bone(m, { ...wrist, o: atIn(body, h) }, undefined, d, 0.81, 0, 1)
    } else {
      const wrist = section(h, direction, [0, -d, 0.36])
      bone(m, within(body, wrist), undefined, d, grip, +point)
    }
  }
  const hips = local(foot, WORLD.o, p.hips)
  const feet = p.feet.map((v, i) => {
    let lift = 0
    if (!s.foot && !s.fall && s.ride.kind === 'wheel' && !s.ride.air && s.act) {
      const r = s.ride.radius / 0.65
      const y = Math.sqrt(Math.max(0, r * r - v[0] * v[0])) - r
      if (Math.abs(v[2]) < r * 0.51) lift = Math.max(0, y + 0.067 - v[1])
    }
    return local(hips, add(v, WORLD.y, lift), 0, 0, p.toes[i])
  })
  for (const f of feet) bone(m, f)
  for (const d of sides) joint(m, body, arms(d), hands[d < 0 ? 0 : 1], p.arms, [-0.75, -1, d * 0.56])
  for (const d of sides) {
    const ankle = atIn(feet[d < 0 ? 0 : 1]!, [-0.061, 0.012, 0])
    joint(m, body, [-0.07, -0.16, 0.22 * d], relative(body, ankle), 0.47, [1, 0.25, d * 0.54])
  }
  // The cord. A ring each fingertip's width, and a last one for the knot.
  let q = relative(foot, atIn(body, [-0.11, -0.2, 0]))
  let a = -0.2 + p.lift * 0.7 + motion.tail
  const wheel = !s.foot && !s.fall && s.ride.kind === 'wheel' ? s.ride : null
  const lean = wheel?.lean ?? 0
  const rest = wheel ? 0.83 * clamp(1 - Math.abs(wheel.v) / 3) : 0
  const yaw = p.yaw * 0.35 + side * (0.53 + rest + 0.23 * p.lift) * (1 - clamp(Math.abs(lean) * 2.2))
    - clamp(lean * 1.7 + p.side * 0.68, -1.1, 1.1) + motion.tailSide
  const back: V3 = [-cos(yaw), 0, sin(yaw)]
  const across: V3 = [-sin(yaw), 0, -cos(yaw)]
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    a += 0.024 + p.curl * 0.43 * clamp((t - 0.36) * 4) + p.wag * t * sin(s.tick / 6 - t * 5) * 0.085
    const dir = add(mul(back, cos(a)), WORLD.y, sin(a))
    bone(m, within(foot, section(q, dir, across)))
    q = add(q, dir, 0.117)
  }
  bounds(m, head, 0.98, 0.99, 1.24)
  for (const h of hands) bounds(m, local(body, h), 0.21, 0.21, 0.21)
  for (const f of feet) bounds(m, f, 0.31, 0.12, 0.16)
}

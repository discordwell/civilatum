import { add, atIn, cross, dot, len, mix3, mul, sub, unit, within, WORLD } from '../../deadwatch/ending/mesh'
import { local } from '../../roll/head'
import { clamp } from '../../roll/math'
import type { Pose } from '../../roll/pose'
import type { Frame, Sink, State, V3 } from '../types'
import { ELBOW, elbow, shoulder } from './arms'
import { bone, bounds, type Model } from './bones'
import { still } from './springs'
import { headgear } from './gear'
import { handle } from './props'
import { relative, rimOf, scale, size } from './frame'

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

/** What his face does by itself in an act, on top of what the pose says: how much he smiles, and the rest. */
function mood(s: State | undefined, p: Pose) {
  const act = s?.act?.kind
  const happy = act === 'cheer' || act === 'tada' || act === 'sail'
  const worry = act === 'cry' || act === 'shrug' || act === 'where'
  const strain = act === 'push' || act === 'pull' || act === 'carry' || act === 'shove'
  const whistle = act === 'lookUp' || act === 'where'
  // Alone he is content; when he is frightened that is gone.
  const smile = happy ? 1 : act === 'yawn' ? 0.35 : worry ? -0.85 : strain ? -0.35 : whistle ? 0 : 0.62 - p.wide * 1.1
  return { smile, brow: worry ? 0.9 : strain ? -0.7 : 0, grit: strain ? 1 : 0, pucker: whistle ? 0.85 : 0,
    open: whistle ? 0.24 : happy ? 0.9 : 0, low: happy ? 0.9 : strain ? 0.5 : 0, droop: act === 'cry' ? 1 : act === 'shrug' ? 0.35 : 0 }
}

/** Which way his eyes go, as his head sees it: straight on, to a place, or to whoever looks at him; and never quite still. */
function looks(head: Frame, p: Pose, tick: number, foot: Frame | undefined, viewer: V3 | undefined, glance: number): V3 {
  const beat = Math.floor((tick + 9 * sin(tick * 0.013)) / 53), dart = (k: number) => 0.05 * sin(beat * k)
  let to: V3 = [1, 0.03 + glance * 3.4 + dart(7.1), dart(12.9)]
  const far = clamp(len(p.gaze) / 2)
  if (foot && far) to = mix3(to, unit(relative(head, atIn(foot, p.gaze))), far)
  if (viewer && p.you) to = mix3(unit(to), unit(relative(head, viewer)), p.you)
  return mul(unit(to), 6)
}

export function portrait(m: Sink, head: Frame, lid: Frame, p: Pose, tick: number, kind: Model,
  motion = still, s?: State, red = 0, hide = false, glance = 0, bite = 0, foot?: Frame, viewer?: V3) {
  const box = s && headgear(s) === 'box'
  const bare = s && ['box', 'bare', 'cowboy'].includes(headgear(s))
  const does = mood(s, p), worry = does.brow > 0.5
  const blink = tick + 12 * sin(tick * 0.021) + 14 * sin(tick * 0.032)
  const shut = Math.max(p.shut, (1 - p.wide) * clamp(1.3 - Math.abs(blink % 173 - 99) * 0.29))
  const open = Math.max(p.mouth, does.open, s?.input.squeak ? 0.78 : 0)
  // 0 head, 1 lid, 2 & 3 ears. Spare row of each matrix carries the expression.
  bone(m, head, kind, shut, p.wide, open, clamp(does.smile + p.smile, -1.1, 1.2), [
    ...looks(head, p, tick, foot, viewer, glance), Math.max(p.low, does.low),
    clamp(p.brow + does.brow, -1, 1), p.arch, p.wry, Math.max(p.pucker, does.pucker),
    Math.max(p.grit, does.grit), p.splay, motion.earL, motion.earR,
  ])
  bone(m, lid, undefined, p.cheeks, red)
  const speed = s && !s.foot ? clamp(Math.abs(s.ride.v) / 14) : 0
  const droop = Math.max(p.droop, does.droop)
  for (const d of sides) {
    const f = hide ? scale(earOf(head, d, p.ears, droop, speed, d < 0 ? motion.earL : motion.earR, tick), 0) : earOf(head, d, p.ears, droop, speed, d < 0 ? motion.earL : motion.earR, tick)
    if (d < 0) bone(m, f, undefined, box ? 2 : +!!bare, p.dizzy, tick, motion.whisker)
    else bone(m, f, undefined, worry ? 1 : 0, motion.belly, +!!s?.gear?.goldPaws, bite)
  }
}

/** An ear: it turns on its root. Up in alarm, flat back in the wind, hanging when he is sad; `swing` is how far it lags behind him. */
function earOf(head: Frame, d: number, ears: number, droop: number, speed: number, swing: number, tick: number): Frame {
  const stand = ears + 0.04 * sin(tick * 0.13 + d) + swing
  return local(head, [-0.23 - speed * 0.109, 0.392 + 0.123 * stand, d * (0.858 - stand * 0.033)],
    -d * (0.44 + speed * 0.33 - ears * 0.19), -d * (0.14 + 0.28 * stand), stand * 0.34)
}

/** Where what he holds goes through his hand (draw/fit.ts). */
const HELD = [0.07, -0.1] as const

function joint(m: Sink, body: Frame, a: V3, b: V3, length: number, bend: V3) {
  const mid = elbow(a, b, length, bend), delta = sub(b, a), across = cross(delta, bend)
  bone(m, within(body, section(a, sub(mid, a), across)))
  bone(m, within(body, section(mid, delta, across)))
  bone(m, within(body, section(b, sub(b, mid), across)))
}

/** In order, palms, soles, sleeves and trousers. All starts and ends are in chest space. */
export function dressed(m: Sink, s: State, foot: Frame, body: Frame, head: Frame, p: Pose,
  side: number, motion: Follow, sign: number, viewer?: V3) {
  const act = s.act?.kind
  const drive = !s.foot && !s.fall && s.ride.kind === 'car'
  const holding = !act || ['look', 'lookUp', 'wheelie', 'tip', 'breath', 'where', 'feet'].includes(act)
  const rim = drive && s.ride.kind === 'car' && s.ride.model !== 'wagon' && (!s.ride.bare || s.ride.bare.rim)
    && (holding || act === 'nothing' && s.ride.bare?.rim) ? rimOf(s.ride.steer) : null
  bone(m, body, undefined, p.coil)
  const hands: Pose['hands'] = [...p.hands]
  for (const d of sides) {
    const h = hands[d < 0 ? 0 : 1]
    const direction = sub(h, shoulder(d))
    const point = act === 'point' && len(direction) > 1.1
    const grab = act === 'climb' || act === 'reins' || act === 'cheer' || act === 'pull' || act === 'hang' ||
      s.ride.kind === 'wheel' && (s.ride.danger > 0.32 || !!s.hang)
    const grip = grab || point ? 1 : drive ? 0.78 : s.fall || act === 'paw' ? 0.53 : clamp(0.3 - 0.45 * Math.max(p.wide, p.splay) + 0.7 * Math.max(0, -p.splay), -0.3, 1)
    if (sign && d < 0) {
      const f = handle(body, p)
      const o = atIn(f, [-HELD[0], 0, HELD[1]])
      hands[0] = relative(body, o)
      bone(m, { o, x: f.x, y: mul(f.z, -1), z: f.y }, undefined, d, 1, 0, 1)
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
      const r = s.ride.radius / (size * 1.25)
      const y = Math.sqrt(Math.max(0, r * r - v[0] * v[0])) - r
      if (Math.abs(v[2]) < r * 0.51) lift = Math.max(0, y + 0.067 - v[1])
    }
    return local(hips, add(v, WORLD.y, lift), 0, 0, p.toes[i])
  })
  // On the rind a sole is as round as that; in the air its toes hang down.
  const rind = !s.foot && !s.fall && s.ride.kind === 'wheel' && !s.ride.wet && !s.hang ? size * 1.25 / s.ride.radius : 0
  for (const [i, f] of feet.entries()) {
    const high = clamp((p.feet[i]![1] + (rind ? p.feet[i]![0] ** 2 * rind * 0.5 : 0) - 0.12) * 3)
    bone(m, f, undefined, rind * (1 - high), rind || s.fall ? 0.5 * high : 0)
  }
  for (const d of sides) joint(m, body, shoulder(d), hands[d < 0 ? 0 : 1], p.arms, ELBOW(d))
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
  // Between him and whoever looks, on the side his face is turned to, it stays down: never across his face.
  let bow = 1
  if (viewer) {
    const [vx, , vz] = unit(relative(foot, viewer)), [hx, , hz] = relative(foot, add(foot.o, head.x)), n = Math.hypot(vx, vz) || 1
    const across = (x: number, z: number) => (x * vz - z * vx) / n
    const same = clamp(across(-cos(yaw), sin(yaw)) * Math.sign(across(hx, hz)) * 2.4 + 0.75) * clamp((-cos(yaw) * vx + sin(yaw) * vz) / n * 2 + 0.6)
    a = a + (Math.min(a, -0.5) - a) * same
    bow = 1 - 0.8 * same
  }
  const back: V3 = [-cos(yaw), 0, sin(yaw)]
  const across: V3 = [-sin(yaw), 0, -cos(yaw)]
  for (let i = 0; i <= 18; i++) {
    const t = i / 18
    a += 0.024 + bow * p.curl * 0.43 * clamp((t - 0.36) * 4) + p.wag * t * sin(s.tick / 6 - t * 5) * 0.085
    const dir = add(mul(back, cos(a)), WORLD.y, sin(a))
    bone(m, within(foot, section(q, dir, across)))
    q = add(q, dir, 0.117)
  }
  bounds(m, head, 0.98, 0.99, 1.24)
  for (const h of hands) bounds(m, local(body, h), 0.21, 0.21, 0.21)
  for (const f of feet) bounds(m, f, 0.31, 0.12, 0.16)
}

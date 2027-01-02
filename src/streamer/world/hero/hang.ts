import { add, cross, dot, mix3, mul, sub, unit } from '../../deadwatch/ending/mesh'
import { clamp, ease, mix } from '../../roll/math'
import { bodyOf } from '../../roll/mouse'
import { pair, standing, toward, type Pose } from '../../roll/pose'
import { BODY, HANG, facing, held } from '../ride/hang'
import type { Frame, Hang, Shot, Sink, State, V3, Wheel } from '../types'
import { FACES } from './faces'
import { bearing, relative, scale, size, tumbling } from './frame'
import { mouse } from './mouse'
import type { HeroFrames } from './props'
import { drawWheel } from './wheel'

// He hangs from the cheese by his paws (ride/hang.ts). His hands are where the rim is, whatever the rest of him does; everything else is fright.

/** As large as he is on top of it (hero/mouse.ts). */
const big = size * 1.25
/** Seconds after he has caught himself: he looks down, at you, down again, at you. */
const DOWNWARDS = [[0, 0.36], [0.98, 1.2]] as const

/** 1 while he looks down, 0 while he looks at you. */
const looksDown = (t: number): number => Math.max(...DOWNWARDS.map(([a, b]) => ease((t - a) / 0.1 + 1) * ease((b - t) / 0.12)))

function hanging(p: Pose, s: State, h: Hang, eye: number) {
  const ticks = h.phase === 'hangs' ? s.tick - h.since : 0, t = ticks / 60
  const slips = clamp((ticks - HANG.holds) / HANG.finger, 0, HANG.fingers), last = ease((slips - HANG.fingers + 1.2) / 0.5)
  // They run and get nowhere; with one paw left they have given up.
  const run = s.tick * 0.44, wild = (1 - 0.8 * last) * (h.phase === 'over' ? 0.6 : 1)
  const foot = (i: 0 | 1): V3 => [0.52 * Math.sin(run + i * Math.PI) * wild, -0.08 + 0.34 * Math.max(0, Math.cos(run + i * Math.PI)) * wild, (i * 2 - 1) * 0.3]
  Object.assign(p, { up: 0.86, fore: 0, yaw: 0, hips: 0, side: 0.05 * Math.sin(run), roll: 0.06, coil: 0, feet: [foot(0), foot(1)], toes: [0.5 * Math.cos(run), -0.5 * Math.cos(run)],
    arms: 1.1, wide: 1, shut: 0, ears: 0.9, mouth: 0.45, curl: 0.2, lift: -1.7 + 0.25 * Math.sin(run), wag: 1, cock: 0, shell: 0.05, slip: 0.34 })
  const down = h.phase === 'hangs' ? looksDown(t) * (1 - ease(slips * 3)) : 1
  toward(p, 1 - down, { ...FACES.alarm, yaw: eye * 0.3, turn: eye * 0.62, nod: 0.12, wide: 0.85, brow: 1, ears: 0.35, cock: 0.12 * Math.sign(eye), you: 1 })
  toward(p, down, { ...FACES.scream, turn: eye * 0.35, nod: -0.75, mouth: 0.75, ears: 1, gaze: [1.5, -5, 0], you: 0 })
  // One paw gone: up to the other, quickly; and then only at you.
  toward(p, ease(slips * 3) * (1 - last), { ...FACES.scream, yaw: eye * 0.2, turn: eye * 0.2, nod: 0.42, mouth: 0.6, ears: 1, you: 0.5 })
  toward(p, last, { ...FACES.sad, yaw: eye * 0.34, turn: eye * 0.62, nod: 0.14, wide: 0.4, ears: -0.2, droop: 0.8, cock: 0.2 * Math.sign(eye), you: 1 })
}

/** On the alp: he hangs by the one paw that is on the cheese's side of him, and it lies on the lower red rim of the cheese; so far towards whoever looks, in radians round it. All of him hangs under that paw: `tilts` radians, his head away from the cheese and its brim clear of that paw, `off` metres farther out and `sags` lower than the rules
 * have him, until he slips and they have him that low themselves; `keeps`: with the last finger they would have him farther from the cheese than his arm is long. Both paws on the rim, and that right beside his head, had been pushed out of his cheeks to the same side and held nothing (an art director, 2027-01-01). */
const HOLDS = { round: 0.42, tilts: 0.52, off: 0.14, sags: 0.16, keeps: 0.2, far: 1.075 } as const
/** His frame as he hangs under that paw, out of the one in which the rules have him upright; `much` of it, and so long as it lasts after he has let go (hero/fall.ts). */
export function under({ o, x, y, z }: Frame, d: number, out: readonly [number, number], much: number): Frame {
  const a = -d * HOLDS.tilts * much, [c, n] = [Math.cos(a), Math.sin(a)], k = HOLDS.off * much
  return { o: add(o, [out[0], 0, out[1]], k), x, y: add(mul(y, c), z, n), z: add(mul(z, c), y, -n) }
}
/** On which side of him the cheese is: 1 his right. */
export const sideOf = (z: V3, out: readonly [number, number]): number => (z[0] * out[0] + z[2] * out[1] > 0 ? -1 : 1)
/** All but gone, and for a moment after it: the paw that held still up there, the other arm thrown back on its own side, one knee drawn up, the toes of the other foot spread to whoever looks. `d`: on which side of him the cheese is, 1 his right. So that one reads it in a fifth of a second it is never the same on both sides. */
export function letsGo(d: number, shakes = 0): Partial<Pose> {
  const each = <T,>(near: T, far: T): [T, T] => (d > 0 ? [far, near] : [near, far])
  return { hands: each<V3>([0.1, 1.02, d * 0.95], [-0.3, 0.5 + 0.1 * shakes, -d * 1.12]), arms: 1.12, feet: each<V3>([0.26, 0.06 + 0.05 * shakes, d * 0.36], [0.34, 0.56, -d * 0.36]), toes: each(0.85, -0.5), spreads: each(1, 0), splay: 1 }
}
/** Until then: his legs look for something to stand on, one always high while the other is down; the free paw reaches up for the cheese, past his own ear, and does not get there. */
function dangles(p: Pose, d: number, tick: number, slips: number): void {
  const run = tick * 0.3, high = (i: 0 | 1): number => 0.5 + 0.5 * Math.sin(run + i * Math.PI), foot = (i: 0 | 1): V3 => [0.12 + 0.3 * Math.cos(run + i * Math.PI), 0.06 + 0.42 * high(i), (i * 2 - 1) * 0.34]
  const reach = Math.max(0, Math.sin(tick * 0.13)), free: V3 = [0.15, 0.25 + 0.8 * reach, -d * (1.12 - 0.12 * reach)]
  Object.assign(p, { up: 0.8, feet: [foot(0), foot(1)], toes: [0.7 * high(0) - 0.5, 0.7 * high(1) - 0.5], spreads: [0, 0], arms: 1.05 })
  p.hands = d > 0 ? [free, p.hands[1]] : [p.hands[0], free]
  toward(p, ease(slips * 2.5), letsGo(d, Math.sin(tick * 1.1)))
}

/** On top of it on his belly, one leg, the other, and up it comes under him. */
function climbing(p: Pose, u: number, eye: number, tick: number) {
  const lies = ease(u / 0.2), kneels = ease((u - 0.24) / 0.16), stands = ease((u - 0.5) / 0.4)
  toward(p, lies, { ...FACES.strain, up: 0.42, roll: -0.7, nod: 0.75, ears: -0.6, yaw: 0, turn: 0, cheeks: 0.5, feet: [[-0.5, -0.3, -0.26], [0.32, 0.34, 0.5]], lift: 0.2 })
  toward(p, kneels, { ...FACES.works, up: 0.5, roll: -0.34, nod: 0.4, feet: [[-0.2, 0.1, -0.26], [0.3, 0.1, 0.36]], hands: pair(0.45, 0.2, 0.8), lift: 0.5 })
  const paw: V3 = [0.42, 0.92, 0.3]
  toward(p, stands, { ...standing(), ...FACES.glad, yaw: eye * 0.25, turn: eye * 0.4, nod: 0.14, ears: 0.6, you: 1,
    // The helmet, straight.
    hands: [[0.1, 0.5 + 0.12 * Math.sin(tick * 0.5), -1.05], paw], shell: 0.12 * Math.sin(clamp((u - 0.7) / 0.3) * Math.PI) })
}

export function hang(m: Sink, s: State, r: Wheel, h: Hang, shot: Shot, frames?: HeroFrames) {
  const it = held(h, s.tick, r.radius)
  const cheese = tumbling({ at: it.thing.at, q: it.thing.q, v: [0, 0, 0], w: [0, 0, 0] })
  drawWheel(m, s, cheese, r.radius)
  const out: V3 = [h.out[0], 0, h.out[1]]
  // He swings from his paws: out and back.
  const y = unit(add([0, Math.cos(it.swing), 0], out, -Math.sin(it.swing)))
  const yaw = facing(h), ahead: V3 = [Math.cos(yaw), 0, -Math.sin(yaw)]
  const z = unit(cross(ahead, y)), x = cross(y, z)
  const one = it.paws[0] < 0.5 ? it.grips[1] : null
  const from = one ? mix3(it.rim, one, 0.6) : it.rim
  const middle = add(add(from, y, -BODY.down - it.low), out, BODY.off)
  const p = standing(), own = s.map === 'alp'
  let foot: Frame = { o: middle, x, y, z }
  const eye = bearing({ ...foot, o: add(middle, y, -0.5) }, shot)
  hanging(p, s, h, eye)
  const side = sideOf(z, h.out)
  const slips = h.phase === 'hangs' ? clamp((s.tick - h.since - HANG.holds) / HANG.finger, 0, HANG.fingers) : 0
  // How much of that there is: it comes as he catches himself, and goes as he pulls himself up.
  const hung = !own ? 0 : h.phase === 'hangs' ? ease((s.tick - h.since + 6) / 12) : h.phase === 'pulls' ? 1 - ease(it.up / 0.3) : 0
  let low = middle
  if (hung) {
    foot = under({ ...foot, o: add(middle, [0, 1, 0], hung * (HOLDS.keeps * ease((slips - 2) / 2) - HOLDS.sags * (1 - ease(slips / 3)))) }, side, h.out, hung)
    low = foot.o
    if (h.phase === 'hangs') dangles(p, side, s.tick, slips)
  }
  const sole = (): V3 => add(low, foot.y, -p.up * big)
  if (h.phase === 'pulls') {
    const hung = sole()
    climbing(p, it.up, eye, s.tick)
    const [a, b] = [ease(it.up / 0.4), ease((it.up - 0.42) / 0.5)]
    const top: V3 = [h.edge[0] - h.out[0] * h.in, h.edge[1] + 2 * r.radius, h.edge[2] - h.out[1] * h.in]
    const up = mix3(hung, add(it.on, [0, 1, 0], 0.05), a)
    const o = add(add(mix3(up, top, b), [0, 1, 0], 0.42 * Math.sin(Math.PI * a) * (1 - b) + 0.7 * Math.sin(Math.PI * b)), out, 0.35 * Math.sin(Math.PI * a))
    foot = level(o, mixYaw(yaw, h.yaw, ease((it.up - 0.3) / 0.5)), y, 1 - a)
  } else if (h.phase === 'over') {
    // Head over heels after it, and then he has it.
    const u = clamp((s.tick - h.since) / HANG.over), k = ease(u)
    const o = add(mix3(add(h.from.him, [0, 1, 0], -0.55), sole(), k), [0, 1, 0], 0.5 * Math.sin(Math.PI * u))
    foot = level(o, mixYaw(h.yaw, yaw, k), y, k)
    toward(p, 1 - ease((u - 0.45) / 0.5), { hands: [[0.2, 1.25, -0.9], [0.2, 1.25, 0.9]], feet: pair(-0.5, 0.2, 0.4), nod: 0.1, mouth: 1 })
  } else foot = { ...foot, o: sole() }
  // Whatever he does, his paws are on the rim.
  const body = bodyOf(scale(foot, big), p)
  const holds = h.phase === 'over' ? ease(((s.tick - h.since) / HANG.over - 0.45) / 0.45) : h.phase === 'pulls' ? 1 - ease((it.up - 0.26) / 0.14) : 1
  if (hung) {
    // The lower rim, a little to the side from which one looks, and his palm on it from outside.
    const n = mul(cheese.z, Math.sign(cheese.z[1]) || 1), e: V3 = [-h.out[1], 0, h.out[0]], near = Math.sign((h.seen[0] - h.edge[0]) * e[0] + (h.seen[2] - h.edge[2]) * e[2]) || 1, to = unit(sub(it.rim, add(it.thing.at, n, dot(sub(it.rim, it.thing.at), n))))
    const grip = add(add(add(it.thing.at, n, -0.43 * r.radius), to, Math.cos(HOLDS.round) * HOLDS.far * r.radius), e, near * Math.sin(HOLDS.round) * HOLDS.far * r.radius), i = side > 0 ? 1 : 0
    p.hands[i] = mix3(p.hands[i], relative(body, grip), hung)
    return mouse(m, s, foot, p, Math.sign(eye) || -1, shot, frames)
  }
  // His left is the paw on his left, whichever way he has turned.
  const swaps = relative(body, it.grips[0])[2] > relative(body, it.grips[1])[2] ? 1 : 0
  for (const i of [0, 1] as const) {
    const grip = it.grips[i ^ swaps as 0 | 1]!
    const k = holds * (i === swaps ? it.paws[0] : 1)
    // The paw that has slipped swings round and finds nothing.
    const a = s.tick * 0.5
    const lost: V3 = [0.35 + 0.3 * Math.sin(a), mix(0.9, 0.2, ease((s.tick - h.since - HANG.holds) / 40)) + 0.25 * Math.cos(a), (i * 2 - 1) * 0.95]
    p.hands[i] = mix3(h.phase === 'hangs' && it.paws[0] < 1 && i === swaps ? lost : p.hands[i], relative(body, grip), k)
  }
  return mouse(m, s, foot, p, Math.sign(eye) || -1, shot, frames)
}

const mixYaw = (a: number, b: number, u: number): number => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * u
/** Upright, or so much of the way to `y`. */
function level(o: V3, yaw: number, y: V3, k: number): Frame {
  const up = unit(mix3([0, 1, 0], y, k)), z = unit(cross([Math.cos(yaw), 0, -Math.sin(yaw)], up))
  return { o, x: cross(up, z), y: up, z }
}

// What Dot and the dead share: a pose, and the bones it works out to. A pose is a flat list of numbers, so any two can
// be mixed, mirrored and pushed past each other (dance.ts); the arms and legs are worked out from where the hands and
// feet are, so a planted foot stays planted.
import { add, atIn, clamp, cross, dot, len, lerp, mix3, mul, sub, turned, unit, within } from './mesh'
import type { Frame, V3 } from './mesh'

/**
 * Lengths in metres, angles in radians. She faces whoever looks at her: `a` is the arm and leg on the picture's left (her
 * right, the punch hand), `b` the other. x grows to the picture's right, z towards the camera.
 */
export const REST = {
  // The whole of her: where she stands, and which way she is turned.
  x: 0, z: 0, up: 0, turn: 0,
  // The pelvis: aside, height, forward; its turn, its tuck (forward), its tilt (the top to the left).
  hx: 0, hy: 0.6, hz: 0, hyaw: 0, hpitch: 0, hroll: 0,
  // The ribs on it, and the head: turned from the way she faces, whatever the ribs do.
  cyaw: 0, cpitch: 0.04, croll: 0, cx: 0,
  nyaw: 0, npitch: 0, nroll: 0, nx: 0, nz: 0,
  // The hands, from the ground under her; how shut the fist is, the first finger out, and the wrist's bend and twist.
  ax: -0.34, ay: 0.72, az: 0.14, af: 0.7, ap: 0, aw: 0, at: 0,
  bx: 0.34, by: 0.72, bz: 0.14, bf: 0.7, bp: 0, bw: 0, bt: 0,
  // The elbows: 0 hanging, 1 out to the side, -1 in front.
  ae: 0.5, be: 0.5,
  // The shoulders, shrugged.
  as: 0, bs: 0,
  // The feet: place, height of the sole, toes out, heel up.
  lx: -0.15, ly: 0, lz: 0, lo: 0.35, lh: 0,
  rx: 0.15, ry: 0, rz: 0, ro: 0.35, rh: 0,
  // The knees: 0 ahead, 1 out.
  lk: 0.35, rk: 0.35,
  // The face: each brow up, the lids down, the mouth's smile, the eyes aside, a wink of the eye on the picture's right.
  ba: 0, bb: 0, lid: 0.42, smile: 0, look: 0, wink: 0, jaw: 0,
}
export type Pose = typeof REST
export const KEYS = Object.keys(REST) as (keyof Pose)[]

const PAIRS: readonly [keyof Pose, keyof Pose][] = [
  ['ax', 'bx'], ['ay', 'by'], ['az', 'bz'], ['af', 'bf'], ['ap', 'bp'], ['aw', 'bw'], ['at', 'bt'], ['ae', 'be'],
    ['as', 'bs'],
  ['lx', 'rx'], ['ly', 'ry'], ['lz', 'rz'], ['lo', 'ro'], ['lh', 'rh'], ['lk', 'rk'],
]
const FLIPS: readonly (keyof Pose)[] = ['x', 'turn', 'hx', 'hyaw', 'hroll', 'cyaw', 'croll', 'cx', 'nyaw', 'nroll',
  'nx', 'ax', 'bx', 'lx', 'rx', 'look']

/** The pose in a mirror. */
export function mirrored(p: Partial<Pose>): Partial<Pose> {
  const out: Partial<Pose> = { ...p }
  for (const [l, r] of PAIRS) {
    delete out[l]
    delete out[r]
    if (p[l] !== undefined) out[r] = p[l]
    if (p[r] !== undefined) out[l] = p[r]
  }
  for (const k of FLIPS) if (out[k] !== undefined) out[k] = -out[k]!
  return out
}

/** The measure of a body. Dot is the measure of the poses; the dead are taller. */
export interface Build {
  /** Everything in a pose, this many times over. */
  size: number
  thigh: number
  shin: number
  upper: number
  fore: number
  /** From the middle: the hip joints and the shoulders. */
  hips: number
  shoulders: number
  /** Up the spine from the pelvis to the ribs, and from the ribs to the neck and to the shoulders. */
  spine: number
  neck: number
  shoulderUp: number
  /** From the neck to the middle of the head. */
  head: number
  ankle: number
}

export interface Limb {
  from: V3
  bend: V3
  to: V3
}
export interface Bones {
  root: Frame
  pelvis: Frame
  ribs: Frame
  head: Frame
  armA: Limb
  armB: Limb
  legL: Limb
  legR: Limb
  footL: Frame
  footR: Frame
}

/** The joint between two bones of these lengths, bent towards `pole`; one that cannot reach stretches a little, then stops. */
function reach(from: V3, to: V3, l1: number, l2: number, pole: V3, stretch = 1.1): Limb {
  const d = sub(to, from)
  const far = len(d)
  const most = (l1 + l2) * stretch
  const end = far > most ? add(from, mul(d, most / far)) : to
  const dist = Math.max(1e-4, Math.min(far, most))
  const k = Math.max(1, dist / ((l1 + l2) * 0.999))
  const [a, b] = [l1 * k, l2 * k]
  const n = mul(d, 1 / (far || 1))
  const cos = clamp((a * a + dist * dist - b * b) / (2 * a * dist), -1, 1)
  const side = unit(sub(pole, mul(n, dot(pole, n))))
  return { from, bend: add(add(from, n, a * cos), side, a * Math.sqrt(Math.max(0, 1 - cos * cos))), to: end }
}

export function bonesOf(p: Pose, b: Build): Bones {
  const k = b.size
  const root = turned([p.x * k, p.up * k, p.z * k], p.turn)
  const pelvis = within(root, turned([p.hx * k, p.hy * k, p.hz * k], p.hyaw, p.hpitch, p.hroll))
  const lift = b.spine * k
  // The ribs stand half way between the pelvis's up and the root's.
  const chest = turned([0, 0, 0], p.hyaw + p.cyaw, p.hpitch * 0.4 + p.cpitch, p.hroll * 0.35 + p.croll)
  const upPelvis = pelvis.y
  const ribs0 = within(root, chest)
  const mid = add(add(pelvis.o, upPelvis, lift * 0.5), ribs0.y, lift * 0.5)
  const ribs: Frame = { ...ribs0, o: add(mid, root.x, p.cx * k) }
  const neck = add(ribs.o, ribs.y, b.neck * k)
  const h = within(root, turned([0, 0, 0], p.nyaw + (p.hyaw + p.cyaw) * 0.2, p.npitch, p.nroll + p.croll * 0.25))
  const head: Frame = { ...h, o: add(add(add(neck, h.y, b.head * k * 0.7), ribs.y, b.head * k * 0.3), root.x,
    p.nx * k) }
  head.o = add(head.o, root.z, p.nz * k)

  const arm = (side: -1 | 1): Limb => {
    const [hx, hy, hz, e, s] = side < 0 ? [p.ax, p.ay, p.az, p.ae, p.as] : [p.bx, p.by, p.bz, p.be, p.bs]
    const from = atIn(ribs, [side * (b.shoulders - s * 0.02) * k, (b.shoulderUp + s * 0.05) * k, 0])
    const to = atIn(root, [hx * k, hy * k, hz * k])
    // Hanging it points down and back; out, to the side; in front, forwards.
    const out = clamp(e)
    const pole = add(add(mul(ribs.x, side * lerp(0.35, 1.2, out)), ribs.y, lerp(-1, 0.05, out)), ribs.z,
      e < 0 ? -e : -0.35)
    return reach(from, to, b.upper * k, b.fore * k, pole)
  }
  const foot = (side: -1 | 1): Frame => {
    const [fx, fy, fz, o, heel] = side < 0 ? [p.lx, p.ly, p.lz, p.lo, p.lh] : [p.rx, p.ry, p.rz, p.ro, p.rh]
    // A lifted heel turns on the ball of the foot.
    return within(root, turned([fx * k, (fy + 0.1 * Math.sin(Math.max(0, heel))) * k, fz * k], side * o, heel, 0))
  }
  const leg = (side: -1 | 1, f: Frame): Limb => {
    const out = side < 0 ? p.lk : p.rk
    const from = atIn(pelvis, [side * b.hips * k, -0.03 * k, 0])
    const to = add(f.o, f.y, b.ankle * k)
    const pole = add(mul(root.z, 1 - 0.55 * out), root.x, side * (0.12 + out))
    return reach(from, to, b.thigh * k, b.shin * k, pole, 1.04)
  }
  const [footL, footR] = [foot(-1), foot(1)]
  return { root, pelvis, ribs, head, armA: arm(-1), armB: arm(1), legL: leg(-1, footL), legR: leg(1, footR), footL,
    footR }
}

/** Points down the spine from under the pelvis to the neck, with the way the body faces at each. */
export function spineOf(j: Bones, b: Build, n: number, below: number): { o: V3; x: V3; z: V3; u: number }[] {
  const k = b.size
  const a = add(j.pelvis.o, j.pelvis.y, -below * k)
  const d = add(j.ribs.o, j.ribs.y, b.neck * k)
  const l = len(sub(d, a)) * 0.38
  const p1 = add(a, j.pelvis.y, l)
  const p2 = add(d, j.ribs.y, -l)
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n
    const m = mix3(mix3(a, p1, u), mix3(p1, p2, u), u)
    const q = mix3(mix3(p1, p2, u), mix3(p2, d, u), u)
    const o = mix3(m, q, u)
    const t = unit(sub(q, m))
    const w = clamp((u - 0.2) / 0.6)
    const x0 = mix3(j.pelvis.x, j.ribs.x, w * w * (3 - 2 * w))
    const x = unit(sub(x0, mul(t, dot(x0, t))))
    return { o, x, z: cross(x, t), u }
  })
}

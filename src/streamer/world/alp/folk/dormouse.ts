import { add, cross, dot, mix3, sub, unit } from '../../../deadwatch/ending/mesh'
import { Shape, type Lump } from '../../cast/craft/clay'
import { figure, show, type Skin } from '../../cast/craft/figure'
import { at, atIn, clamp, sized, smooth, turned, type Frame, type V3 } from '../../cast/paint'
import { against, lying } from '../../hero/dome'
import type { Lift, LiftPose } from '../../isle/lift'

const { sin, cos, abs, PI } = Math
const O: V3 = [0, 0, 0]
const EYE: V3 = [0.486, 0.062, 0.498]
type Side = 'R' | 'L'
const tail = ['rump', 't1', 't2', 't3', 't4', 't5', 't6', 't7', 't8', 't9', 'tip'] as const
type Leg = `${'fore' | 'hind'}${Side}`
type Bone = 'body' | 'chest' | 'loin' | 'head' | 'lid' | 'eye' | 'nose' | `ear${Side}` | typeof tail[number] | `${Leg}${1 | 2 | 3}`
type Pose = Partial<Record<Bone, Frame>>
type Part = Skin<Bone, 'gold' | 'cream' | 'nut' | 'sable' | 'rose' | 'nose' | 'root' | 'pad' | 'tip' | 'tips'>

/** Over his chest and over his loins he bends, for he lies over a helmet like a cloth: where each of them begins to, along him. */
const CHEST = 0.3, LOIN = -0.5
/** How much of him lies round it, and how far he sinks into himself there: his belly is soft. */
const LIES = { hind: -1.15, fore: 0.75, lifts: 0.05, deep: 0.12 } as const
const back: Part = {
  hold: ([x]) => x < -0.2 ? ['body', 'loin', smooth((-x - 0.2) / 0.55)] : ['body', 'chest', smooth((x + 0.05) / 0.5)],
  hair: { many: 5400, long: ([, y]) => 0.2 * smooth(y * 4), wide: 0.03, stands: 0.36, wild: 0.34, way: () => [-1, -0.32, 0] },
  stuff: 'pelt', paint: ['gold', 'cream', 'tips'], bone: 'body', up: [1, 0.32, 0], round: [0, 0.93, 0],
  soft: 0.29, worn: 0.9,
  patch: ([x, y, z]) => 0.45 - x + 0.55 * abs(z) + 0.36 * (y - 0.74),
  lumps: [
    { at: [-0.29, 0.93, 0], r: [1.03, 0.971, 0.924] },
    { at: [-0.064, 0.56, 0.036], r: [0.9, 0.57, 0.85] },
    { at: [-0.095, 0.475, 0.59], r: [0.562, 0.493, 0.395], soft: 0.16 },
    { at: [-0.095, 0.475, -0.59], r: [0.562, 0.493, 0.395], soft: 0.16 },
  ],
  carve: ([, y]) => 0.015 - y,
}

// Made with his head on a table of its own. The lashes and the little split under his nose
// follow the surface even over the full part of his cheeks.
const cheeks: Lump<Bone>[] = [
  { at: O, r: [0.69, 0.642, 0.748] },
  { at: [0.25, -0.185, 0.346], r: [0.397, 0.364, 0.381] },
  { at: [0.25, -0.185, -0.346], r: [0.397, 0.364, 0.381] },
  { at: [0.526, -0.089, 0], r: [0.288, 0.236, 0.311] },
  { at: [0.624, -0.194, 0.103], r: [0.223, 0.165, 0.199], soft: 0.086 },
  { at: [0.624, -0.194, -0.103], r: [0.223, 0.165, 0.199], soft: 0.086 },
  { at: [0.562, -0.336, 0], r: [0.201, 0.131, 0.192], soft: 0.09 },
]
const face = new Shape(cheeks, 0.139, () => 0)
const onFace = (y: number, z: number, by = 0): V3 => {
  let low = 0.22, high = 1
  for (let i = 0; i < 14; i++) {
    const x = (low + high) * 0.5
    if (face.at(x, y, z) > 0) high = x
    else low = x
  }
  return [high + by, y, z]
}
const head: Part = {
  hair: {
    many: 4200, wide: 0.02, stands: 0.3, wild: 0.34, dense: ([x]) => (x > 0.3 ? 2.6 : 1), way: ([x, y, z]) => [x - 0.95, y + 0.12, z],
    long: ([x, y, z]) => {
      const eye = Math.hypot(x - EYE[0], (y - EYE[1]) * 1.3, abs(z) - EYE[2]), nose = Math.hypot(x - 0.82, y + 0.12, z)
      return nose < 0.13 ? 0 : 0.036 + 0.12 * clamp((nose - 0.4) * 1.7) * clamp((eye - 0.17) * 3.4)
    },
  },
  stuff: 'pelt', paint: ['gold', 'cream', 'tips'], bone: 'head', table: 'head', cell: 0.675,
  round: [0.874, -0.115, 0], up: [1, 0.13, 0], worn: 0.62, lumps: cheeks, soft: 0.139,
  patch: ([x, y, z]) => y + 0.135 + 0.061 * cos(10 * z) - 0.143 * smooth((x - 0.56) * 4.6),
}
const lash = (t: number): V3 => {
  const u = 2 * t - 1
  return onFace(0.026 + 0.071 * u * u + 0.021 * u, 0.497 + 0.134 * u, 0.013)
}
const whisker = (i: number): Part => {
  const high = -0.128 - 0.037 * i, side = 0.249 + 0.018 * cos(i * 4)
  const [x] = onFace(high, side)
  return {
    stuff: 'pelt', paint: i === 2 ? 'cream' : 'sable', bone: 'head', table: 'head', pair: true, near: i < 3 ? 1 : 2,
    line: {
      path: (t) => [x - 0.023 + t * (0.23 - 0.041 * i) - t * t * (0.39 + 0.095 * sin(i * 4)),
        high + t * (0.381 - 0.103 * i) - t * t * (0.155 + 0.032 * i), side + t * (0.845 + 0.105 * sin(5 * i))],
      r: 0.0036, steps: 7, sides: 4,
      flat: (t) => [0.002 * (1 - t), 0.0045 * (1 - t ** 2), 0],
    },
  }
}
const features: Part[] = [
  head,
  {
    // Only this eye ever opens. Even then its corners stay where they were.
    stuff: 'cornea', paint: ['sable', 'nut', 'sable'], bone: 'eye', table: 'eye', near: 1, worn: 1,
    bead: { at: O, out: [1, 0, 0], r: [0.171, 0.144, 0.077] },
  },
  ...(['R', 'L'] as const).map((side): Part => ({
    stuff: 'pelt', paint: 'sable', bone: 'head', table: 'lashes',
    also: side === 'R' ? { bone: 'lid', by: ([,, z]) => smooth(1 - ((z - 0.497) / 0.139) ** 2) } : undefined,
    line: {
      path: (t) => {
        const [x, y, z] = lash(t)
        return [x, y, side === 'R' ? z : -z]
      },
      r: (t) => 0.003 + 0.019 * sin(t * Math.PI) ** 0.57, sides: 6, steps: 11,
    },
  })),
  {
    // The line under the nose forks, and disappears in the cream.
    stuff: 'pelt', paint: 'root', bone: 'head', pair: true, table: 'mouth', near: 1,
    line: {
      path: (t) => onFace(-0.232 - 0.055 * sin(t * 3.46), t * 0.169, 0.008),
      r: (t) => 0.015 * (1 - t ** 3), steps: 9, sides: 5,
    },
  },
  {
    stuff: 'pelt', paint: 'root', bone: 'head', table: 'mouth', near: 1,
    line: { path: (t) => onFace(-0.13 - 0.105 * t, 0, 0.006), r: 0.011, steps: 4, sides: 5 },
  },
  {
    stuff: 'slug', paint: ['nose', 'rose'], bone: 'nose', table: 'nose', worn: -0.74,
    patch: ([, y]) => 0.052 - y,
    lathe: { at: O, axis: [1, 0, 0], sides: 15, rows: [
      [-0.09, 0.002], [-0.04, 0.097], [0.012, 0.112], [0.062, 0.086], [0.078, 0.031], [0.08, 0.001],
    ] },
    warp: ([x, y, z]) => [x, y * 0.767 + 0.031 * (z / 0.11) ** 2, z * (1 + y * 3.5)],
  },
  {
    stuff: 'dark', paint: 'root', bone: 'nose', table: 'nose', near: 2, pair: true,
    line: { path: (t) => [0.076 - 0.035 * t, 0.007 + 0.035 * t * t, 0.033 + 0.056 * t],
      r: (t) => 0.011 * sin(t * Math.PI), steps: 5, sides: 5 },
  },
  ...[0, 1, 2, 3, 4].map(whisker),
  {
    // The ear turns in on itself. It is dark in the well, pink just inside the rim and gold outside.
    stuff: 'slug', paint: ['nut', 'rose', 'gold'], bone: 'earR', pair: true, table: 'ears', worn: -1.26,
    patch: ([x]) => -0.016 - x, band: ([, y, z]) => 0.219 - Math.hypot(y, z),
    lathe: {
      at: O, axis: [1, 0, 0], sides: 18, rows: [
        [-0.12, 0.001], [-0.101, 0.129], [-0.046, 0.216], [0.027, 0.258], [0.074, 0.246],
        [0.086, 0.211], [0.057, 0.178], [-0.021, 0.132], [-0.072, 0.001],
      ],
    },
    warp: ([x, y, z]) => [x + z * 0.12, y * 1.076 + z * 0.08, z * (0.98 + 0.8 * y)],
  },
]

const TAIL = 4.15
const brush: Part = {
  // One sweep, made straight. The long silky hairs all grow towards the tip.
  stuff: 'pelt', paint: ['gold', 'tip', 'tips'], bone: 'rump', table: 'tail',
  hair: { many: 2700, long: ([x]) => 0.27 + 0.07 * smooth(x / 2), wide: 0.03, stands: 0.55, wild: 0.4, way: () => [1, 0, 0] },
  patch: ([x]) => 3.59 - x,
  line: {
    path: (t) => [t * TAIL, 0, 0], steps: 40, sides: 14,
    r: (t) => (0.112 + 0.077 * smooth(2.15 * t)) * (1 - smooth((t - 0.77) / 0.23)),
  },
  hold: ([x]) => {
    const u = x * (tail.length - 1) / TAIL, i = Math.min(tail.length - 2, Math.floor(u))
    return [tail[i]!, tail[i + 1]!, u - i]
  },
}

// Transport the same cross section all the way round the curl, even where it hangs straight down.
function sweep(bones: Pose, names: readonly Bone[], path: readonly V3[], across: V3) {
  let side = across
  for (const [i, bone] of names.entries()) {
    const a = path[Math.max(0, i - 1)]!, b = path[Math.min(i + 1, path.length - 1)]!
    const x = unit(sub(b, a))
    if (abs(dot(side, x)) > 0.986) side = abs(x[1]) > 0.88 ? [1, 0, 0] : [0, 1, 0]
    const y = unit(cross(side, x))
    side = cross(x, y)
    bones[bone] = { o: path[i]!, x, y, z: side }
  }
}

const foot = (hind: boolean): Part[] => {
  const leg = hind ? 'hindR' : 'foreR'
  return [
    {
      // One soft sleeve from inside the shoulder over the elbow to the knuckles.
      stuff: 'pelt', paint: ['gold', 'cream', 'pad'], bone: `${leg}1`, pair: true, table: 'feet',
      hair: { many: 190, long: ([x]) => 0.1 * smooth((0.98 - x) * 3), wide: 0.032, stands: 0.34, way: () => [1, 0, 0] },
      patch: ([x]) => 0.556 - x, band: ([x]) => 1.046 - x,
      line: {
        path: (t) => [1.148 * t, 0, 0], steps: 14, sides: 10,
        r: (t) => (0.108 + (hind ? 0.118 : 0.072) * (1 - smooth(t * 1.41)))
          * smooth(t * 6) * (1 - smooth((t - 0.876) / 0.124)),
        wide: (t) => 1 + 0.32 * smooth((t - 0.54) * 3),
      },
      hold: ([x]) => x < 0.5 ? [`${leg}1`, `${leg}2`, x * 2] : [`${leg}2`, `${leg}3`, clamp(2 * x - 1)],
    },
    ...[-1, 0, 1].map((i): Part => ({
      stuff: 'slug', paint: 'pad', bone: `${leg}3`, pair: true, table: 'feet', near: 1, worn: -1.19,
      line: {
        path: (t) => [1.037 + (0.148 - 0.027 * i * i) * sin(t * 1.56), 0.008 - 0.077 * t * t,
          i * (0.061 + 0.022 * t)],
        r: (t) => 0.046 * (1 - smooth((t - 0.61) / 0.39)), steps: 7, sides: 7,
      },
    })),
  ]
}

function chain<T extends Bone>(names: readonly T[], length: number): Record<T, V3> {
  const joints = {} as Record<T, V3>
  names.forEach((name, i) => { joints[name] = [length * i / (names.length - 1), 0, 0] })
  return joints
}
const limbs = (leg: Leg) => [`${leg}1`, `${leg}2`, `${leg}3`] as const
const joints: Record<Bone, V3> = {
  body: O, chest: [CHEST, 0, 0], loin: [LOIN, 0, 0], head: O, eye: O, lid: O, nose: O, earR: O, earL: O,
  ...chain(tail, TAIL), ...chain(limbs('foreR'), 1), ...chain(limbs('foreL'), 1),
  ...chain(limbs('hindR'), 1), ...chain(limbs('hindL'), 1),
}

const HAZEL = figure({
  id: 'alp.dormouse', cell: 0.143, reach: 3.4, bones: joints,
  paints: { gold: 0xc9964c, tips: 0xefca8c, cream: 0xccc4a7, nut: 0x84502f, sable: 0x231418,
    rose: 0xc47b61, nose: 0x9d4b40, root: 0x502528, pad: 0xcc917d, tip: 0x85502c },
  skins: [back, brush, ...features, ...foot(false), ...foot(true)],
})

// At rest it comes all the way round from under his left hip and makes a pillow for his chin.
const pillow: readonly V3[] = [
  [-0.93, 0.61, -0.21], [-1.17, 0.462, -0.637], [-0.818, 0.346, -0.992], [-0.216, 0.305, -1.04],
  [0.333, 0.284, -0.96], [0.839, 0.29, -0.731], [1.119, 0.282, -0.356], [1.154, 0.277, 0.116],
  [1.06, 0.329, 0.528], [0.883, 0.447, 0.815], [0.561, 0.59, 0.882],
]

/** His back over his loins, for what lies on it while he rides (alp/guest.ts). */
export function onLoins({ dome }: LiftPose): Frame {
  const f = dome ? lying(dome, LIES)?.(-0.24) : null
  return at(f ?? turned([-0.3, 0, 0], 0), [0, 1.24, 0])
}

// The limbs follow the bend a moment after the cheek. When the hats straighten up they swing past.
const sway = new WeakMap<object, { time: number; angle: number; speed: number }>()
function following({ me, now }: LiftPose, lean: number): number {
  if (!me) return lean
  const last = sway.get(me), dt = last ? now - last.time : 0
  if (!last || dt < 0 || dt > 0.2) {
    sway.set(me, { time: now, angle: lean, speed: 0 })
    return lean
  }
  // Damped pendulum about the new rest angle, sampled at picture time.
  const x = last.angle - lean, y = (last.speed + 6 * x) / 10, a = dt * 10, d = Math.exp(-6 * dt)
  const offset = (x * cos(a) + y * sin(a)) * d
  last.time = now
  last.angle = lean + offset
  last.speed = (y * cos(a) - x * sin(a)) * d * 10 - 6 * offset
  return clamp(last.angle, -1, 1)
}

/** By Codex: his face, his poses, the tail he sleeps on. The coat is the workshop's. */
export const DORMOUSE: Lift = {
  id: 'dormouse', at: [-58, -176, -0.6], to: 'alp.dormouse.home', tall: 1.35, weight: 0.8, wide: 1.47, room: 2,
  draw(sink, p) {
    const { t, does, now, asleep = 0, him } = p
    const rides = does === 'rides', waits = does === 'waits', home = does === 'there'
    const walks = does === 'walks' || does === 'runs' || does === 'comes'
    const air = does === 'flies' ? 1 : rides ? p.high : 0
    const flat = rides || does === 'flies' ? 1 : does === 'hops' ? smooth(t / 0.44)
      : does === 'leaves' ? 1 - smooth(t / 0.57) : does === 'sits' ? 1 - smooth(t / 0.52) : 0
    const lean = rides ? clamp(-p.lean * 1.57, -0.94, 0.94) : 0
    const swing = following(p, lean)
    const wind = rides ? smooth(abs(p.v) / 11) : 0
    const near = him ? 1 - smooth((Math.hypot(...him) - 3) / 11) : 0

    // A short intake of breath, one long sigh, a pause. Every few breaths, a sprint.
    const phase = now * 2.09 + (p.seed ?? 0)
    const breath = sin(phase + 0.44 * sin(phase)) * (1 - 0.36 * asleep)
    const dream = walks ? 1 : smooth((sin(now * 1.04 - 0.72) - 0.31) * 2.8) * (home ? 0.33 : 1)
    const twitch = sin(phase * 11) * smooth((cos(phase * 1.52) - 0.77) * 5)
    const run = now * (walks ? does === 'walks' ? 8 : 13 : 12)
    const step = walks ? abs(sin(run)) : 0
    // Just enough of a look to be sure. He moves over in two goes, then lets his head drop.
    const look = home ? smooth((t - 0.29) * 2.67) * (1 - smooth((t - 1.67) * 2.3)) * (1 - asleep) : 0
    const over = home ? 0.28 * smooth((t - 1.1) * 2.63) + 0.19 * smooth((t - 1.59) * 2.9) : 0
    const push = home ? sin(over / 0.47 * 2 * PI) ** 2 : 0
    const press = p.squash * 0.119
    const base = turned([-0.126 * flat, 0.099 * push + 0.078 * step, over + 0.225 * lean],
      0.4 * over + 0.19 * lean, 0.31 * lean, 0.056 * wind)
    const shape: V3 = walks ? [0.637, 0.636, 0.627] : [1, 1 - 0.327 * flat, 1 - 0.228 * flat]
    const broad: V3 = [shape[0] + press * 0.37, shape[1] - press + breath * 0.027, shape[2] + press * 0.66 + breath * 0.016]
    const body = sized(at(base, walks ? [0.043, 0.382, 0] : O), broad)
    // On the round of a helmet he lies as that is, chest, belly and loins.
    const along = rides && p.dome ? lying(p.dome, LIES) : null
    // Everything else of him goes along with the part of him it hangs on.
    const part = (x: number): number => clamp(x, LOIN, CHEST + 0.2), put = (v: V3): V3 => { if (!along) return atIn(base, v); const x = part(v[0]); return atIn(along(x), [v[0] - x, v[1], v[2]]) }
    const bones: Pose = along ? { body: sized(along(0), broad), chest: sized(along(CHEST * broad[0]), broad), loin: sized(along(LOIN * broad[0]), broad) } : { body, chest: at(body, [CHEST, 0, 0]), loin: at(body, [LOIN, 0, 0]) }
    const shake = does === 'cross' ? sin(t * 16) * 0.093 : 0
    const head = bones.head = walks
      ? sized(at(base, [0.221, 1.523 - 0.031 * step, 0], 0.098 * cos(run), 0.16, -0.192 - 0.049 * step), 0.824)
      : at(along ? { ...along(CHEST), o: put(O) } : base, [
        0.45 - 0.039 * breath + 0.119 * flat,
        1.035 - 0.458 * flat + 0.134 * look - press + 0.018 * breath - 0.071 * abs(lean) + 0.142 * air,
        0.028 + 0.181 * lean + 0.104 * flat + shake,
      ], -0.069 - 0.21 * look + shake + 0.16 * over - 0.32 * flat, 0.117 + 0.52 * flat + 0.43 * lean - 0.22 * look,
      -0.088 - 0.02 * breath + 0.196 * look - 0.08 * over - 0.239 * flat + 0.181 * air)
    bones.nose = at(head, [0.825 + 0.008 * twitch, -0.109 + 0.007 * twitch + 0.006 * breath, 0])
    bones.lid = at(head, [0.018 * look, 0.149 * look, 0.027 * look])
    if (look > 0.012) {
      bones.eye = sized(at(head, [EYE[0] + 0.023, EYE[1] + 0.04 * look, EYE[2]], -0.727, 0, 0.04),
        [0.83, 0.524 * look, 1])
    }

    // The tail flops over the back of the hat. A wave travels from the root to the tip.
    const trail = pillow.map((point, i): V3 => {
      const u = i / (tail.length - 1), curl = smooth((u - 0.63) * 2.8)
      const lag = sin(now * 4.32 - 5 * u)
      if (walks) return atIn(base, [-0.431 - 2.36 * u, 0.597 - 0.285 * sin(3.23 * u) + 0.22 * curl,
        -0.77 * sin(4.4 * u) + 0.29 * u * lag])
      const down: V3 = [
        -0.863 - 0.706 * sin(u * PI) - 0.61 * u - wind * 0.494 * u - 0.283 * air * u,
        0.615 - 2.126 * u + 0.584 * curl + 0.59 * u * air + 0.113 * u * lag,
        -0.2 - 0.515 * sin(4.46 * u) + u * (0.327 * lag + 0.962 * swing),
      ]
      const still = add(point, [0, 0.069 * dream + 0.053 * breath, -0.096 * push], curl)
      return put(mix3(still, down, flat))
    })
    sweep(bones, tail, trail, base.y)

    for (const side of ['R', 'L'] as const) {
      const k = side === 'R' ? 1 : -1, stride = cos(run) * dream * k, kick = sin(run) * dream * k
      const flick = twitch * (0.13 + (waits ? p.wave * near * 0.25 : 0) + (rides ? p.danger * 0.17 : 0))
      bones[`ear${side}`] = at(head, [-0.173 - 0.085 * wind, 0.56 + (k > 0 ? 0.04 * look : -0.046), 0.557 * k],
        -0.5 * k, k * (0.33 - 0.12 * k + flick), 0.17 + 0.43 * wind + 0.21 * air)

      // On his feet he sleepwalks with both hands reaching straight ahead. On a hat he goes limp.
      const lag = 0.16 * sin(4.74 * now - 0.81 * k) * (wind + p.danger) + 0.48 * swing
      const fore = atIn(body, [0.23, 0.853, 0.42 * k]), hip = atIn(body, [-0.41, 0.564, 0.547 * k])
      const elbow: V3 = walks ? [0.585, 0.884 - kick * 0.051, 0.429 * k] : mix3(
        [0.759, 0.432 + 0.046 * kick, 0.547 * k],
        [0.373 - wind * 0.107, 0.078 + 0.166 * air, k * 0.711 + lag * 0.37], flat)
      const paw: V3 = walks ? [0.953, 0.969 - kick * 0.096, 0.354 * k] : mix3(
        [1.251 - 0.062 * stride, 0.482 + 0.056 * kick + 0.019 * k, 0.387 * k + 0.066],
        [0.56 - 0.151 * wind - 0.076 * stride, -0.41 + 0.53 * air + kick * 0.078,
          k * (0.764 + air * 0.273) + lag], flat)
      const knee: V3 = walks ? [-0.042 + stride * 0.204, 0.479, 0.367 * k] : mix3(
        [0.008, 0.362, 0.762 * k], [-0.786, 0.084, 0.685 * k + 0.284 * lag], flat)
      const heel: V3 = walks ? [0.327 * stride, 0.125 + Math.max(0, kick) * 0.297 - 0.078 * step, 0.345 * k] : mix3(
        [0.338 + 0.136 * stride, 0.167 + 0.121 * abs(kick), 0.883 * k],
        [-0.996 - 0.182 * wind + 0.127 * stride, -0.306 + 0.509 * air, k * (0.74 + 0.292 * air) + lag * 0.89], flat)
      // His paws lie on the helmet, each as thick as it is.
      const lies = (v: V3, off: number): V3 => (along && p.dome ? against(p.dome, put(v), off, 0.9 * (1 - air)).at : put(v))
      sweep(bones, limbs(`fore${side}`), [along ? put([0.23, 0.853 * broad[1], 0.42 * broad[2] * k]) : fore, lies(elbow, 0.2), lies(paw, 0.1)], base.z)
      sweep(bones, limbs(`hind${side}`), [along ? put([-0.41, 0.564 * broad[1], 0.547 * broad[2] * k]) : hip, lies(knee, 0.22), lies(heel, 0.1)], base.z)
      const ankle = bones[`hind${side}3`]!
      if (!flat) {
        bones[`hind${side}3`] = at({ ...base, o: ankle.o }, O, -k * 0.18, 0, walks ? kick * 0.25 : -kick * 0.44)
      }
    }
    show(sink, HAZEL, bones)
  },
}

// The dances, as poses on the beats and the way from one to the next. A pose is held a breath, pulled back a little,
// and thrown at the next so that it lands on the beat, goes past it and settles. Hips lead, ribs answer, the head comes
// last; on top of it all she bounces, down on every beat. Two dances of Dot's own, both out of her work: the ticket
// punch and the bell cord. The dead do the first of them later in the evening.
import { LOSS, WIN } from './ending'
import { KEYS, REST, mirrored } from './body'
import type { Pose } from './body'
import { clamp, dice, lerp, smooth } from './mesh'

type Key = Partial<Pose> & { b: number; quick?: number }
interface Track {
  keys: { b: number; p: Pose; quick: number }[]
}

/** Each key says only what differs from `base`. */
function track(base: Partial<Pose>, keys: readonly Key[]): Track {
  return {
    keys: keys.map(({ b, quick = 0.46, ...p }) => ({ b, quick, p: { ...REST, ...base, ...p } })),
  }
}
const flip = ({ b, quick, ...p }: Key, at: number): Key => ({ ...mirrored(p), b: at,
  ...(quick !== undefined && { quick }) })

const FEET: readonly (keyof Pose)[] = ['lx', 'ly', 'lz', 'lo', 'rx', 'ry', 'rz', 'ro']
const footKey = new Set<keyof Pose>(FEET)

/** How far along from one key to the next: still, back a little, and then all at once onto the beat. */
function throwTo(u: number, d: number, quick: number): number {
  const go = Math.min(quick, d * 0.92)
  const left = (1 - u) * d
  if (left >= go) {
    const back = clamp((d - left) / Math.max(1e-6, d - go))
    return 0.05 * back - 0.13 * Math.sin(Math.PI * clamp((back - 0.45) / 0.55)) * (d > 0.6 ? 1 : 0.35)
  }
  const x = 1 - left / go
  const s = x * x * (3 - 2 * x)
  return lerp(0.05, 1, lerp(s, x * x, 0.35))
}

/** The pose at a beat, each part of the body read at its own moment. */
function at(t: Track, b: number): Pose {
  const { keys } = t
  let i = 0
  while (i < keys.length - 1 && keys[i + 1]!.b <= b) i++
  const k0 = keys[i]!
  const k1 = keys[i + 1]
  const was = keys[i - 1]
  const since = b - k0.b
  // Past the pose and back to it.
  const over = was && since >= 0 ? 0.17 * Math.exp(-4.6 * since) * Math.sin(9.5 * since) : 0
  const out = {} as Pose
  const d = k1 ? k1.b - k0.b : 1
  const u = k1 ? clamp((b - k0.b) / d) : 0
  const e = k1 ? throwTo(u, d, k1.quick) : 0
  // A foot is down until it is time to step, then it is quick about it.
  const step = k1 ? smooth((u - Math.max(0, 1 - 0.42 / d)) / Math.min(1, 0.36 / d)) : 0
  for (const k of KEYS) {
    const a = k0.p[k]
    const c = k1 ? k1.p[k] : a
    if (footKey.has(k)) out[k] = lerp(a, c, step)
    else out[k] = lerp(a, c, e) + (was ? (a - was.p[k]) * over : 0)
  }
  if (k1) {
    const hop = Math.sin(Math.PI * step) * 0.07
    if (Math.hypot(k1.p.lx - k0.p.lx, k1.p.lz - k0.p.lz) > 0.03) out.ly += hop
    if (Math.hypot(k1.p.rx - k0.p.rx, k1.p.rz - k0.p.rz) > 0.03) out.ry += hop
  }
  return out
}

const HIPS: readonly (keyof Pose)[] = ['hx', 'hy', 'hz', 'hyaw', 'hpitch', 'hroll']
const RIBS: readonly (keyof Pose)[] = ['cyaw', 'cpitch', 'croll', 'cx', 'as', 'bs']
const HEAD: readonly (keyof Pose)[] = ['nyaw', 'npitch', 'nroll', 'nx', 'nz', 'ba', 'bb', 'look', 'lid']

/** Hips a little early, ribs a little late, the head after them. */
function loose(t: Track, b: number, k = 1): Pose {
  const out = at(t, b)
  for (const [part, late] of [[HIPS, -0.05], [RIBS, 0.07], [HEAD, 0.13]] as const) {
    const p = at(t, b - late * k)
    for (const key of part) out[key] = p[key]
  }
  return out
}

// ---- The ticket punch ----

/** Where the two hands meet to punch a ticket, the punch hand on the picture's left. */
const meet = (x: number, y: number, z: number, gap = 0.045): Partial<Pose> => ({ ax: x - gap, ay: y, az: z,
  bx: x + gap + 0.03, by: y - 0.05, bz: z + 0.015, af: 0.85, bf: 0.62 })
/** The same, just open: between the two clicks of a pair. */
const chk = (b: number, k: Key, more: Partial<Pose> = {}): Key[] => {
  const p = k as Required<Key>
  return [
    { ...k, b },
    { ...k, b: b + 0.25, ax: p.ax - 0.13, ay: p.ay + 0.07, bx: p.bx + 0.12, by: p.by + 0.03,
      hy: (k.hy ?? REST.hy) + 0.06, hx: (k.hx ?? 0) * 0.55, quick: 0.2, ...more },
    { ...k, b: b + 0.5, hy: (k.hy ?? REST.hy) - 0.03, hx: (k.hx ?? 0) * 1.25, hroll: (k.hroll ?? 0) * 1.2, quick: 0.2 },
  ]
}
const WIDE = { lx: -0.2, rx: 0.2, lo: 0.5, ro: 0.5, lk: 0.55, rk: 0.55 }

/** By her ear, listening to it, the hips gone the other way. */
const EAR: Key = { b: 0, ...WIDE, x: 0.12, hx: 0.16, hy: 0.53, hroll: 0.34, hyaw: -0.2, croll: -0.26, cyaw: 0.24,
  cx: -0.02, ...meet(-0.27, 1.2, 0.2), ae: 0.9, be: 0.25, as: 0.6, nroll: 0.26, nyaw: -0.34, look: -0.7, ba: 0.5,
  rh: 0, lh: 0.55 }
/** Over her head, all the way up on her toes. */
const HIGH: Key = { b: 0, lx: -0.1, rx: 0.1, lo: 0.25, ro: 0.25, hx: -0.07, hy: 0.675, hroll: -0.2, croll: 0.16,
  cpitch: -0.12, ...meet(0.02, 1.58, 0.12), ae: 0.75, be: 0.75, as: 1, bs: 1, npitch: -0.12, nroll: 0.12, lh: 0.75,
  rh: 0.75, ba: 1, bb: 1, lid: 0.25 }
/** Behind her back, looking straight at you while she does it. */
const BACK: Key = { b: 0, ...WIDE, x: 0.06, hx: 0.14, hy: 0.47, hz: 0.08, hroll: 0.26, hyaw: 0.3, hpitch: -0.28,
  croll: -0.16, cyaw: 0.24, cpitch: 0.2, ...meet(-0.06, 0.74, -0.27), ae: 1, be: 1, as: 0.35, bs: 0.35, nroll: -0.2,
  nyaw: 0.06, npitch: 0.06, lid: 0.55, ba: 1.1, bb: -0.4, look: 0, lh: 0.4 }
/** Under a lifted knee. */
const KNEE: Key = { b: 0, lx: -0.07, rx: 0.17, ry: 0.36, rz: 0.2, ro: 0.2, rh: 0.35, rk: 0.35, lk: 0.35, lo: 0.5,
  hx: -0.1, hy: 0.55, hroll: 0.26, hpitch: -0.18, croll: -0.12, cpitch: 0.42, ...meet(0.1, 0.52, 0.32, 0.04), ae: 0.2,
  be: 0.5, nroll: -0.14, npitch: 0.12, ba: 0.2, bb: 0.9 }
/** All the way down, knees out, between her shoes. */
const LOW: Key = { b: 0, lx: -0.31, rx: 0.31, lo: 0.85, ro: 0.85, lk: 1.1, rk: 1.1, hx: 0, hy: 0.35, hz: -0.05,
  hpitch: 0.12, cpitch: 0.36, ...meet(0, 0.42, 0.4), ae: 0.35, be: 0.35, npitch: -0.2, lid: 0.3, ba: 0.9, bb: 0.9,
  lh: 0.2, rh: 0.2 }

/** Between punches: arms swung low and wide on the off beat, the weight thrown over. */
const SWING: Key = { b: 0, ...WIDE, x: -0.14, hx: -0.18, hy: 0.5, hroll: -0.34, hyaw: 0.24, croll: 0.26, cyaw: -0.34,
  ax: -0.52, ay: 0.78, az: -0.06, bx: 0.1, by: 0.84, bz: 0.32, ae: 0.7, be: 0.5, af: 0.6, bf: 0.6, nyaw: 0.2,
  nroll: -0.12, look: 0.5, rh: 0.5 }
const SWING_BACK = flip(SWING, 0)

const START: Key = { b: 4, hx: -0.12, hy: 0.55, hroll: -0.3, hyaw: 0.25, croll: 0.24, cyaw: -0.2, ax: -0.27, ay: 0.68,
  az: 0.12, ae: 1, af: 0.9, bx: 0.42, by: 1.3, bz: 0.16, be: 0.7, bf: 0.75, nyaw: 0.05, nroll: 0.1, rh: 0.5,
  ...{ lx: -0.16, rx: 0.2, lo: 0.4, ro: 0.55, rk: 0.7 }, bb: 0.6 }

const PUNCH = track({}, [
  { ...START, b: 3 },
  START,
  ...chk(5, EAR),
  { ...SWING, b: 6 },
  ...chk(7, flip({ ...EAR, ...meet(-0.31, 0.72, 0.24), ae: 0.6, be: -0.2, hy: 0.49, nyaw: 0.3, nroll: 0.1,
    cpitch: 0.16, look: 0.5 }, 0)),
  { ...SWING_BACK, b: 8 },
  ...chk(9, HIGH, { hy: 0.62 }),
  { ...SWING, b: 10, hy: 0.46 },
  ...chk(11, BACK),
  { ...SWING_BACK, b: 12, hy: 0.5 },
  ...chk(13, KNEE),
  { ...SWING, b: 14 },
  ...chk(15, LOW, { hy: 0.4 }),
])

// ---- The bell cord ----

/** Where the cords' ends hang, to either side of her, and how far a pull brings one down. */
export const CORD = { x: 0.43, y: 1.5, z: 0.14, pull: 0.44 }
const HOLD_A = { ax: -CORD.x, ay: CORD.y, az: CORD.z, af: 1 }
const HOLD_B = { bx: CORD.x, by: CORD.y, bz: CORD.z, bf: 1 }
const PULL_A = { ...HOLD_A, ay: CORD.y - CORD.pull }
const PULL_B = { ...HOLD_B, by: CORD.y - CORD.pull }
const ON_HIP_B = { bx: 0.29, by: 0.71, bz: 0.1, be: 1, bf: 0.9 }

/** One arm hauls, the hips pop up the other side. */
const YANK: Key = { b: 0, ...WIDE, x: 0.03, ...PULL_A, ...ON_HIP_B, ae: 0.75, as: -0.4, hx: 0.17, hy: 0.5, hroll: 0.4,
  hyaw: -0.28, croll: -0.3, cx: -0.05, cyaw: 0.1, nroll: 0.16, nyaw: 0.06, lh: 0.5, bb: 0.4 }
const LET: Key = { b: 0, ...WIDE, ...HOLD_A, ...ON_HIP_B, ae: 0.75, as: 0.9, hx: -0.08, hy: 0.6, hroll: -0.2,
  hyaw: 0.1, croll: 0.14, nroll: -0.06 }
/** Both at once, and the pelvis comes through like a tram. */
const BOTH: Key = { b: 0, ...WIDE, lx: -0.25, rx: 0.25, ...PULL_A, ...PULL_B, ae: 0.9, be: 0.9, hy: 0.46, hz: 0.17,
  hpitch: -0.42, cpitch: 0.2, npitch: 0.12, lid: 0.55, ba: 0.8, bb: 0.8, lk: 0.95, rk: 0.95 }
const UP_BOTH: Key = { b: 0, ...WIDE, lx: -0.25, rx: 0.25, ...HOLD_A, ...HOLD_B, ae: 0.9, be: 0.9, as: 1, bs: 1,
  hy: 0.6, hz: -0.1, hpitch: 0.3, cpitch: -0.06, npitch: -0.05 }
/** Ding, ding; and while the bell is still ringing the hips have an answer, twice. */
const ding = (b: number, down: Key, up: Key, pop: Partial<Pose>): Key[] => [
  { ...down, b },
  { ...up, b: b + 0.25, quick: 0.22 },
  { ...down, b: b + 0.5, hy: (down.hy ?? 0.6) - 0.03, quick: 0.22 },
  { ...up, ...pop, b: b + 1, quick: 0.3 },
  { ...up, b: b + 1.25, hy: 0.6, quick: 0.2 },
  { ...up, ...pop, b: b + 1.5, hy: (pop.hy ?? 0.5) - 0.04, hx: (pop.hx ?? 0) * 1.2, quick: 0.2 },
]
/** Out the other way, the free hand flung after it. */
const POP: Partial<Pose> = { hx: -0.17, hy: 0.5, hroll: -0.4, hyaw: 0.24, croll: 0.24, cyaw: -0.2, x: -0.05, as: 0.5,
  bx: 0.56, by: 0.98, bz: 0.16, bf: 0.05, be: 0.8, rh: 0.55, nroll: -0.12, nyaw: 0.2, look: 0.5, bb: 0.9 }
/** Both hands full: a swing of the whole behind. */
const SWISH: Partial<Pose> = { hx: 0.18, hy: 0.5, hz: -0.04, hroll: 0.42, hyaw: 0.3, hpitch: 0, croll: -0.2, lh: 0.4,
  nroll: 0.14, ba: 0.9 }

const BELL = track({}, [
  { ...LOW, b: 15.5 },
  ...ding(16, YANK, LET, POP),
  ...ding(18, flip(YANK, 0), flip(LET, 0), mirrored(POP)),
  ...ding(20, BOTH, UP_BOTH, SWISH),
  ...ding(22, { ...BOTH, hy: 0.38, hz: 0.2, lx: -0.31, rx: 0.31, ba: 1.1, bb: -0.3 }, UP_BOTH, mirrored(SWISH)),
  { ...YANK, b: 24 },
  { ...LET, b: 24.25, quick: 0.22 },
  { ...YANK, b: 24.5, quick: 0.22, hy: 0.45 },
  // Round she goes, once, arms out, on one toe.
  { b: 25.1, turn: 2.4, hy: 0.62, hx: 0, lx: -0.05, rx: 0.05, lh: 0.8, rh: 0.5, ax: -0.56, ay: 1.12, az: 0.05,
    bx: 0.56, by: 1.12, bz: 0.05, ae: 0.9, be: 0.9, af: 0, bf: 0, quick: 0.55 },
  { b: 25.65, turn: 2 * Math.PI, hy: 0.62, lx: -0.12, rx: 0.12, ...HOLD_A, ...HOLD_B, as: 1, bs: 1, ae: 0.9, be: 0.9,
    quick: 0.55 },
  { ...BOTH, b: 26, turn: 2 * Math.PI, quick: 0.3 },
  { ...UP_BOTH, b: 26.25, turn: 2 * Math.PI, quick: 0.22 },
  { ...BOTH, b: 26.5, turn: 2 * Math.PI, quick: 0.22, hy: 0.4 },
  { ...UP_BOTH, b: 27.3, turn: 2 * Math.PI, hy: 0.62, ax: -0.4, bx: 0.4, ay: 1.3, by: 1.3, af: 0.3, bf: 0.3 },
])

// ---- The finish ----

const T = 2 * Math.PI
const STOMP: Key = { b: 0, turn: T, lx: -0.33, lo: 0.7, rx: 0.13, ro: 0.4, lk: 0.9, hx: -0.14, hy: 0.45, hroll: -0.24,
  croll: 0.2, ax: -0.46, ay: 0.62, az: 0.16, bx: 0.42, by: 0.98, bz: 0.2, ae: 1, be: 0.9, af: 1, bf: 1, nroll: 0.1,
  ba: -0.4, bb: -0.4, lid: 0.35 }
/** One knee deep, the other leg out straight, one arm at the sky and the other on her hip, chin up. */
const TADA: Key = {
  b: 0, turn: T, x: 0.02, lx: -0.42, lo: 0.95, lk: 1.15, rx: 0.52, ro: 0.55, rh: -0.35, rk: 0.3, hx: -0.2, hy: 0.4,
    hroll: 0.3, hyaw: 0.12, croll: -0.44, cyaw: -0.12, cx: -0.02,
  ax: -0.52, ay: 1.56, az: 0.16, ae: 0.6, as: 1, af: 1, ap: 1, bx: 0.07, by: 0.5, bz: 0.13, be: 1, bf: 0.9,
    nroll: 0.22, npitch: -0.14, nyaw: -0.12, ba: 0.7, bb: 0.7, lid: 0.35,
}
const FINISH = track({}, [
  { ...UP_BOTH, b: 27.3, turn: T, hy: 0.62, ax: -0.4, bx: 0.4, ay: 1.3, by: 1.3, af: 0.3, bf: 0.3 },
  { ...STOMP, b: 28 },
  { ...flip({ ...STOMP, turn: 0 }, 29), turn: T, lx: -0.33, lo: 0.7 },
  // Down, and up.
  { b: 29.42, turn: T, lx: -0.24, rx: 0.24, lo: 0.6, ro: 0.6, lk: 1, rk: 1, hy: 0.36, hpitch: 0.3, cpitch: 0.3,
    ax: -0.4, ay: 0.6, az: -0.22, bx: 0.4, by: 0.6, bz: -0.22, af: 1, bf: 1, quick: 0.4, lid: 0.2 },
  { b: 29.7, turn: T, up: 0.42, lx: -0.44, ly: 0.18, rx: 0.44, ry: 0.18, lo: 0.9, ro: 0.9, lh: 0.7, rh: 0.7, lk: 1.1,
    rk: 1.1, hy: 0.55, cpitch: -0.1, ax: -0.5, ay: 1.42, bx: 0.5, by: 1.42, af: 0, bf: 0, ae: 0.7, be: 0.7,
    npitch: -0.1, ba: 1.2, bb: 1.2, lid: 0.05, quick: 0.26 },
  { ...TADA, b: WIN.land, quick: 0.28 },
  { ...TADA, b: WIN.cap - 0.04 },
  // The cap comes down, and with it her head; then the only smile of the evening.
  { ...TADA, b: WIN.cap + 0.08, npitch: 0.2, hy: 0.375, lid: 0.9, quick: 0.12 },
  { ...TADA, b: WIN.cap + 0.42, npitch: -0.1, nroll: 0.3, smile: 1, wink: 1, lid: 0.12, ba: 1.1, bb: -0.2, quick: 0.3 },
])

/** Down on every beat and up between them; a straight face takes it all in its stride. */
function bounce(p: Pose, b: number, k = 1): void {
  const down = 0.5 + 0.5 * Math.cos(2 * Math.PI * b)
  p.hy -= 0.045 * k * (down - 0.4)
  p.npitch += 0.05 * k * (0.5 + 0.5 * Math.cos(2 * Math.PI * (b - 0.16)))
  p.as += 0.14 * k * down
  p.bs += 0.14 * k * down
}

/** Dot at a beat of the win, from the reveal on. */
export function dotAt(b: number): Pose {
  const t = b < 15.55 ? PUNCH : b < 27.3 ? BELL : FINISH
  const p = loose(t, b, b > 29.3 ? 0.35 : 1)
  if (b < 29.2) bounce(p, b)
  return p
}

/** How far each cord is pulled, 0 to 1, at a beat. */
export function pulled(b: number, side: -1 | 1): number {
  let most = 0
  WIN.bells.forEach((at, i) => {
    const pair = Math.floor(i / 2)
    const mine = pair === 0 || pair === 4 ? side < 0 : pair === 1 ? side > 0 : true
    if (mine) most = Math.max(most, 1 - smooth(Math.abs(b - at) / 0.24))
  })
  return most
}

/** How shut the punch is. */
export const clicked = (b: number): number => WIN.punches.reduce((m, at) => Math.max(m,
  1 - smooth(Math.abs(b - at - 0.03) / 0.13)), 0)

// ---- The dead ----

/** Her ticket punch as the dead have it: late, slack, too big. `who` is how wrong each has it. */
export function deadAt(b: number, who: number): Pose {
  const late = [0, 0.16, 0.24, 0.1, 0.3][who % 5]!
  // They start with her second bar: the big ones are in it.
  const from = b - LOSS.danceFrom + 4
  const p = loose(PUNCH, clamp(from - late, 4, 15.6), 1.9)
  const wild = [1.05, 1.25, 1.1, 1.35, 1.2][who % 5]!
  for (const k of ['hx', 'hroll', 'croll', 'cyaw', 'nroll', 'hyaw'] as const) p[k] *= wild
  const w = (n: number, sp: number): number => Math.sin(b * sp + dice(who * 9 + n) * 6.28)
  p.nroll += 0.3 * w(1, 3.1)
  p.npitch += 0.14 * w(2, 6.28)
  p.nx += 0.03 * w(3, 3.14)
  p.croll += 0.08 * w(4, 2.2)
  p.aw = 0.7 * w(5, 6.3)
  p.bw = 0.7 * w(6, 5.1)
  p.af = 0.25
  p.bf = 0.25
  p.ay += 0.06 * w(7, 6.3)
  p.by += 0.06 * w(8, 6.3)
  p.lk += 0.35
  p.rk += 0.35
  bounce(p, b - late, 2.1)
  return p
}

/** He laughs at whoever is on the floor: hands on his knees and back again, and then one long finger. */
const LAUGH = track({}, [
  { b: 4, up: -1.7, hy: 0.6, cpitch: 0.3, npitch: 0.3, ax: -0.3, ay: 0.7, bx: 0.3, by: 0.7, lx: -0.2, rx: 0.2,
    lk: 0.8, rk: 0.8 },
  { b: 5, up: -0.95, hy: 0.6, cpitch: 0.2, npitch: 0.25, ax: -0.34, ay: 0.9, az: 0.3, bx: 0.34, by: 0.9, bz: 0.3,
    lx: -0.2, rx: 0.2 },
  { b: 6, up: -0.42, hy: 0.6, cpitch: 0.2, npitch: 0.2, nroll: 0.2, ax: -0.34, ay: 0.9, az: 0.3, bx: 0.34, by: 0.9,
    bz: 0.3, lx: -0.2, rx: 0.2 },
  { b: 7, up: 0, hy: 0.6, cpitch: 0.24, npitch: 0.36, nroll: -0.3, ax: -0.3, ay: 0.72, az: 0.2, bx: 0.3, by: 0.72,
    bz: 0.2, lx: -0.2, rx: 0.2, lk: 0.6, rk: 0.6 },
  { b: 8, hy: 0.52, hz: -0.06, cpitch: 0.1, npitch: -0.1, ax: -0.34, ay: 0.62, az: 0.16, ae: 1, bx: 0.46, by: 0.8,
    bz: 0.56, bp: 1, bf: 1, be: 1, bs: 0.6, lx: -0.24, rx: 0.24, lk: 0.9, rk: 0.7 },
  { b: 10, hy: 0.5, hz: -0.1, cpitch: 0.5, npitch: 0.3, nroll: 0.2, ax: -0.1, ay: 0.74, az: 0.2, ae: 1, bx: 0.5,
    by: 0.74, bz: 0.56, bp: 1, bf: 1, be: 1, lx: -0.24, rx: 0.24, lk: 0.9, rk: 0.9 },
  { b: 11.5, hy: 0.56, cpitch: -0.12, npitch: -0.3, nroll: -0.12, ax: -0.12, ay: 0.78, az: 0.2, ae: 1, bx: 0.44,
    by: 0.9, bz: 0.5, bp: 1, bf: 1, be: 0.9, lx: -0.2, rx: 0.2 },
  // Look at that number.
  { b: 12.4, hy: 0.54, hroll: 0.2, croll: 0.16, cyaw: -0.3, nyaw: -0.5, nroll: 0.16, ax: -0.66, ay: 1.06, az: 0.2,
    ap: 1, af: 1, ae: 0.7, bx: 0.1, by: 0.74, bz: 0.22, be: 1, lx: -0.24, rx: 0.2, lk: 0.8, rk: 0.6 },
  { b: 13.4, hy: 0.5, hroll: -0.1, croll: 0.1, cyaw: -0.3, cpitch: 0.3, nyaw: -0.5, npitch: 0.1, ax: -0.68, ay: 0.96,
    az: 0.2, ap: 1, af: 1, ae: 0.7, bx: 0.08, by: 0.7, bz: 0.22, be: 1, lx: -0.24, rx: 0.2, lk: 0.8, rk: 0.6 },
  // One knee up over the number, and down on it.
  { b: 14.2, hy: 0.6, hx: -0.06, croll: 0.1, ax: -0.5, ay: 1.1, bx: 0.5, by: 1.2, lx: -0.06, rx: 0.14, ry: 0.5,
    rz: 0.26, rk: 0.5, npitch: 0.3, quick: 0.9 },
  { b: LOSS.gone, hy: 0.46, hx: 0.06, cpitch: 0.3, ax: -0.46, ay: 0.7, bx: 0.46, by: 0.7, lx: -0.14, rx: 0.16,
    rz: 0.3, lk: 0.8, rk: 0.8, npitch: 0.4, quick: 0.2 },
  { ...START, b: LOSS.danceFrom },
])

/** The laugh itself, 0 to 1, in time with its beats. */
export function laughAt(b: number, beats: readonly number[]): number {
  let m = 0
  for (const at of beats) {
    const s = b - at
    if (s > -0.12 && s < 0.5) m = Math.max(m, s < 0 ? 1 + s / 0.12 : Math.exp(-4.2 * s))
  }
  return m
}

export function leaderAt(b: number): Pose {
  if (b >= LOSS.danceFrom) return deadAt(b, 0)
  const p = loose(LAUGH, b, 1.4)
  const ha = laughAt(b, LOSS.laughs)
  p.as += 1.2 * ha
  p.bs += 1.2 * ha
  p.hy += 0.03 * ha
  p.npitch -= 0.22 * ha
  p.cpitch -= 0.1 * ha
  return p
}

/** The pose `lag` beats ago, for what comes after a body. */
export const ago = (pose: (b: number) => Pose, b: number, lag: number): Pose => pose(b - lag)

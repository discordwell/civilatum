// The avatar's run, solved instead of keyed by hand. The planted foot stays put on the ground while the body
// covers RUN.stride avatar units per cycle, and the hip and knee angles come out of two-bone IK on that foot's
// path, so the walk does not slide when the scene moves the avatar at the speed `avatarCycleSec` was given.
// Avatar units: origin on the floor between the feet, x forward (the way the avatar faces), y down.

/** The leg, standing: hip joint height, bone lengths, and the ankle's height over the sole. */
export const LEG = { hipY: -62, thigh: 30, shin: 27, ankle: 5 } as const

/** Feet to the top of the hair, in avatar units: what `size` measures. */
export const FIG_H = 228

/**
 * The run: a crouched, leaning scurry with a short flight between steps. `stride` is the ground covered per cycle
 * (two steps), `stance` the share of a cycle each foot is down, `hipY` the hip's mean height while running.
 */
export const RUN = { stride: 176, stance: 0.3, hipY: -56, bob: 2.5, lift: 20, lean: 13 } as const

const deg = (r: number) => (r * 180) / Math.PI
const smooth = (x: number) => Math.round(x * 100) / 100

export interface LegPose {
  /** The thigh, from hanging straight down; positive swings the knee back. */
  thigh: number
  /** The shin against the thigh; positive bends the knee. */
  knee: number
  /** The slipper against the shin. */
  foot: number
  /** Hip height (y) at this moment. */
  hipY: number
  /** Where the ankle should be, relative to the origin. */
  ankle: { x: number; y: number }
}

/**
 * Hip height through the cycle: the body vaults over each planted foot (highest at mid-stance, so the stance
 * knee stays fairly straight) and dips between steps.
 */
export function hipAt(t: number): number {
  return RUN.hipY - RUN.bob * Math.cos(4 * Math.PI * (t - RUN.stance / 2))
}

/** The ankle's path for the near leg; the far leg is the same half a cycle later. t in [0, 1). */
export function ankleAt(t: number): { x: number; y: number; planted: boolean } {
  const { stride: D, stance: s, lift } = RUN
  const xc = (D * s) / 2 // where the foot lands, ahead of the hip
  const xo = -xc // where it leaves, behind
  const y0 = -LEG.ankle
  const u0 = ((t % 1) + 1) % 1
  if (u0 < s) return { x: xc - D * u0, y: y0, planted: true }
  // Swing: a cubic Hermite from toe-off to contact whose end speeds lean toward the ground's, so the foot leaves
  // and lands without a jerk (at the full ground speed it overshoots past the leg's reach); the lift peaks early,
  // as the heel kicks up behind.
  const u = (u0 - s) / (1 - s)
  const v = -D * (1 - s) * 0.6
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1
  const h10 = u ** 3 - 2 * u ** 2 + u
  const h01 = -2 * u ** 3 + 3 * u ** 2
  const h11 = u ** 3 - u ** 2
  const x = h00 * xo + h10 * v + h01 * xc + h11 * v
  const y = y0 - lift * Math.sin(Math.PI * u) * (1 + 0.45 * Math.cos(Math.PI * u)) * 0.92
  return { x, y, planted: false }
}

/** Two-bone IK: the thigh and knee angles that put the ankle at `a` from a hip at (0, hipY), knee forward. */
export function solveLeg(a: { x: number; y: number }, hipY: number): { thigh: number; knee: number } {
  const T = LEG.thigh
  const S = LEG.shin
  const dx = a.x
  const dy = a.y - hipY
  const dist = Math.min(T + S - 0.01, Math.max(Math.abs(T - S) + 0.01, Math.hypot(dx, dy)))
  const dir = Math.atan2(-dx, dy) // rotation from straight down to the hip-ankle line (positive = backward)
  const atHip = Math.acos((T * T + dist * dist - S * S) / (2 * T * dist))
  const atAnkle = Math.acos((S * S + dist * dist - T * T) / (2 * S * dist))
  return { thigh: deg(dir - atHip), knee: deg(atHip + atAnkle) }
}

/** The arm: shoulder to elbow, elbow to the middle of the hand. */
export const ARM = { upper: 34, fore: 32 } as const

/**
 * The arm angles that put the hand at (dx, dy) from the shoulder, elbow back, in the torso's frame. `upper` is
 * from hanging straight down (positive swings the hand back); `fore` is against the upper arm (negative bends it).
 */
export function solveArm(dx: number, dy: number): { upper: number; fore: number } {
  const A = ARM.upper
  const B = ARM.fore
  const dist = Math.min(A + B - 0.01, Math.max(Math.abs(A - B) + 0.01, Math.hypot(dx, dy)))
  const dir = Math.atan2(-dx, dy)
  const atShoulder = Math.acos((A * A + dist * dist - B * B) / (2 * A * dist))
  const atHand = Math.acos((B * B + dist * dist - A * A) / (2 * B * dist))
  return { upper: deg(dir + atShoulder), fore: -deg(atShoulder + atHand) }
}

/** Where a leg posed at (thigh, knee) puts the ankle: forward kinematics, the check on solveLeg. */
export function ankleOf(thigh: number, knee: number, hipY: number): { x: number; y: number } {
  const a = (thigh * Math.PI) / 180
  const b = ((thigh + knee) * Math.PI) / 180
  return { x: -LEG.thigh * Math.sin(a) - LEG.shin * Math.sin(b), y: hipY + LEG.thigh * Math.cos(a) + LEG.shin * Math.cos(b) }
}

/** The slipper's angle to the ground: flat while planted, toe down after it leaves, toe up just before it lands. */
function footAbs(t: number): number {
  const s = RUN.stance
  const u0 = ((t % 1) + 1) % 1
  if (u0 < s) return 0
  const u = (u0 - s) / (1 - s)
  return 62 * Math.sin(Math.PI * Math.min(1, u * 1.25)) * (1 - u) ** 0.5 - 14 * Math.sin(Math.PI * u) ** 2 * u ** 3
}

export function legAt(t: number): LegPose {
  const hipY = hipAt(t)
  const ankle = ankleAt(t)
  const { thigh, knee } = solveLeg(ankle, hipY)
  return { thigh, knee, foot: footAbs(t) - (thigh + knee), hipY, ankle }
}

/** The arms pump against the legs: the near arm is back while the near foot lands. Angles against the torso. */
export function armAt(t: number): { arm: number; fore: number } {
  const c = Math.cos(2 * Math.PI * t)
  return { arm: -6 + 46 * c, fore: -82 - 26 * (1 - c) / 2 }
}

/** The things that hang and flap, against the leaned torso: twice a cycle, a little behind the bob. */
export function flapAt(t: number): { lean: number; head: number; hem: number; hemSkew: number; badge: number; tie: number; belt: number; hair: number; shadow: number } {
  const w = (lag: number) => Math.cos(4 * Math.PI * (t - RUN.stance / 2 - lag))
  return {
    lean: RUN.lean + 1.6 * w(0.05),
    head: -6 - 2 * w(0.1),
    hem: 9 + 5 * w(0.12),
    hemSkew: 7 * w(0.18),
    badge: -11 - 9 * w(0.16),
    tie: -9 - 7 * w(0.2),
    belt: 14 + 10 * w(0.22),
    hair: -5 * w(0.15),
    shadow: 0.88 + 0.12 * w(0),
  }
}

/** Seconds per run cycle for an avatar `sizePx` tall moving at `pxPerSec`, so the planted foot keeps still. */
export function avatarCycleSec(sizePx: number, pxPerSec: number): number {
  return (RUN.stride * (sizePx / FIG_H)) / Math.max(1, pxPerSec)
}

// ---------- the stairs ----------

/**
 * A flight of stairs in avatar units: each step's tread (`run`) and riser (`rise`), and the hand rail's height over
 * the nosings. The stairwell is drawn to these, so the avatar's feet land on its treads.
 */
export const STAIR = { run: 30, rise: 20, rail: 70 } as const

/**
 * The climb: a walk, not a run (both feet down at once twice a cycle), two steps a cycle. Its anchor, the point the
 * scene moves along the flight, is on the line through the middles of the treads; `hipY` is the hip over it.
 */
export const CLIMB = { stance: 0.62, hipY: -45, bob: 1.4, lean: 7 } as const

/** Seconds per climb cycle when nobody says how fast: 2.5 steps a second, so a flight of three takes 1.2 s. */
export const CLIMB_DEFAULT_CYCLE = 0.8

export type StairWay = 1 | -1

const clamp01 = (x: number) => (x > 1 ? 1 : x > 0 ? x : 0)
const ease = (x: number) => x * x * (3 - 2 * x)

export function climbHipAt(t: number): number {
  return CLIMB.hipY - CLIMB.bob * Math.cos(4 * Math.PI * (t - CLIMB.stance / 2))
}

/**
 * The near ankle on the stairs, against the anchor; the far one is half a cycle later. While planted the foot moves
 * back and down (up the stairs) or back and up (down them) exactly as fast as the anchor moves, so it stays on its
 * tread. Between, going up it rises first and then reaches over the nosing; going down it reaches out, then drops.
 */
export function climbAnkleAt(t: number, way: StairWay): { x: number; y: number; planted: boolean } {
  const D = 2 * STAIR.run
  const U = 2 * STAIR.rise * way
  const s = CLIMB.stance
  const a = LEG.ankle
  const u0 = ((t % 1) + 1) % 1
  const land = { x: (D * s) / 2, y: (-U * s) / 2 - a }
  const off = { x: (-D * s) / 2, y: (U * s) / 2 - a }
  if (u0 < s) return { x: land.x - D * u0, y: land.y + U * u0, planted: true }
  const u = (u0 - s) / (1 - s)
  const ux = way > 0 ? ease(clamp01((u - 0.2) / 0.8)) : ease(clamp01(u / 0.75))
  const uy = way > 0 ? ease(clamp01(u / 0.7)) : ease(clamp01((u - 0.3) / 0.7))
  const lift = way > 0 ? 15 : 8
  return { x: off.x + (land.x - off.x) * ux, y: off.y + (land.y - off.y) * uy - lift * Math.sin(Math.PI * u), planted: false }
}

/** The slipper on the stairs: flat on a tread; toe down as it leaves going up, toe first as it lands going down. */
function climbFootAbs(t: number, way: StairWay): number {
  const s = CLIMB.stance
  const u0 = ((t % 1) + 1) % 1
  if (u0 < s) return 0
  const u = (u0 - s) / (1 - s)
  return way > 0 ? 24 * Math.sin(Math.PI * Math.min(1, u * 1.6)) * (1 - u) ** 0.5 : 20 * Math.sin(Math.PI * u) * u
}

export function climbLegAt(t: number, way: StairWay): LegPose {
  const hipY = climbHipAt(t)
  const ankle = climbAnkleAt(t, way)
  const { thigh, knee } = solveLeg(ankle, hipY)
  return { thigh, knee, foot: climbFootAbs(t, way) - (thigh + knee), hipY, ankle }
}

/** The free (far) arm on the stairs swings a little; the near hand is on the rail. */
export function climbArmAt(t: number): { arm: number; fore: number } {
  const c = Math.cos(2 * Math.PI * t)
  return { arm: 4 - 16 * c, fore: -40 - 12 * (1 + c) / 2 }
}

/** The skirt swings forward as the near knee comes up. */
export function climbHemAt(t: number): number {
  return 2 - 6 * Math.cos(2 * Math.PI * (t - 0.81))
}

/** Seconds per climb cycle for an avatar `sizePx` tall moved along a flight at `pxPerSec` across (not along it). */
export function climbCycleSec(sizePx: number, pxPerSec: number): number {
  return (2 * STAIR.run * (sizePx / FIG_H)) / Math.max(1, pxPerSec)
}

const STEPS = 24

function frames(name: string, value: (t: number) => string): string {
  const rows: string[] = []
  for (let i = 0; i <= STEPS; i++) {
    const t = i / STEPS
    rows.push(`${smooth((i / STEPS) * 100)}%{transform:${value(t % 1)}}`)
  }
  return `@keyframes ${name}{${rows.join('')}}`
}

const rot = (a: number) => `rotate(${smooth(a)}deg)`

/** The run's @keyframes, sampled from the model. Avatar.css says which group runs which. */
export function gaitCss(): string {
  return [
    frames('av-run-hip', (t) => `translateY(${smooth(hipAt(t) - LEG.hipY)}px)`),
    frames('av-run-thigh', (t) => rot(legAt(t).thigh)),
    frames('av-run-knee', (t) => rot(legAt(t).knee)),
    frames('av-run-foot', (t) => rot(legAt(t).foot)),
    frames('av-run-arm', (t) => rot(armAt(t).arm)),
    frames('av-run-fore', (t) => rot(armAt(t).fore)),
    frames('av-run-lean', (t) => rot(flapAt(t).lean)),
    frames('av-run-head', (t) => rot(flapAt(t).head)),
    frames('av-run-hem', (t) => `rotate(${smooth(flapAt(t).hem)}deg) skewX(${smooth(flapAt(t).hemSkew)}deg)`),
    frames('av-run-badge', (t) => rot(flapAt(t).badge)),
    frames('av-run-tie', (t) => rot(flapAt(t).tie)),
    frames('av-run-belt', (t) => rot(flapAt(t).belt)),
    frames('av-run-hair', (t) => rot(flapAt(t).hair)),
    frames('av-run-shadow', (t) => `scale(${smooth(flapAt(t).shadow)}, 1)`),
    frames('av-climb-hip', (t) => `translateY(${smooth(climbHipAt(t) - LEG.hipY)}px)`),
    frames('av-climb-thigh', (t) => rot(climbLegAt(t, 1).thigh)),
    frames('av-climb-knee', (t) => rot(climbLegAt(t, 1).knee)),
    frames('av-climb-foot', (t) => rot(climbLegAt(t, 1).foot)),
    frames('av-descend-thigh', (t) => rot(climbLegAt(t, -1).thigh)),
    frames('av-descend-knee', (t) => rot(climbLegAt(t, -1).knee)),
    frames('av-descend-foot', (t) => rot(climbLegAt(t, -1).foot)),
    frames('av-climb-arm', (t) => rot(climbArmAt(t).arm)),
    frames('av-climb-fore', (t) => rot(climbArmAt(t).fore)),
    frames('av-climb-hem', (t) => rot(climbHemAt(t))),
  ].join('\n')
}

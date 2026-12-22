// The dead: what kinds there are, and where a ghoul's head, body and legs are at a moment. The shot test, the scripted
// hands' eyes and every look read the same pose, so what is drawn is what a shot meets. Pure.
import { SILL } from './map'
import type { Point3 } from './map'

export type GhoulKind = 'walker' | 'runner' | 'brute'

export interface GhoulDef {
  /** Metres from the soles to the top of the head, standing straight. */
  tall: number
  /** Metres a second: each ghoul has its own pace between the two. */
  pace: [number, number]
  hp: number
  /** A blow to the body; one to the head is HEAD_BLOW times it. */
  damage: number
  /** Seconds from the arm going back to the blow, and from the blow to walking on. */
  windup: number
  recover: number
  /** Metres from middle to middle at which it swings. */
  reach: number
  score: number
}

export const GHOULS: Record<GhoulKind, GhoulDef> = {
  walker: { tall: 1.78, pace: [1.25, 1.9], hp: 100, damage: 15, windup: 0.55, recover: 0.9, reach: 1.25, score: 60 },
  runner: { tall: 1.7, pace: [3.3, 4], hp: 70, damage: 9, windup: 0.4, recover: 0.8, reach: 1.2, score: 80 },
  brute: { tall: 2.25, pace: [1.5, 1.7], hp: 480, damage: 30, windup: 0.85, recover: 1, reach: 1.7, score: 300 },
}

/**
 * climb: in over the sill. walk: after the player. swing: the arm back, then the blow at the windup's end. recover:
 * after a blow. reel: knocked back by a hit or by the player getting up.
 */
export type GhoulAct = 'climb' | 'walk' | 'swing' | 'recover' | 'reel'

export interface Ghoul {
  id: number
  kind: GhoulKind
  hp: number
  x: number
  z: number
  /** Where it was a step ago, for a picture between two steps. */
  px: number
  pz: number
  /** The way it faces: yaw as the player's (0 north, growing to the right). */
  yaw: number
  pace: number
  act: GhoulAct
  /** Engine seconds the act began, and when it ends (Infinity for walk). */
  actAt: number
  actEnd: number
  /** Metres walked: the stride its legs and its sway follow. */
  gait: number
  /** Metres a second it is being thrown back. */
  kx: number
  kz: number
  /** The opening it came in by. */
  opening: number
  /** The next point on its way, and when to look for another. */
  toX: number
  toZ: number
  lookAt: number
  /** Nothing of the place stands between it and the player's eyes. */
  clear: boolean
  hitAt: number
  /** 0 to 1, its own: which clothes, which limp. */
  look: number
  diedAt: number | null
  headshot: boolean
}

/**
 * Where a ghoul's parts are. The head is a ball, the body a rod from hips to neck with a radius, the legs one below it.
 */
export interface Pose {
  feet: Point3
  hips: Point3
  neck: Point3
  head: Point3
  headR: number
  bodyR: number
  legR: number
  yaw: number
  /** 0 to 1 through the act; for a dead one, through its fall. */
  u: number
}

/** Seconds a killed one takes to fall, and seconds its body stays. */
export const FALL_SEC = 0.7
export const CORPSE_SEC = 9

const lerp = (a: number, b: number, u: number): number => a + (b - a) * u
const clamp01 = (x: number): number => (x < 0 ? 0 : x > 1 ? 1 : x)

/** The pose `alpha` of the way from its last step to this one, at engine seconds `t`. */
export function poseOf(g: Ghoul, t: number, alpha = 1): Pose {
  const k = GHOULS[g.kind]
  const size = k.tall / 1.78
  const x = lerp(g.px, g.x, alpha)
  const z = lerp(g.pz, g.z, alpha)
  const fx = Math.sin(g.yaw)
  const fz = -Math.cos(g.yaw)
  const u = g.diedAt !== null ? clamp01((t - g.diedAt) / FALL_SEC) : g.actEnd === Infinity ? 0 : clamp01((t - g.actAt) / (g.actEnd - g.actAt))
  // A limp: the body rocks from leg to leg and the head hangs after it, by less than half a head, or no head could be
  // hit.
  const stride = g.gait * (g.kind === 'runner' ? 3.4 : 4.4) + g.look * 6
  const rock = Math.sin(stride) * 0.035 * size
  let lean = g.kind === 'runner' ? 0.34 : g.kind === 'brute' ? 0.16 : 0.12 + 0.12 * g.look
  let y = 0
  let drop = Math.abs(Math.cos(stride)) * 0.03
  if (g.diedAt !== null) {
    // Falls away from the shot, flat on its back.
    const fall = u * u * (3 - 2 * u)
    lean = lerp(lean, -1.5, fall)
    drop = 0.62 * fall
  } else if (g.act === 'climb') {
    y = SILL * Math.sin(Math.PI * u) ** 0.6
    lean = 0.9 * Math.sin(Math.PI * u) + lean
  } else if (g.act === 'swing') {
    lean += u < 0.6 ? -0.2 * (u / 0.6) : lerp(-0.2, 0.35, (u - 0.6) / 0.4)
  } else if (g.act === 'recover') {
    lean += 0.35 * (1 - u)
  } else if (g.act === 'reel') {
    lean -= 0.5 * Math.sin(Math.PI * Math.min(1, u * 1.4))
  }
  const sin = Math.sin(lean)
  const cos = Math.cos(lean)
  const hipY = y + (0.92 - drop) * size
  const hips = { x, y: hipY, z }
  // Up the body from the hips: forward by the lean, sideways by the limp.
  const up = (h: number, side: number): Point3 => ({
    x: x + fx * sin * h * size - fz * side,
    y: Math.max(0.12, hipY + cos * h * size),
    z: z + fz * sin * h * size + fx * side,
  })
  return {
    feet: { x, y, z },
    hips,
    neck: up(0.54, rock),
    head: up(0.72, rock * 1.4),
    headR: 0.135 * size,
    bodyR: 0.2 * size,
    legR: 0.17 * size,
    yaw: g.yaw,
    u,
  }
}

/** Metres along the unit ray `d` from `o` to a ball, or null. */
function toBall(o: Point3, d: Point3, c: Point3, r: number): number | null {
  const x = c.x - o.x
  const y = c.y - o.y
  const z = c.z - o.z
  const along = x * d.x + y * d.y + z * d.z
  if (along < 0) return null
  const off2 = x * x + y * y + z * z - along * along
  return off2 > r * r ? null : along - Math.sqrt(r * r - off2)
}

/** The least distance between the ray and the rod from a to b, and how far along the ray that is. */
export function rayToRod(o: Point3, d: Point3, a: Point3, b: Point3): { off: number; t: number } {
  const ux = b.x - a.x
  const uy = b.y - a.y
  const uz = b.z - a.z
  const wx = o.x - a.x
  const wy = o.y - a.y
  const wz = o.z - a.z
  const bb = ux * ux + uy * uy + uz * uz
  const du = d.x * ux + d.y * uy + d.z * uz
  const dw = d.x * wx + d.y * wy + d.z * wz
  const uw = ux * wx + uy * wy + uz * wz
  const den = bb - du * du
  let s = den < 1e-9 ? 0 : (uw - du * dw) / den
  s = clamp01(s)
  const t = Math.max(0, s * du - dw)
  const x = o.x + d.x * t - (a.x + ux * s)
  const y = o.y + d.y * t - (a.y + uy * s)
  const z = o.z + d.z * t - (a.z + uz * s)
  return { off: Math.sqrt(x * x + y * y + z * z), t }
}

export type Part = 'head' | 'body'

/** What of a posed ghoul a shot from `o` along the unit vector `d` meets first, and how far away. */
export function hitGhoul(p: Pose, o: Point3, d: Point3): { part: Part; t: number } | null {
  const head = toBall(o, d, p.head, p.headR)
  let body: number | null = null
  for (const [a, b, r] of [[p.hips, p.neck, p.bodyR], [p.feet, p.hips, p.legR]] as const) {
    const near = rayToRod(o, d, a, b)
    if (near.off <= r && near.t > 0) body = Math.min(body ?? Infinity, near.t - Math.sqrt(r * r - near.off * near.off))
  }
  if (head !== null && (body === null || head <= body)) return { part: 'head', t: head }
  return body === null ? null : { part: 'body', t: body }
}

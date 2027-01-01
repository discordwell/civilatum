import { add, mul, turned, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { COCK as HIM, drawHen, HEAD_AT, HIGH, type Dress } from '../../folk/shapes/hen'

// What the flock (flock.ts) and the cock on the ridge (cock.ts) look like: the hens of alp/folk, every feather one of its own. Here is only what one of this place's poses is to them. They face +x; the ground is y = 0.

/** Who it is: three hens, each in her own dress, or the cock. */
export interface Bird { dress?: Dress; cock?: boolean }
export const HENS: readonly Bird[] = [{ dress: 'white' }, { dress: 'brown' }, { dress: 'speckled' }]
export const COCK: Bird = { cock: true }
/** So much larger than a hen he is. */
export const COCK_SIZE = 1.16

/** All one has to know to draw one: plain numbers. Lengths in her own metres, angles in radians. */
export interface HenPose {
  at: V3
  yaw: number
  /** Which way she leans as she stands on something steep: nose up. */
  pitch?: number
  /** Where she is in her step, 0 to 1 for both feet; how long that is, in metres; and how high she lifts them. */
  step: number
  stride: number
  lift?: number
  /** Her head beside where it is at rest: ahead and up; turned to her left, nodding down, laid on one side. */
  head: readonly [ahead: number, up: number]
  turn?: number
  nod?: number
  cock?: number
  /** Beak open, eyes shut, wings out: 0 to 1. */
  open?: number
  shut?: number
  wings?: number
  /** Flapping, in radians up and down. */
  flap?: number
  /** Her body lower or higher; nose up (as the cock when he crows) or down (as she runs). */
  low?: number
  rear?: number
  /** From side to side as she runs. */
  sway?: number
  tail?: number
  size?: number
}
/** The poses were made for a hen who carried her head so high; ours has to get to the ground with the same number. */
const REACH = HEAD_AT[1] / 6.1

/** Returns her head as it is drawn. */
export function hen(sink: Sink, it: Bird, p: HenPose, seed: number, now: number): Frame {
  const size = p.size ?? 1, { o, x, y, z } = turned(p.at, p.yaw), c = Math.cos(p.pitch ?? 0), n = Math.sin(p.pitch ?? 0)
  const sway = p.sway ?? 0, low = p.low ?? 0, rear = p.rear ?? 0, [cr, sr] = [Math.cos(rear), Math.sin(rear)], ahead = HEAD_AT[0], up = HEAD_AT[1] - HIGH
  // Where her head would be if it only went along with her body, and from there to where it wants to be.
  const head: V3 = [cr * ahead - sr * up + p.head[0] * REACH, Math.max(0.35, HIGH - low + sr * ahead + cr * up + p.head[1] * REACH), sway * 0.25]
  return drawHen(sink, { o, x: mul(add(mul(x, c), y, n), size), y: mul(add(mul(y, c), x, -n), size), z: mul(z, size) }, {
    dress: it.dress, now, seed: seed * 7 + 3, step: p.step, stride: p.stride / STANDS, crouch: low / SINKS, pitch: rear, head, turn: p.turn, nod: -(p.nod ?? 0), tilt: p.cock,
    gape: p.open, shut: p.shut, wings: Math.max(0, (p.wings ?? 0) + 0.7 * (p.flap ?? 0)), tail: -2 * (p.tail ?? 0),
  }, it.cock ? HIM : undefined)
}
/** So much of a step a foot stands (drawHen), and so many metres she sinks when she sits. */
const STANDS = 0.6, SINKS = 1.75

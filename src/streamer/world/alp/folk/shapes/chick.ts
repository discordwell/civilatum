import { add, atIn, mul, type Frame, type Sink, type V3 } from '../../../../deadwatch/ending/mesh'
import { blink } from '../../../cast/craft/alive'
import { figure, show, type Skin } from '../../../cast/craft/figure'
import { at, sized } from '../../../cast/paint'

// A chick, two metres high: a ball of yellow down with another one on it, and the light goes through both. It looks along +x and stands on the origin.

type Bone = 'body' | 'head' | 'jaw' | 'wingR' | 'wingL' | 'legR' | 'legL'
type Paint = 'down' | 'back' | 'beak' | 'leg' | 'eye' | 'white'
type S = Skin<Bone, Paint>
const none: V3 = [0, 0, 0]
const REST: Record<Bone, V3> = { body: [0, 0.9, 0], head: [0.36, 1.3, 0], jaw: [0.78, 1.42, 0], wingR: [0.1, 1.05, 0.5], wingL: [0.1, 1.05, -0.5], legR: none, legL: none }
const lies = (p: V3): V3 => [-1 + 0.6 * Math.max(0, p[1] - 1.2), -0.45, 0.25 * Math.sign(p[2])]
/** Down that stands off: a short thick layer, and over it single threads. */
const fluff = (long: number, every: number): NonNullable<S['grows']> => [
  { every, way: lies, long: long * 1.15, wide: 0.075, lift: 0.7, curl: 0.55, wild: 0.8, wave: 0.2, round: 0.7, root: 0.86, leaf: [0.8, 1, 0] },
  { every: every * 1.9, way: lies, long: long * 1.45, wide: 0.013, lift: 0.95, curl: 0.7, wild: 1, wave: 0.35, round: 0.8, root: 0.95, leaf: [1, 0.8, 0], near: 2 },
]
export const CHICK = figure({
  id: 'chick', cell: 0.1, reach: 1.5, alp: true, deep: 0.7, bones: REST,
  paints: { down: 0xf6d25c, back: 0xd2a040, beak: 0xd98a4a, leg: 0xd98c3c, eye: 0x120c08, white: 0x2a1c12 },
  skins: [
    {
      stuff: 'down', paint: 'down', bone: 'body', soft: 0.2, cell: 1.1,
      lumps: [
        { at: [-0.05, 0.86, 0], r: [0.66, 0.54, 0.52] }, { at: [0.22, 0.84, 0], r: [0.46, 0.48, 0.45] }, { at: [-0.55, 1, 0], r: [0.28, 0.2, 0.24], turn: [0, 0, -0.5] },
        { at: [0.42, 1.55, 0], r: [0.43, 0.41, 0.4], bone: 'head', soft: 0.16 }, { at: [0.55, 1.45, 0], r: [0.3, 0.27, 0.36], bone: 'head' },
      ],
      grows: fluff(0.15, 0.072).map((g) => ({ ...g, where: (p: V3) => (Math.hypot(p[0] - 0.68, p[1] - 1.6, Math.abs(p[2]) - 0.3) < 0.13 || (p[0] > 0.78 && p[1] > 1.3) ? 0 : 1) })),
    },
    { stuff: 'down', paint: ['down', 'back'], bone: 'wingR', pair: true, soft: 0.1, cell: 0.8, patch: (p) => p[0] + 0.32, lumps: [{ at: [0.02, 0.98, 0.5], r: [0.3, 0.2, 0.1], turn: [0.1, 0.2, 0.25] }, { at: [-0.24, 0.9, 0.5], r: [0.2, 0.1, 0.07], turn: [0.1, 0.2, 0.3] }], grows: [{ every: 0.085, way: () => [-1, -0.3, 0], long: 0.2, wide: 0.05, lift: 0.4, curl: 0.3, wild: 0.7, root: 0.75 }] },
    { stuff: 'eyeball', paint: ['eye', 'white'], bone: 'head', pair: true, bead: { at: [0.68, 1.6, 0.29], r: 0.098, out: [0.55, 0.05, 0.9] } },
    { stuff: 'hoof', paint: ['beak', 'leg'], bone: 'head', cell: 0.42, soft: 0.05, worn: 0.2, up: [1, 0, 0], lumps: [{ at: [0.76, 1.5, 0], to: [0.98, 1.45, 0], r: 0.105, thin: 0.05 }, { at: [0.98, 1.45, 0], to: [1.05, 1.42, 0], r: 0.045, thin: 0.02 }, { at: [0.9, 1.36, 0], r: [0.3, 0.04, 0.2], cut: true, soft: 0.02 }] },
    { stuff: 'hoof', paint: ['beak', 'leg'], bone: 'jaw', cell: 0.42, soft: 0.03, worn: 0.4, up: [1, 0, 0], lumps: [{ at: [0.76, 1.39, 0], to: [0.96, 1.385, 0], r: 0.06, thin: 0.03 }] },
    // Made at the foot: up to where the down begins.
    ...([1] as const).map((): S => ({
      stuff: 'hoof', paint: ['leg', 'beak'], bone: 'legR', pair: true, table: 'leg', cell: 0.6, soft: 0.04, seam: () => 0.05, round: none,
      lumps: [{ at: [0, 0.06, 0], to: [-0.03, 0.5, 0], r: 0.055, thin: 0.075 }, ...[-0.45, 0, 0.45, Math.PI].map((a) => ({ at: [0, 0.06, 0] as V3, to: [Math.cos(a) * (Math.abs(a) > 3 ? 0.17 : 0.33), 0.035, Math.sin(a) * 0.33] as V3, r: 0.05, thin: 0.028 }))],
    })),
  ],
})
export interface ChickPose {
  now?: number; seed?: number
  /** How far its step has gone, 0 to 1 for both feet, and how fast it runs, 0 to 1. */
  step?: number; run?: number
  turn?: number; nod?: number; tilt?: number
  gape?: number
  /** Its little wings, 0 to 1, going up and down. */
  flaps?: number
  /** How deep it sits; how it has fallen: ahead, and to its side, in radians. */
  sits?: number; fell?: number; side?: number
  /** Squashed by so much. */
  squash?: number
  shut?: number
}
export function drawChick(s: Sink, f: Frame, p: ChickPose): Frame {
  const { now = 0, seed = 0, step = 0, run = 0, sits = 0, fell = 0, side = 0, squash = 0 } = p, beat = step * Math.PI * 4
  const y = 1 - squash + 0.025 * Math.sin(now * 5 + seed), w = 1 / Math.sqrt(y)
  const stands = at(f, [0, 0.9 - sits * 0.36 + 0.07 * run * Math.abs(Math.sin(beat / 2)) + 0.12 * Math.abs(Math.sin(fell)), 0], 0, side + 0.12 * run * Math.sin(beat / 2), fell - 0.1 * run), body = sized(stands, [w, y, w])
  const b: Partial<Record<Bone, Frame>> = { body }
  const head = (b.head = sized(at(stands, add(REST.head, REST.body, -1), p.turn ?? 0, p.tilt ?? 0, (p.nod ?? 0) - 0.05 * run * Math.sin(beat)), [w, y, w]))
  b.jaw = at(head, add(REST.jaw, REST.head, -1), 0, 0, -0.6 * (p.gape ?? 0))
  const flap = (p.flaps ?? 0) * (0.8 + 0.7 * Math.sin(now * 26 + seed))
  for (const [n, k] of [['wingR', 1], ['wingL', -1]] as const) b[n] = at(stands, add(REST[n], REST.body, -1), k * 0.2 * flap, -k * flap, 0)
  for (const [n, k] of [['legR', 1], ['legL', -1]] as const) {
    const u = (((step + (k > 0 ? 0 : 0.5)) % 1) + 1) % 1, lifts = u > 0.55 ? (u - 0.55) / 0.45 : 0, x = run * (lifts ? -0.24 + 0.48 * lifts : 0.24 - 0.48 * (u / 0.55))
    // Fallen over, its feet go on running in the air.
    b[n] = Math.abs(fell) + Math.abs(side) > 0.8 ? at(stands, [0.05 + 0.2 * Math.sin(now * 14 + k), -0.72, 0.2 * k], 0, 0, 0.5 * Math.sin(now * 14 + k)) : at(f, [0.02 + x, run * 0.2 * Math.sin(lifts * Math.PI) - sits * 0.25, 0.2 * k], 0, 0, -0.7 * run * Math.sin(lifts * Math.PI))
  }
  show(s, CHICK, b, { shut: Math.max(p.shut ?? 0, blink(now, seed)), seed })
  return { ...head, o: atIn(head, mul([0.06, 0.3, 0], 1)) }
}

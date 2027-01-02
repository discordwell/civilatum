import { add, clamp, dot, len, mix3, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { regard } from '../../cast/craft/alive'
import type { Lump } from '../../cast/craft/clay'
import { figure, show, type Skin } from '../../cast/craft/figure'
import { at, atIn, sized, smooth } from '../../cast/paint'
import { standsOn } from '../../hero/dome'
import type { Lift } from '../../isle/lift'
import type { LiftPose } from '../../isle/pose'
import { framed, legged, skinOf, Soft } from './kit'

// The frog. He sits there as if he were not there, and only his throat beats. And every now and then, for no reason anybody knows, he jumps. He was made sitting, his nose along +x and his feet on y 0; his
// legs were made along +x of their own bones: thigh, shin and foot, and an arm of two.

const HEAD: V3 = [0.34, 0.98, 0], EYE: V3 = [0.37, 1.255, 0.315], HIP: V3 = [-0.42, 0.42, 0.3], SHOULDER: V3 = [0.2, 0.62, 0.36]
const THIGH = 0.66, SHIN = 0.66, UPPER = 0.36, FORE = 0.36
type Bone = 'body' | 'head' | 'throat' | 'eyeR' | 'eyeL' | `${'thigh' | 'shin' | 'foot' | 'arm' | 'fore' | 'hand'}${'R' | 'L'}`
type Paint = 'green' | 'belly' | 'dark' | 'gold' | 'black' | 'lid' | 'pad'
const FACE: readonly Lump<Bone>[] = [
  { at: HEAD, r: [0.46, 0.28, 0.47], bone: 'head', turn: [0, 0, -0.08] },
  { at: [0.6, 0.93, 0], r: [0.27, 0.19, 0.36], bone: 'head', soft: 0.16 },
  { at: [0.29, 1.17, 0.28], r: [0.21, 0.17, 0.17], bone: 'head', soft: 0.08 },
  { at: [0.29, 1.17, -0.28], r: [0.21, 0.17, 0.17], bone: 'head', soft: 0.08 },
]
const BODY: readonly Lump<Bone>[] = [
  { at: [-0.12, 0.62, 0], r: [0.68, 0.42, 0.5], turn: [0, 0, 0.62] },
  { at: [-0.4, 0.36, 0], r: [0.38, 0.34, 0.46] },
  { at: [0.16, 0.62, 0], r: [0.36, 0.42, 0.42] },
  { at: [0.42, 0.72, 0], r: [0.28, 0.24, 0.36], bone: 'throat', soft: 0.2 },
  ...FACE,
]
const face = skinOf([...BODY], 0.18)
/** Round his head at a height: `a` radians to his right of his nose. */
const roundHead = (a: number, y: number, off = 0): V3 => face([0.34 + Math.cos(a) * 1.4, y, Math.sin(a) * 1.4], [-Math.cos(a), 0, -Math.sin(a)], off)
const lip = (a: number): number => 0.865 + 0.03 * a * a - 0.012 * Math.cos(a * 5)
const toes = (n: number, long: number, spread: number, pad: number): Lump<Bone>[] => Array.from({ length: n }, (_, i) => {
  const a = (i / (n - 1) - 0.5) * spread, l = long * (1 - 0.2 * Math.abs(i / (n - 1) - 0.5)), end: V3 = [0.05 + Math.cos(a) * l, 0.028, Math.sin(a) * l]
  return [{ at: [0.03, 0.045, 0] as V3, to: end, r: 0.048, thin: 0.03 }, { at: end, r: [pad, pad * 0.66, pad] as V3, soft: 0.03 }]
}).flat()
const limb = (bone: Bone, long: number, r: number, thin: number, more: readonly Lump<Bone>[] = []): Skin<Bone, Paint> => ({
  stuff: 'wetskin', paint: ['green', 'belly', 'dark'], bone, pair: true, table: bone, soft: 0.1, cell: 0.8, patch: (p) => p[1] + 0.055 + 0.03 * Math.sin(p[0] * 9), band: (p) => Math.hypot((p[0] - long * 0.52) * 1.6, p[2] * 0.8) - 0.045 - (p[1] < 0.02 ? -0.3 : 0),
  lumps: [{ at: [0, 0, 0], to: [long, 0, 0], r, thin }, ...more],
})
const FROG_FIGURE = figure({
  id: 'alp.frog', cell: 0.064, reach: 1.7,
  bones: { body: [0, 0, 0], head: HEAD, throat: [0.42, 0.72, 0], eyeR: EYE, eyeL: [EYE[0], EYE[1], -EYE[2]], thighR: [0, 0, 0], thighL: [0, 0, 0], shinR: [0, 0, 0], shinL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0],
    armR: [0, 0, 0], armL: [0, 0, 0], foreR: [0, 0, 0], foreL: [0, 0, 0], handR: [0, 0, 0], handL: [0, 0, 0] },
  paints: { green: 0x5f6d33, belly: 0xc9c2a0, dark: 0x36401f, gold: 0xc4933a, black: 0x120e0a, lid: 0x6f7c42, pad: 0x96975c },
  skins: [
    {
      stuff: 'wetskin', paint: ['green', 'belly', 'dark'], soft: 0.18, lumps: BODY,
      // His pale side goes up to his lip.
      patch: (p) => (p[0] > 0.1 ? p[1] - 0.8 - 0.1 * clamp((p[0] - 0.2) * 2) + 0.1 * clamp((Math.abs(p[2]) - 0.3) * 5) : p[1] - 0.3 - (p[0] + 0.5) * 0.7),
      // Blots on his back, each somewhere else, and a mask behind his eye.
      band: (p) => {
        const blots = Math.min(...([[-0.35, 0.86, 0.2, 0.09], [-0.58, 0.62, -0.18, 0.11], [-0.12, 1.02, -0.22, 0.075], [-0.7, 0.4, 0.2, 0.08], [-0.5, 0.74, 0.02, 0.05]] as const).map(([x, y, z, r]) => Math.hypot(p[0] - x, p[1] - y, p[2] - z) - r))
        return Math.min(blots, Math.hypot((p[0] - 0.12) * 0.55, (p[1] - 1.0 + (0.3 - p[0]) * 0.3) * 1.5, (Math.abs(p[2]) - 0.44) * 0.7) - 0.09)
      },
    },
    { stuff: 'dark', paint: 'black', bone: 'head', near: 1, line: { path: (t) => { const a = (t * 2 - 1) * 1.42; return roundHead(a, lip(a), -0.003) }, r: (t) => 0.0095 * Math.sqrt(Math.max(0.06, 1 - (t * 2 - 1) ** 6)), steps: 34, sides: 6 } },
    { stuff: 'dark', paint: 'black', bone: 'head', pair: true, near: 1, bead: { at: roundHead(0.24, 0.99, -0.004), r: [0.018, 0.013, 0.01], out: [0.8, 0.5, 0.35] } },
    { stuff: 'pearl', paint: ['lid', 'gold'], bone: 'eyeR', pair: true, table: 'eye', worn: 1, bead: { at: EYE, r: [0.19, 0.185, 0.15], out: [0.7, 0.1, 0.7] } },
    limb('thighR', THIGH, 0.175, 0.1), limb('shinR', SHIN, 0.105, 0.062),
    limb('armR', UPPER, 0.105, 0.08), limb('foreR', FORE, 0.085, 0.058),
    { stuff: 'wetskin', paint: ['green', 'pad'], bone: 'footR', pair: true, table: 'foot', soft: 0.045, cell: 0.55, patch: (p) => 0.38 - p[0] - (p[1] < 0.03 ? 0.4 : 0), lumps: [{ at: [0.05, 0.05, 0], to: [0.3, 0.04, 0], r: 0.062, thin: 0.06 }, ...toes(5, 0.62, 1.15, 0.05), { at: [0.3, 0.022, 0], r: [0.24, 0.018, 0.2], soft: 0.03 }] },
    { stuff: 'wetskin', paint: ['green', 'pad'], bone: 'handR', pair: true, table: 'hand', soft: 0.04, cell: 0.5, patch: (p) => 0.17 - p[0], lumps: [{ at: [0.03, 0.05, 0], r: [0.08, 0.045, 0.075] }, ...toes(4, 0.24, 1.9, 0.055)] },
  ],
})

const ME = {}
/** As round as that on top, and half as wide as that, in his own measure, and no more. */
const SLIM = { round: 0.85, wide: 0.82 } as const
/** How long a jump up there takes, in ticks: he goes up as whoever is thrown up does (isle/pile.ts), and that is what carries him (settle.ts). */
export const JUMP = 36
export interface Jumps { /** The tick at which he jumped last, and the one at which he will. */ at: number; next: number }

export function frog(s: Sink, p: LiftPose): void {
  const { now } = p, own = Soft.of(p.me ?? ME, now), jumps = p.own as Jumps | undefined, rides = p.does === 'rides'
  // How far into a jump he is, 0 to 1; on his feet by himself he goes in jumps too.
  const goes = p.does === 'runs' || p.does === 'walks', beat = goes ? (now * (p.does === 'runs' ? 2.3 : 1.2)) % 1 : 0
  const u = goes ? clamp((beat - 0.3) / 0.7) : jumps && rides ? clamp((now * 60 - jumps.at) / JUMP) : p.does === 'hops' || p.does === 'leaves' ? 0.4 : 1, up = u > 0 && u < 1 ? 4 * u * (1 - u) : 0
  const before = jumps && rides ? smooth(1 - clamp((jumps.next - now * 60) / 14)) * +(jumps.next > now * 60) : goes ? smooth(beat / 0.28) * +(beat < 0.3) : 0, after = jumps && rides && u >= 1 ? 1 - smooth((now * 60 - jumps.at - JUMP) / 16) : 0
  const flat = p.does === 'flies' ? 1 : 0, crouch = Math.max(before * 0.2, after * 0.26, 0.24 * p.squash, 0.12 * p.danger) + 0.01 * Math.sin(now * 1.7)
  const long = u > 0 && u < 1 ? smooth(u / 0.12) * smooth((1 - u) / 0.3) : flat
  // His nose goes up as he jumps and down as he lands.
  const pitch = (u > 0 && u < 1 ? 0.55 * (0.5 - u) * 1.6 - 0.5 * long : 0) - 0.62 * flat, high = goes ? up * 0.8 : 0
  const body = at(WORLD, [0, high - crouch + 0.1 * long + 0.05 * flat, 0], 0, 0, pitch)
  const still = at(body, HEAD), sees = regard({ now, seed: 7, him: p.him ?? null, me: p.me ?? ME }, still, 0.12)
  const head = at(still, [0, 0, 0], sees.turn, 0, 0.05 * Math.sin(now * 0.9) + 0.2 * long + 0.45 * flat)
  // His throat never stops. It holds its breath before he jumps, and one could know.
  const throat = 1 + (0.1 * Math.sin(now * 15) + 0.06 * Math.sin(now * 2.2)) * (1 - before) + 0.24 * before + 0.1 * p.danger
  // A frog shuts his eyes by pulling them in.
  const t = now * 0.23 + 0.4, lids = Math.max(p.asleep ?? 0, clamp(1.3 - Math.abs((t % 1) - 0.5) * 26), after > 0.6 ? 1 : 0, flat * 0.0), sunk = 0.05 * lids
  const eye = (k: number): Frame => sized(at(head, [EYE[0] - HEAD[0] - sunk * 0.3, EYE[1] - HEAD[1] - sunk, (EYE[2] - sunk * 0.4) * k]), 1 + 0.1 * long + 0.08 * p.danger)
  // What he sits on is slim: he holds it as he would a stalk, and his toes go down along it; and where it is broad on top and ends under his feet, they bend over its edge, half as far.
  const slim = rides && p.dome ? Math.max(clamp((SLIM.round - dot(p.dome.x, p.dome.x) / len(p.dome.y)) * 2.5), 0.5 * clamp((SLIM.wide - len(p.dome.x)) * 7)) * (1 - long) : 0
  const legs = Object.fromEntries(([['R', 1], ['L', -1]] as const).flatMap(([n, k]) => {
    const hip = atIn(body, [HIP[0], HIP[1], HIP[2] * k]), shoulder = atIn(body, [SHOULDER[0], SHOULDER[1], SHOULDER[2] * k]), w = Math.sin(now * 13 + k) * 0.05 * (flat || +(p.does === 'hops'))
    // Sitting: his knees beside his ribs, his feet under him. In the air: as long as two of him.
    const foot = mix3([-0.42, 0.05, 0.56 * k], atIn(body, [-1.35, 0.05 + 0.3 * flat + w, (0.3 + 0.35 * flat) * k]), long), hand = mix3([0.42, 0.04, 0.5 * k], atIn(body, [0.62 + 0.1 * flat, 0.5 - 0.1 * flat - w, (0.52 + 0.12 * flat) * k]), Math.min(1, long * 1.2))
    const down: V3 = [0, -1, 0], toe = mix3(mix3([0.9, 0, 0.42 * k], [-1, -0.45, 0.22 * k], long), down, slim), finger = mix3(mix3([0.85, -0.02, 0.3 * k], [0.8, -0.35, 0.5 * k], long), down, slim)
    // On a helmet each of them stands where that is round.
    const on = rides ? 1 - long : 0, sole = standsOn(p.dome, foot, toe, 0.05, on), palm = standsOn(p.dome, hand, finger, 0.05, on)
    const leg = legged(hip, sole?.o ?? foot, THIGH, SHIN, mix3([0.85, 0.75, 0.5 * k], [-0.1, 0.2, 1 * k], long)), arm = legged(shoulder, palm?.o ?? hand, UPPER, FORE, [-0.5, 0.05, 1 * k])
    return [[`thigh${n}`, leg.upper], [`shin${n}`, leg.lower], [`foot${n}`, sole ? { ...sole, o: leg.end } : framed(leg.end, toe)], [`arm${n}`, arm.upper], [`fore${n}`, arm.lower], [`hand${n}`, palm ? { ...palm, o: arm.end } : framed(arm.end, finger)]] as const
  })) as Record<`${'thigh' | 'shin' | 'foot' | 'arm' | 'fore' | 'hand'}${'R' | 'L'}`, Frame>
  show(s, FROG_FIGURE, { body, head, throat: sized(at(body, [0.42, 0.72, 0]), [throat, throat, 1 + (throat - 1) * 0.6]), eyeR: eye(1), eyeL: eye(-1), ...legs },
    { shut: lids, wide: long, gaze: [sees.gaze[0] * 0.7 + 0.2, sees.gaze[1] * 0.5] })
}

export const FROG: Lift = { id: 'frog', at: [150, 176, 0], to: [186, 0, -230], tall: 1.3, weight: 0.8, draw: frog, bubble: 2 }

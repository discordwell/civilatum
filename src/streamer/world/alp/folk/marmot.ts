import { add, clamp, mix3, Sink, stamp, unit, WORLD, type Frame, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard } from '../../cast/craft/alive'
import type { Lump } from '../../cast/craft/clay'
import { bow, elbowOf, figure, show, type Skin } from '../../cast/craft/figure'
import { at, atIn, sized, smooth } from '../../cast/paint'
import { standsOn } from '../../hero/dome'
import type { Lift } from '../../isle/lift'
import type { LiftPose } from '../../isle/pose'
import { framed, round, skinOf, Soft } from './kit'

// The young marmot. He stands up straight on whatever there is and keeps watch: over the meadow, over a bend, over the end of the world. When something comes he whistles, with all of himself. He was made
// standing, his nose along +x and his feet on y 0.

const HIPS: V3 = [-0.05, 0.62, 0], CHEST: V3 = [0.02, 1.52, 0], HEAD: V3 = [0.1, 2.32, 0], NOSE: V3 = [0.69, 2.3, 0], EYE: V3 = [0.38, 2.45, 0.29], MOUTH: V3 = [0.6, 2.1, 0]
type Bone = 'hips' | 'chest' | 'head' | 'puff' | 'jaw' | 'gape' | 'teeth' | 'earR' | 'earL' | 'eyeR' | 'eyeL' | 'tail1' | 'tail2' | `${'arm' | 'leg'}${'R' | 'L'}${'' | '2' | '3'}` | `${'hand' | 'foot'}${'R' | 'L'}`
type Paint = 'coat' | 'belly' | 'tips' | 'crown' | 'pale' | 'skin' | 'black' | 'iris' | 'tooth' | 'throat'
const FACE: readonly Lump<Bone>[] = [
  { at: HEAD, r: [0.46, 0.4, 0.46], bone: 'head' },
  { at: [0.42, 2.24, 0], r: [0.28, 0.21, 0.27], bone: 'head', soft: 0.18 },
  { at: [0.33, 2.15, 0.25], r: [0.24, 0.21, 0.2], bone: 'puff', soft: 0.14 },
  { at: [0.33, 2.15, -0.25], r: [0.24, 0.21, 0.2], bone: 'puff', soft: 0.14 },
  { at: [0.55, 2.2, 0.09], r: [0.15, 0.115, 0.115], bone: 'head', soft: 0.08 },
  { at: [0.55, 2.2, -0.09], r: [0.15, 0.115, 0.115], bone: 'head', soft: 0.08 },
  { at: [0.42, 2.03, 0], r: [0.18, 0.1, 0.17], bone: 'jaw', soft: 0.1 },
]
const BODY: readonly Lump<Bone>[] = [
  { at: HIPS, r: [0.66, 0.58, 0.68], bone: 'hips' },
  { at: [0.02, 1.0, 0], r: [0.6, 0.62, 0.62], bone: 'hips' },
  { at: CHEST, r: [0.47, 0.56, 0.52], bone: 'chest', soft: 0.26 },
  { at: [0.04, 1.95, 0], r: [0.38, 0.3, 0.4], bone: 'chest', soft: 0.2 },
  ...FACE,
]
const tail: readonly Lump<Bone>[] = [{ at: [-0.6, 0.35, 0], to: [-1.0, 0.3, 0], r: 0.12, thin: 0.1, bone: 'tail1' }, { at: [-1.0, 0.3, 0], to: [-1.35, 0.3, 0], r: 0.1, thin: 0.07, bone: 'tail2', soft: 0.1 }]
const face = skinOf(FACE, 0.2), onFace = (z: number, y: number, off = 0): V3 => face([2, y, z * 2], [-1, 0, -z * 0.8], off)
const near = (p: V3, q: V3): number => Math.hypot(p[0] - q[0], p[1] - q[1], Math.abs(p[2]) - q[2])
const long = (p: V3): number => {
  if (p[1] < 1.95) return 0.24
  const eye = near(p, EYE), nose = near(p, NOSE)
  return eye < 0.14 || nose < 0.1 ? 0 : 0.045 + 0.16 * clamp((nose - 0.32) * 1.8) * clamp((eye - 0.12) * 3.4)
}
const paw = (bone: Bone, l: number, wide: number, thick: number): Skin<Bone, Paint> => ({
  stuff: 'pelt', paint: 'skin', bone, pair: true, table: bone, soft: 0.05, cell: 0.5, near: 1,
  lumps: [{ at: [l * 0.35, 0, 0], r: [l * 0.52, thick, wide] }, ...[-1, -0.33, 0.33, 1].map((u) => ({ at: [l * 0.7, 0, u * wide * 0.7] as V3, to: [l * (1.22 - 0.12 * u * u), -thick * 0.3, u * wide * 1.1] as V3, r: thick * 0.72, thin: thick * 0.5 }))],
})
const claws = (bone: Bone, l: number, wide: number, thick: number): Skin<Bone, Paint>[] => [-1, -0.33, 0.33, 1].map((u) => ({
  stuff: 'chitin', paint: 'black', worn: 0.6, bone, pair: true, table: bone, near: 2, line: { path: (t) => [l * (1.2 - 0.12 * u * u) + 0.1 * t, -thick * 0.2 - 0.05 * t * t, u * wide * (1.1 + 0.05 * t)], r: (t) => thick * 0.34 * (1 - 0.85 * t), steps: 5, sides: 5 },
}))
const MARMOT_FIGURE = figure({
  id: 'alp.marmot', cell: 0.085, reach: 2.6, soon: 2.2,
  bones: { hips: HIPS, chest: CHEST, head: HEAD, puff: [0.33, 2.15, 0], jaw: [0.3, 2.08, 0], gape: MOUTH, teeth: [0.62, 2.12, 0], earR: [-0.02, 2.62, 0.36], earL: [-0.02, 2.62, -0.36], eyeR: EYE, eyeL: [EYE[0], EYE[1], -EYE[2]], tail1: [-0.6, 0.35, 0], tail2: [-1.0, 0.3, 0],
    armR: [0, 0, 0], armR2: [0, 0, 0], armR3: [0, 0, 0], armL: [0, 0, 0], armL2: [0, 0, 0], armL3: [0, 0, 0], legR: [0, 0, 0], legR2: [0, 0, 0], legR3: [0, 0, 0], legL: [0, 0, 0], legL2: [0, 0, 0], legL3: [0, 0, 0], handR: [0, 0, 0], handL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0] },
  paints: { coat: 0x7d654a, belly: 0xa48a66, tips: 0xc4a780, crown: 0x46382c, pale: 0xcdbfa6, skin: 0x4a3a30, black: 0x14100e, iris: 0x3a2214, tooth: 0xf0dfae, throat: 0x5a1c1e },
  skins: [
    {
      stuff: 'pelt', paint: ['coat', 'belly', 'tips'], soft: 0.22, lumps: BODY.slice(0, 4),
      patch: (p) => Math.hypot(Math.min(0, p[0] - 0.62) * 1.1, p[2] * 1.05) - 0.42 - 0.1 * clamp((1.1 - p[1]) * 2),
      hair: { many: 5400, long, wide: 0.031, stands: 0.34, wild: 0.36, way: (p) => [-0.35 - 0.2 * Math.sign(p[0]), -1, p[2] * 0.3] },
    },
    {
      stuff: 'pelt', paint: ['crown', 'pale', 'tips'], bone: 'head', soft: 0.2, lumps: FACE,
      patch: (p) => Math.max(p[1] - 2.31 - 0.12 * clamp((0.45 - p[0]) * 3), 0.24 - p[0]),
      hair: { many: 3300, long, wide: 0.023, stands: 0.3, wild: 0.36, dense: (p) => (p[0] > 0.25 ? 2.4 : 1), way: (p) => [p[0] - 0.85, (p[1] - 2.25) * 0.9 - 0.12, p[2]] },
    },
    { stuff: 'pelt', paint: ['coat', 'crown', 'tips'], bone: 'tail1', soft: 0.1, lumps: tail, patch: (p) => p[0] + 1.02, hair: { many: 1100, long: 0.27, wide: 0.034, stands: 0.55, wild: 0.4, way: () => [-1, 0, 0] } },
    { stuff: 'wetskin', paint: 'black', bone: 'head', table: 'nose', soft: 0.04, cell: 0.4, near: 1, lumps: [{ at: NOSE, r: [0.055, 0.065, 0.1] }, { at: add(NOSE, [0.0, -0.05, 0]), r: [0.04, 0.05, 0.03] }, { at: add(NOSE, [0.04, -0.012, 0.045]), r: 0.02, cut: true, soft: 0.02 }, { at: add(NOSE, [0.04, -0.012, -0.045]), r: 0.02, cut: true, soft: 0.02 }] },
    // Shut his lip is a line; open one sees right down into him.
    { stuff: 'dark', paint: 'black', bone: 'puff', near: 1, line: { path: (t) => { const u = t * 2 - 1, v = Math.abs(u); return onFace(0.2 * u, 2.115 - 0.02 * Math.sin(v * 3.1) + 0.05 * v ** 3, 0.002) }, r: 0.0095, steps: 22, sides: 5 } },
    { stuff: 'wetskin', paint: 'throat', bone: 'gape', table: 'mouth', bead: { at: add(MOUTH, [-0.03, 0, 0]), r: [0.105, 0.12, 0.05], out: [1, -0.12, 0] } },
    { stuff: 'pelt', paint: 'pale', bone: 'gape', table: 'mouth', line: { path: (t) => { const a = t * Math.PI * 2; return add(MOUTH, [0.004 - 0.02 * Math.cos(a) ** 2, 0.122 * Math.sin(a), 0.108 * Math.cos(a)]) }, r: 0.024, steps: 22, sides: 6, closed: true } },
    ...[1, -1].map((k): Skin<Bone, Paint> => ({ stuff: 'chitin', paint: 'tooth', worn: 0.4, bone: 'teeth', table: 'teeth', near: 1, sheet: { at: [0.655, 2.075, 0.034 * k], out: [1, -0.05, 0], outline: [[0.03, 0.06], [0.032, -0.05], [0.02, -0.075], [-0.02, -0.075], [-0.032, -0.05], [-0.03, 0.06]], thick: 0.026, bulge: 0.012 } })),
    { stuff: 'pelt', paint: ['crown', 'skin', 'tips'], bone: 'earR', pair: true, table: 'ear', patch: (p) => Math.hypot(p[1] - 2.68, Math.abs(p[2]) - 0.4) - 0.075, sheet: { at: [-0.02, 2.68, 0.4], out: [0.8, 0.1, 0.55], up: [-0.1, 1, 0.45], outline: round(0.115, 0.115), thick: 0.05, bulge: -0.04 }, hair: { many: 90, long: 0.07, wide: 0.024, stands: 0.5, way: (p) => [-0.5, 1, p[2] * 0.2] } },
    { stuff: 'pearl', paint: ['crown', 'iris'], bone: 'eyeR', pair: true, table: 'eye', bead: { at: EYE, r: [0.135, 0.14, 0.09], out: [0.72, 0.12, 0.68] } },
    { stuff: 'pelt', paint: ['coat', 'coat', 'tips'], pair: true, limb: { bones: ['armR', 'armR2', 'armR3'], long: 0.74, r: (t) => 0.165 - 0.075 * t }, hair: { many: 420, long: 0.15, wide: 0.032, stands: 0.35, way: () => [0, 1, 0] } },
    { stuff: 'pelt', paint: ['coat', 'coat', 'tips'], pair: true, limb: { bones: ['legR', 'legR2', 'legR3'], long: 0.6, r: (t) => 0.23 - 0.11 * t }, hair: { many: 320, long: 0.15, wide: 0.032, stands: 0.35, way: () => [0, 1, 0] } },
    paw('handR', 0.17, 0.085, 0.055), ...claws('handR', 0.17, 0.085, 0.055), paw('footR', 0.34, 0.115, 0.07), ...claws('footR', 0.34, 0.115, 0.07),
    ...[1, -1].flatMap((k) => [0, 1, 2, 3].map((i): Skin<Bone, Paint> => ({ stuff: 'wire', paint: 'black', bone: 'puff', near: 1, line: { path: (t) => add(onFace(0.13 * k, 2.24 - 0.025 * i, -0.01), [0.08 * t - 0.26 * t * t, (0.1 - 0.075 * i) * t - 0.12 * t * t, k * 0.46 * t]), r: (t) => 0.0065 * (1 - 0.8 * t), steps: 7, sides: 4 } }))),
  ],
})

const ME = {}
/** A whistle is so long, in seconds. */
const WHISTLE = 0.62
export interface Watch { /** The tick of his last whistle, and where that is which he has seen. */ at: number; sees?: V3 | null }

/** How one of the grown ones is at something, each in its own way. `up`: 1 he stands as straight as he can, 0 he sits in the grass and eats. */
interface Manner { up?: number; /** He follows him with his head, without waving. */ looks?: boolean; /** Head down, hands going, his back higher than his ears. */ digs?: boolean; /** Of his hole one sees only the rim, and at this height he holds on to it. */ holds?: number; paints?: Partial<Record<Paint, readonly [number, number, number]>> }
export function marmot(s: Sink, p: LiftPose & Manner): void {
  const { now } = p, own = Soft.of(p.me ?? ME, now), watch = p.own as Watch | undefined, rides = p.does === 'rides', walks = p.does === 'runs' || p.does === 'walks' || p.does === 'comes', air = p.does === 'flies'
  const since = watch ? now - watch.at / 60 : 9, u = since >= 0 && since < WHISTLE ? since / WHISTLE : -1, shout = u < 0 ? 0 : smooth(u / 0.12) * smooth((1 - u) / 0.22), b = breath(now, 5)
  const run = own.to('run', walks ? 1 : 0, 9), up = own.to('up', walks ? 0 : air ? 0.5 : p.up ?? (p.asleep ? 0.2 : 1), 7), c = now * (p.does === 'walks' ? 8 : 12.5)
  // Digging he lies lower in front than behind. `flat`: on all fours, for whatever reason.
  const dig = own.to('dig', p.digs ? 1 : 0, 9), flat = Math.max(run, dig), scrape = now * 21
  const bound = run * Math.sin(c), sway = own.swing('sway', rides ? p.lean : 0, 60, 7)
  // On all fours he goes in bounds, his back round and long in turn. Standing he is a post.
  const low = 1 - up, tilt = -1.12 * run - 1.62 * dig - 0.42 * low * (1 - flat)
  const hips = at(WORLD, [-0.28 * flat, HIPS[1] - 0.06 * low + run * (0.05 + 0.09 * Math.max(0, bound)) + 0.16 * dig + 0.05 * shout, 0], 0.07 * dig * Math.sin(scrape), 0.5 * sway, tilt + 0.12 * bound)
  const chest = at(hips, add([CHEST[0] - HIPS[0], CHEST[1] - HIPS[1] + 0.07 * shout - 0.1 * low, 0], [0, 0, 0]), 0, 0.35 * sway, -0.12 * low * (1 - dig) + 0.2 * run * Math.sin(c + 0.9) + 0.07 * shout)
  const neck = atIn(chest, [HEAD[0] - CHEST[0], HEAD[1] - CHEST[1] + 0.05 * shout, 0])
  // He keeps watch: here, there, behind him. Sudden, and then still for a long time.
  const slot = Math.floor(now / 1.3 + 0.3), turn = [0.5, -0.8, 0.1, 1.15, -0.35, 0.9, -1.2, 0][((slot % 8) + 8) % 8]!, sees = regard({ now, seed: 5, him: p.him ?? null, me: p.me ?? ME }, at({ ...WORLD, o: neck }, [0, 0, 0]), 1)
  const yaw = own.to('yaw', air || walks || p.digs ? 0 : (p.looks && p.him) || (p.does === 'waits' && p.him && p.wave) ? sees.turn : watch?.sees && since < 2 ? 0 : turn * (rides ? 0.9 : 1), 16)
  const level = at(WORLD, neck, yaw, 0.4 * sway, 0.42 * shout + (p.does === 'cross' ? -0.15 : 0) - 0.12 * low * (1 - flat) - 0.1 * run - 0.62 * dig + (air ? 0.3 : 0))
  const gape = Math.max(shout, air ? 0.8 : 0, p.wave * 0.5 * Math.max(0, Math.sin(now * 6))), off = (q: V3, from: V3 = HEAD): V3 => [q[0] - from[0], q[1] - from[1], q[2] - from[2]]
  const head = level, chews = p.up !== undefined && p.up < 0.5 && !walks ? Math.sin(now * 19) * +(Math.sin(now * 0.9) > -0.3) : 0
  const puff = sized(at(head, off([0.33, 2.15, 0])), [1, 1 + 0.03 * chews, 1 + 0.16 * (u >= 0 && u < 0.16 ? 1 : 0) - 0.07 * shout + 0.03 * chews]), jaw = at(head, off([0.3, 2.08, 0]), 0, 0, -0.55 * gape + 0.07 * chews)
  const ear = (k: number): Frame => at(head, off([-0.02, 2.62, 0.36 * k]), 0, 0, -0.3 * shout - 0.3 * +air + 0.25 * Math.max(0, Math.sin(now * 1.1 + k)) ** 20), eye = (k: number): Frame => sized(at(head, off([EYE[0], EYE[1], EYE[2] * k])), 1 + 0.08 * Math.max(p.danger, gape))
  const flail = (k: number, i: number): V3 => [0.3 + 0.2 * Math.sin(now * 17 + i), 0.55 + 0.15 * Math.cos(now * 19 + i * 2), 0.65 * k]
  const hand = (k: number): V3 => {
    const rest = atIn(chest, [0.66 + 0.02 * b, -0.36 - 0.05 * shout, 0.15 * k]), gallop = add(atIn(chest, [0, 0, 0]), [0.35 + 0.4 * Math.cos(c + (k > 0 ? 0 : 0.5)), 0, 0.26 * k])
    // It is a long way down: he holds his paws before his chest, and when it wobbles he spreads them.
    const wide = mix3(rest, atIn(chest, air ? flail(k, k + 2) : [0.25, 0.1 + 0.12 * Math.sin(now * 9 + k), 0.95 * k]), air ? 1 : clamp(p.danger * 1.6))
    const turn = scrape + (k > 0 ? 0 : Math.PI), held = p.holds === undefined ? wide : [0.74, p.holds + 0.015 * b, 0.27 * k] as V3
    return mix3(mix3(held, [1.06 + 0.3 * Math.cos(turn), 0.24 * Math.max(0, Math.sin(turn)) - 0.06, 0.2 * k], dig), [gallop[0], 0.1 + 0.2 * Math.max(0, Math.sin(c + (k > 0 ? 0 : 0.5))), gallop[2]], run)
  }
  const foot = (k: number): V3 => mix3(mix3(air ? add(atIn(hips, [0.35, -0.45, 0.4 * k]), [0.1 * Math.sin(now * 15 + k), 0, 0]) : [0.22, 0.075, 0.36 * k], [-0.4, 0.075, 0.43 * k], dig), [-0.35 + 0.42 * Math.cos(c + 2.6 + (k > 0 ? 0 : 0.4)), 0.08 + 0.2 * Math.max(0, Math.sin(c + 2.6 + (k > 0 ? 0 : 0.4))), 0.36 * k], run)
  const pairs = ([['R', 1], ['L', -1]] as const).flatMap(([n, k]) => {
    const h = hand(k), sole = rides ? standsOn(p.dome, foot(k), [1, 0, 0.22 * k], 0.075) : null, f = sole?.o ?? foot(k), a = atIn(chest, [0.08, 0.12, 0.42 * k]), l = atIn(hips, [0.12, -0.22, 0.42 * k]), [a1, a2, a3] = bow(a, elbowOf(a, h, [-0.2, -0.9, 0.75 * k], 0.16), h), [l1, l2, l3] = bow(l, elbowOf(l, f, [0.6, 0.3, 0.7 * k], 0.12), f)
    const fingers = mix3(p.holds === undefined ? [0.35, -1, -0.12 * k] : [1, -0.5, -0.1 * k], [1, -0.1, 0], flat)
    return [[`arm${n}`, a1], [`arm${n}2`, a2], [`arm${n}3`, a3], [`hand${n}`, framed(h, unit(fingers), [1, 0.2, 0])], [`leg${n}`, l1], [`leg${n}2`, l2], [`leg${n}3`, l3], [`foot${n}`, sole ?? framed(f, air ? [0.5, 1, 0] : [1, 0, 0.22 * k])]] as const
  })
  const wag = shout * 0.5 * Math.sin(now * 30), t0 = atIn(hips, [-0.55, -0.27, 0]), tail1 = at({ ...WORLD, o: t0 }, [0, 0, 0], 0.15 * Math.sin(now * 1.3) + wag * 0.4, 0, -0.1 + 0.5 * shout + 0.4 * flat - (t0[1] < 0.2 ? 0 : 0.35 * (1 - flat)))
  show(s, MARMOT_FIGURE, {
    hips: sized(hips, [1, 1 + 0.01 * b + 0.04 * shout, 1]), chest: sized(chest, [1 + 0.02 * b - 0.05 * shout, 1, 1 + 0.02 * b - 0.05 * shout]), head, puff, jaw, ...(gape > 0.12 && { gape: sized(at(head, off(MOUTH)), [1, 0.2 + 0.9 * gape, 0.7 + 0.25 * gape]) }), ...(gape < 0.6 && { teeth: at(head, off([0.62, 2.12, 0])) }),
    earR: ear(1), earL: ear(-1), eyeR: eye(1), eyeL: eye(-1), tail1, tail2: at(tail1, [-0.4, -0.05, 0], 0.2 * Math.sin(now * 1.3 - 0.6) + wag * 0.6, 0, -0.2 - 0.4 * shout),
    ...(Object.fromEntries(pairs) as Record<string, Frame>),
  }, { ...(p.paints && { paints: MARMOT_FIGURE.colours.map((c) => p.paints![c]) }), shut: Math.max(p.asleep ?? 0, blink(now, 8) * (1 - shout), shout * 0.0), wide: Math.max(p.danger, shout, +air), gaze: p.him && (p.wave || p.looks) ? sees.gaze : [clamp(turn - yaw, -1, 1), 0.05] })
}
/** His aunts and uncles on the brow of the rocks (places/rocks/marmots.ts): the same animal, so many times as large, paler and grey about the nose; and one that is younger than he is. */
export const GROWN = 2.5
const OLD = { coat: [0.56, 0.47, 0.36], tips: [0.84, 0.76, 0.64], crown: [0.34, 0.29, 0.25], pale: [0.8, 0.77, 0.72], belly: [0.72, 0.58, 0.4] } as const
const SMALL = { coat: [0.46, 0.35, 0.24], tips: [0.7, 0.58, 0.42], crown: [0.24, 0.18, 0.14], pale: [0.76, 0.7, 0.6], belly: [0.62, 0.46, 0.3] } as const
export interface Grown extends Pick<Manner, 'digs' | 'holds'> { /** How straight he stands, 0 to 1: 1, something is there. */ tall?: number; /** The tick of his whistle. */ sang?: number; now: number; seed: number; me: object; /** The mouse's head, in the world, for whoever looks at him. */ him: V3 | null; small?: boolean; /** On all fours, and away. */ flees?: boolean }
export function grownMarmot(s: Sink, f: Frame, { tall = 0, sang = -1e6, now, seed, me, him, digs, holds, small, flees }: Grown): void {
  const part = new Sink(), d = him && add(him, f.o, -1), k = GROWN * Math.hypot(...f.x), at_ = (v: V3): number => (d ? (d[0] * v[0] + d[1] * v[1] + d[2] * v[2]) / (Math.hypot(...v) * k) : 0)
  marmot(part, { does: flees ? 'runs' : 'there', t: 9, now: now + seed * 7.7, wave: 0, point: null, wrong: 0, danger: 0, v: 0, lean: 0, high: 0, squash: 0, nth: 0, falls: 0, far: 10, him: d && [at_(f.x), at_(f.y), at_(f.z)], me, up: 0.35 + 0.65 * tall, own: { at: sang } satisfies Watch, looks: !!him, digs, holds, paints: small ? SMALL : OLD })
  stamp(s, part, f, GROWN)
}
export const MARMOT: Lift = { id: 'marmot', at: [84, -210, 0], to: [128, 0, -300], tall: 2.55, weight: 1.3, draw: marmot, bubble: 3.4 }

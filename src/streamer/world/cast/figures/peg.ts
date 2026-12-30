import { add, clamp, hex, mul, type Frame, type RGB, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, regard, squashed, type Live } from '../craft/alive'
import { figure, show, type Figure, type Skin } from '../craft/figure'
import { snaps } from '../habits'
import { at } from '../paint'
import { bubble } from './seaside'

// A clothes peg of the old kind, one piece of beech with a slot sawn into it, dipped head first into a tin of paint: two dots for a face, no arms, and a hat. What he stands on is
// the wood, for the paint did not reach that far. He is 1.1 m high without his hat, looks along +x and hops; when he comes down his legs go apart.

const none: V3 = [0, 0, 0], HINGE: V3 = [0, 0.5, 0]
type Bone = 'body' | 'legR' | 'legL' | 'lip' | 'plaster'
type Paint = 'coat' | 'wool' | 'strip' | 'bare'
/** So far down the paint went: it ran while he hung there to dry. */
const dip = (p: V3): number => p[1] - 0.17 - 0.035 * Math.sin(Math.atan2(p[2], p[0]) * 5) - 0.02 * Math.sin(Math.atan2(p[2], p[0]) * 11 + 1)
const skins: readonly Skin<Bone, Paint>[] = [
  // One leg: half of what the saw has left.
  {
    stuff: 'wood', paint: ['coat', 'bare'], bone: 'legR', pair: true, table: 'leg', round: none, soft: 0.02, cell: 0.85, patch: dip, worn: (p) => (dip(p) < 0 ? -1 : 0.2),
    lumps: [
      { at: [0, 0.1, 0], to: [0, 0.56, 0], r: 0.378, thin: 0.226 },
      { at: [0, -0.5, 0], r: [1, 0.5, 1], box: 0.01, cut: true, soft: 0.05 },
      { at: [0, 0.2, -0.945], r: [1, 1, 1], box: 0.01, cut: true, soft: 0.02, turn: [0, 0.05] }, { at: [0, 0.92, 0], r: [1, 0.4, 1], box: 0.01, cut: true, soft: 0.02 },
    ],
  },
  {
    stuff: 'wood', paint: 'coat', bone: 'body', round: none, worn: (p) => 0.2 + 0.3 * clamp((p[1] - 1) / 0.08), seam: (p) => p[1] - 0.62,
    lathe: { at: none, axis: [0, 1, 0], rows: [[0.42, 0.1], [0.43, 0.262], [0.445, 0.276], [0.47, 0.272], [0.53, 0.243], [0.58, 0.213], [0.62, 0.2], [0.65, 0.213], [0.69, 0.27], [0.74, 0.312], [0.8, 0.332], [0.85, 0.335], [0.91, 0.32], [0.98, 0.274], [1.03, 0.205], [1.07, 0.12], [1.095, 0.05], [1.1, 0.001]], sides: 32 },
  },
  { stuff: 'yarn', paint: 'wool', bone: 'lip', pair: true, table: 'lip', cell: 0.5, gauge: 0.03, up: [0, -0.45, 0.9], soft: 0.05, lumps: [{ at: [0.03, 0, 0.09], r: [0.055, 0.06, 0.12], turn: [0, 0.3] }, { at: [0, -0.06, 0.21], r: [0.04, 0.04, 0.09], turn: [0, 0.95] }] },
  ...[0.6, -0.6].map((a): Skin<Bone, Paint> => ({ stuff: 'felt', paint: 'strip', bone: 'plaster', table: 'plaster', aside: true, sheet: { at: [a > 0 ? 0.004 : 0, 0, 0], out: [1, 0, 0], up: [0, Math.cos(a), Math.sin(a)], outline: [[0.045, 0.12], [0.045, -0.12], [0.02, -0.15], [-0.02, -0.15], [-0.045, -0.12], [-0.045, 0.12], [-0.02, 0.15], [0.02, 0.15]], thick: 0.022, bulge: 0.02 } })),
]
export const PEG = figure({
  id: 'peg', cell: 0.062, reach: 1.25, bones: { body: none, legR: HINGE, legL: HINGE, lip: none, plaster: none }, paints: { coat: 0xff5555, wool: 0xfff5e0, strip: 0xffdcb0, bare: 0xf2bd8a },
  face: { at: [0.302, 0.86, 0.135], out: 0.42, size: 0.052, tall: 0.068, dots: true }, skins,
})

const caseOf = (x: number): Skin<'case', 'hide' | 'strap' | 'brass'> => ({ stuff: 'felt', paint: 'strap', bone: 'case', near: 1, soft: 0, lumps: [{ at: [x, 0.23, 0], r: [0.032, 0.208, 0.115], box: 0.02 }] })
const CASE = figure({
  id: 'pegcase', cell: 0.07, reach: 0.6, bones: { case: none }, paints: { hide: 0x9a4a33, strap: 0xe59a4a, brass: 0xe0ab3c },
  skins: [
    { stuff: 'felt', paint: 'hide', bone: 'case', seam: (p) => Math.abs(Math.abs(p[2]) - 0.075), worn: (p) => 0.8 * clamp((Math.abs(p[0]) - 0.22) / 0.06) * clamp(Math.abs(p[1] - 0.23) / 0.2), lumps: [{ at: [0, 0.23, 0], r: [0.28, 0.2, 0.105], box: 0.05 }] },
    caseOf(-0.15), caseOf(0.15),
    { stuff: 'felt', paint: 'strap', bone: 'case', line: { path: (t) => [0.09 * Math.cos(t * Math.PI), 0.42 + 0.075 * Math.sin(t * Math.PI), 0], r: 0.02, steps: 10 } },
    ...[-0.15, 0.15].map((x) => ({ stuff: 'wire', paint: 'brass', bone: 'case', near: 1, bead: { at: [x, 0.34, 0.117] as const, r: [0.03, 0.03, 0.015] as const, out: [0, 0, 1] as const } } as const)),
  ],
})

// ---- hats: each sits with its middle in the origin, on the top of a head

const TAU = Math.PI * 2
const hat = <P extends string>(id: string, cell: number, paints: Readonly<Record<P, number>>, skins: readonly Skin<'hat', P>[]) => figure({ id: `peg-${id}`, cell, reach: 1.1, bones: { hat: none }, paints, skins }) as unknown as Figure<'hat'>
const ring = (r: number, y: number) => (t: number): V3 => [r * Math.cos(t * TAU), y, r * Math.sin(t * TAU)]
const angle = (p: V3): number => Math.atan2(p[2], p[0])

/** The brim of the cowboy hat comes up on both sides, and goes down before and behind. */
const curls = ([x, y, z]: V3): V3 => { const r = Math.hypot(x, z), out = Math.max(0, r - 0.27); return [x * 1.12, y + 1.05 * out * (z / (r || 1)) ** 2 - 0.2 * out, z * (1 - 0.35 * out)] }
/** Somebody has hit it. */
const dented = (o: V3, wide: number, deep: number) => (p: V3): V3 => { const d = Math.exp(-((p[0] - o[0]) ** 2 + (p[1] - o[1]) ** 2 + (p[2] - o[2]) ** 2) / wide ** 2) * deep, l = Math.hypot(p[0], p[2]) || 1; return [p[0] - (p[0] / l) * d, p[1], p[2] - (p[2] / l) * d] }
const HATS = {
  bowler: hat('bowler', 0.06, { felt: 0x40344e, silk: 0xd9443c }, [
    { stuff: 'felt', paint: 'felt', worn: (p) => 0.5 * clamp((p[1] - 0.3) / 0.08), warp: ([x, y, z]) => [x, y + 0.16 * Math.max(0, Math.hypot(x, z) - 0.32) * (Math.abs(z) > 0 ? (z * z) / (x * x + z * z) : 0) * 2, z], lathe: { at: none, axis: [0, 1, 0], rows: [[-0.045, 0.28], [-0.05, 0.38], [-0.03, 0.445], [0.005, 0.475], [0.03, 0.47], [0.022, 0.44], [-0.005, 0.38], [0.005, 0.325], [0.04, 0.312], [0.12, 0.31], [0.21, 0.297], [0.29, 0.258], [0.345, 0.19], [0.378, 0.1], [0.388, 0.001]], sides: 34 } },
    { stuff: 'felt', paint: 'silk', lathe: { at: none, axis: [0, 1, 0], rows: [[0.012, 0.318], [0.022, 0.326], [0.105, 0.322], [0.115, 0.31]], sides: 30 } },
    { stuff: 'felt', paint: 'silk', near: 1, cell: 0.7, soft: 0.02, lumps: [{ at: [0.06, 0.065, 0.335], r: [0.08, 0.05, 0.03] }, { at: [-0.06, 0.065, 0.335], r: [0.08, 0.05, 0.03] }, { at: [0, 0.065, 0.345], r: [0.03, 0.035, 0.03] }] },
  ]),
  cowboy: hat('cowboy', 0.06, { straw: 0xeab04a, band: 0xb5432f, brass: 0xffe08a }, [
    { stuff: 'felt', paint: 'straw', warp: curls, seam: (p) => Math.hypot(p[0], p[2]) - 0.49, worn: (p) => 0.6 * clamp((Math.hypot(p[0], p[2]) - 0.5) / 0.04), lathe: { at: none, axis: [0, 1, 0], rows: [[-0.03, 0.26], [-0.03, 0.4], [-0.025, 0.52], [0, 0.545], [0.022, 0.52], [0.015, 0.4], [0.015, 0.26]], sides: 36 } },
    { stuff: 'felt', paint: 'straw', soft: 0.09, worn: (p) => 0.5 * clamp((p[1] - 0.33) / 0.06), lumps: [{ at: [0, 0.02, 0], to: [0, 0.27, 0], r: 0.29, thin: 0.215 }, { at: [0.05, 0.47, 0], r: [0.24, 0.12, 0.07], cut: true, soft: 0.07 }, { at: [0.24, 0.34, 0.2], r: [0.1, 0.1, 0.06], cut: true, soft: 0.06 }, { at: [0.24, 0.34, -0.2], r: [0.1, 0.1, 0.06], cut: true, soft: 0.06 }, { at: [0, -0.5, 0], r: [1, 0.5, 1], box: 0.01, cut: true, soft: 0.02 }] },
    { stuff: 'felt', paint: 'band', lathe: { at: none, axis: [0, 1, 0], rows: [[0.02, 0.28], [0.025, 0.302], [0.095, 0.293], [0.1, 0.27]], sides: 28 } },
    { stuff: 'wire', paint: 'brass', near: 1, bead: { at: [0.295, 0.06, 0], r: [0.04, 0.035, 0.02], out: [1, 0, 0] } },
  ]),
  party: hat('party', 0.06, { paper: 0x3fb7e8, stripe: 0xfff5e0, wool: 0xffbd17 }, [
    { stuff: 'hard', worn: -0.9, paint: ['paper', 'stripe'], patch: (p) => 0.05 * Math.sin(p[1] * 21 + angle(p)) + 0.004, warp: dented([0.16, 0.24, 0.1], 0.12, 0.05), lathe: { at: none, axis: [0, 1, 0], rows: [[-0.02, 0.262], [0, 0.278], [0.1, 0.236], [0.2, 0.193], [0.3, 0.148], [0.4, 0.104], [0.5, 0.06], [0.61, 0.012], [0.62, 0.001]], sides: 26 } },
    { stuff: 'yarn', paint: 'wool', cell: 0.6, gauge: 0.03, wound: true, lumps: [{ at: [0, 0.64, 0], r: 0.092 }] },
  ]),
  bucket: hat('bucket', 0.06, { tin: 0xa9bccf, grip: 0xc98448 }, [
    { stuff: 'wire', paint: 'tin', warp: dented([0.26, 0.12, -0.2], 0.13, 0.07), lathe: { at: none, axis: [0, 1, 0], rows: [[-0.1, 0.34], [-0.125, 0.355], [-0.13, 0.375], [-0.11, 0.388], [-0.085, 0.38], [-0.08, 0.36], [0.02, 0.341], [0.03, 0.351], [0.045, 0.351], [0.055, 0.336], [0.27, 0.297], [0.285, 0.3], [0.3, 0.29], [0.295, 0.27], [0.28, 0.26], [0.285, 0.001]], sides: 30 } },
    { stuff: 'wire', paint: 'tin', near: 1, line: { path: (t) => { const a = t * Math.PI; return [0.05 + 0.4 * Math.sin(a), -0.08 - 0.38 * Math.sin(a), 0.385 * Math.cos(a)] }, r: 0.014, steps: 20, sides: 6 } },
    { stuff: 'wood', paint: 'grip', up: [0, 0, 1], near: 1, worn: -1, lathe: { at: [0.45, -0.46, -0.09], axis: [0, 0, 1], rows: [[0, 0.001], [0, 0.028], [0.03, 0.036], [0.09, 0.04], [0.15, 0.036], [0.18, 0.028], [0.18, 0.001]], sides: 12 } },
  ]),
  beanie: hat('beanie', 0.06, { wool: 0x2f9e8f, hem: 0xe8533f, bob: 0xfff5e0 }, [
    { stuff: 'knit', paint: 'wool', gauge: 0.085, round: none, lathe: { at: none, axis: [0, 1, 0], rows: [[-0.02, 0.31], [-0.01, 0.34], [0.05, 0.352], [0.14, 0.33], [0.22, 0.268], [0.28, 0.18], [0.32, 0.08], [0.33, 0.001]], sides: 28 } },
    { stuff: 'knit', paint: 'hem', gauge: 0.08, round: none, lathe: { at: none, axis: [0, 1, 0], rows: [[-0.1, 0.31], [-0.115, 0.345], [-0.09, 0.372], [-0.02, 0.384], [0.035, 0.374], [0.05, 0.35]], sides: 28 } },
    { stuff: 'yarn', paint: 'bob', cell: 0.55, gauge: 0.03, wound: true, up: [0.3, 1, 0.2], lumps: [{ at: [0, 0.39, 0], r: 0.115 }] },
  ]),
  chef: hat('chef', 0.07, { cloth: 0xfff5e6 }, [
    { stuff: 'felt', paint: 'cloth', seam: (p) => Math.abs(p[1] - 0.115) - 0.1, lathe: { at: none, axis: [0, 1, 0], rows: [[-0.04, 0.27], [-0.035, 0.295], [0.1, 0.293], [0.26, 0.3], [0.28, 0.27]], sides: 28 } },
    { stuff: 'felt', paint: 'cloth', soft: 0.09, rough: (p) => 0.014 * Math.sin(angle(p) * 11) * clamp((0.52 - p[1]) / 0.12), lumps: [{ at: [0, 0.37, 0], r: [0.3, 0.17, 0.3] }, { at: [0.15, 0.42, 0.12], r: [0.23, 0.18, 0.23] }, { at: [-0.13, 0.43, 0.16], r: [0.24, 0.19, 0.23] }, { at: [0, 0.42, -0.18], r: [0.24, 0.18, 0.23] }] },
  ]),
  pot: hat('pot', 0.06, { enamel: 0xc33a2c, rim: 0x2b2438, grip: 0x3a2f45 }, [
    { stuff: 'hard', paint: 'enamel', worn: (p) => 0.75 * clamp(1 - Math.abs(p[1] - 0.24) / 0.05) * clamp(Math.sin(angle(p) * 1 + 0.6) * 1.6), warp: dented([0.3, 0.1, 0.22], 0.12, 0.05), lathe: { at: none, axis: [0, 1, 0], rows: [[-0.08, 0.35], [-0.1, 0.37], [-0.07, 0.384], [0.05, 0.384], [0.2, 0.378], [0.26, 0.355], [0.29, 0.31], [0.298, 0.2], [0.298, 0.001]], sides: 32 } },
    { stuff: 'hard', paint: 'rim', line: { path: ring(0.376, -0.1), r: 0.024, steps: 36, closed: true } },
    { stuff: 'wire', paint: 'rim', near: 1, line: { path: (t) => [-0.35 - 0.12 * t, 0.1 + 0.02 * t, 0], r: 0.03, steps: 2 } },
    { stuff: 'wood', paint: 'grip', up: [1, 0, 0], worn: 0.35, lathe: { at: [-0.45, 0.11, 0], axis: [-1, 0.12, 0], rows: [[0, 0.001], [0, 0.036], [0.06, 0.05], [0.3, 0.056], [0.43, 0.05], [0.47, 0.03], [0.475, 0.001]], sides: 14 } },
  ]),
  crown: hat('crown', 0.06, { gold: 0xf2b42e, gem: 0xe8283a, gem2: 0x2f7fe0 }, [
    // Out of the lid of a tin.
    { stuff: 'wire', paint: 'gold', warp: ([x, y, z]) => { const u = ((angle([x, 0, z]) / TAU) * 5 + 10) % 1, up = Math.max(0, y - 0.1); return [x * (1 + 0.35 * up), y + up * 1.9 * (1 - Math.abs(u * 2 - 1)) , z * (1 + 0.35 * up)] }, lathe: { at: none, axis: [0, 1, 0], rows: [[-0.035, 0.3], [0.1, 0.306], [0.2, 0.31], [0.2, 0.298], [0.1, 0.294], [-0.035, 0.288]], sides: 50 } },
    ...[0, 1, 2, 3, 4].map((i): Skin<'hat', 'gold' | 'gem' | 'gem2'> => { const a = ((i + 0.5) / 5) * TAU; return { stuff: 'wire', paint: 'gold', near: 1, bead: { at: [0.335 * Math.cos(a), 0.405, 0.335 * Math.sin(a)], r: 0.032, out: [0, 1, 0] } } }),
    ...[0, 1, 2, 3, 4].map((i): Skin<'hat', 'gold' | 'gem' | 'gem2'> => { const a = (i / 5) * TAU, way: V3 = [Math.cos(a), 0, Math.sin(a)]; return { stuff: 'hard', paint: i % 2 ? 'gem2' : 'gem', near: 1, bead: { at: add(mul(way, 0.308), [0, 1, 0], 0.045), r: [0.034, 0.042, 0.018], out: way } } }),
  ]),
} as const
/** One of folded paper, in another colour: for whoever has something to celebrate. */
export const paperHat = (s: Sink, hat: Frame, colour: RGB): void => show(s, HATS.party, { hat }, { paints: [colour] })
export type PegHat = keyof typeof HATS | 'none'
export const PEG_HATS = [...(Object.keys(HATS) as (keyof typeof HATS)[]), 'none'] as const

export interface PegPose {
  /** Which of PEGS, or a colour of its own. */
  colour?: number | RGB
  hat?: PegHat
  /** How much it is pressed together, below 0 how long it is drawn out: -0.4 to 0.7. */
  squash?: number
  /** Its eyes: to its left and up, -1 to 1; and how far they are shut. */
  gaze?: readonly [left: number, up: number]
  lids?: number
  suitcase?: boolean
  plaster?: boolean
  moustache?: boolean
  bubbles?: boolean
  live?: Live
}
/** The first four are those of the game's sixteen colours. */
export const PEGS: readonly RGB[] = [0xff5555, 0xffd23f, 0x4fd36b, 0xff6fd0, 0x3fb7e8, 0xff9a3c, 0xa877e0, 0xfff1d0].map(hex)

export function peg(s: Sink, f: Frame, p: PegPose = {}): void {
  const { live, squash: q = 0, hat = 'none', lids = 0 } = p
  const sees = live && lids < 0.5 && !p.gaze ? regard(live, at(f, [0, 0.86, 0]), 0.7, 26) : null
  const foot = sees ? at(f, none, sees.turn) : f, me = squashed(foot, q), [left, up] = p.gaze ?? sees?.gaze ?? [0, 0]
  // Pressed together his legs go apart; and now and then he snaps them, for that is what he was made for.
  const apart = 0.42 * Math.max(0, q) + (live ? 0.16 * snaps(live) : 0)
  show(s, PEG, {
    body: me, legR: at(me, HINGE, 0, -apart), legL: at(me, HINGE, 0, apart),
    ...(p.moustache && { lip: at(me, [0.33, 0.76, 0]) }), ...(p.plaster && { plaster: at(me, [0.235, 0.985, 0.14], -0.5, 0, 0.75) }),
  }, { gaze: [left * 3, up * 2.8], shut: Math.max(lids, live ? blink(live.now, live.seed) : 0), seed: live?.seed ?? 0, paints: [typeof p.colour === 'object' ? p.colour : PEGS[(p.colour ?? 0) % PEGS.length]] })
  // The hat keeps its shape, whatever happens to him.
  if (hat !== 'none') show(s, HATS[hat], { hat: at(foot, [0, (hat === 'bucket' || hat === 'beanie' ? 1.0 : 0.985) * (1 - q), 0], 0, 0, 0.06) })
  if (p.suitcase) show(s, CASE, { case: at(f, [0.1, 0, 0.62], 0.2) })
  if (p.bubbles) for (let i = 0; i < 3; i++) { const g = at(f, [0.3 + i * 0.05, 1.3 + i * 0.28, 0.1 * (i % 2 ? 1 : -1)]), r = 0.09 + 0.02 * i; bubble(s, { ...g, x: mul(g.x, r), y: mul(g.y, r), z: mul(g.z, r) }) }
}

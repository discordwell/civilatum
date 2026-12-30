import { clamp, mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, breath, regard, type Live } from '../craft/alive'
import { figure, show, type Skin } from '../craft/figure'
import { at, sized } from '../paint'

// The hamster is a sports sock stuffed with cotton wool: its heel is his belly, its toe his cheeks, the cuff is tied up behind, and at his hip it has worn through. He looks along +x,
// his feet are where whoever draws him wants them (places/heap/hamster.ts).

const none: V3 = [0, 0, 0], HEAD: V3 = [0.62, 1.12, 0]
const h = (x: number, y: number, z: number): V3 => [HEAD[0] + x, HEAD[1] + y, HEAD[2] + z]
type Bone = 'body' | 'head' | 'cheeks' | 'eyeR' | 'eyeL' | 'lightR' | 'lightL' | 'foreR' | 'foreL' | 'hindR' | 'hindL'
type Part = Skin<Bone, 'sock' | 'cream' | 'pink' | 'black' | 'red' | 'cotton' | 'white' | 'blue'>
const HIP: V3 = [-0.42, 0.98, 0.56]
/** Out of a tear: cotton wool, a puff and a few more. */
const cotton = (o: V3, r: number, way: V3): Part => ({
  stuff: 'plush', paint: 'cotton', bone: 'body', soft: 0.05, cell: 0.5, rough: (p) => 0.016 * Math.sin(p[0] * 41) * Math.sin(p[1] * 37 + 1) * Math.sin(p[2] * 39),
  lumps: [[0, 0, 0, 1], [0.6, 0.45, -0.3, 0.7], [-0.6, 0.35, 0.3, 0.72], [0.2, -0.62, 0.35, 0.66], [-0.3, -0.45, -0.5, 0.6]].map(([x, y, z, k]) => ({ at: [o[0] + (x! + way[0] * 0.3) * r, o[1] + (y! + way[1] * 0.3) * r, o[2] + (z! + way[2] * 0.3) * r] as const, r: r * k! })),
})
const toe = (k: number): Part => ({
  stuff: 'knit', paint: 'cream', bone: 'cheeks', table: 'head', gauge: 0.058, round: h(0.2, 0, 0.34 * k), up: [0.5, 1, 0], soft: 0.08,
  lumps: [{ at: h(0.2, -0.16, 0.34 * k), r: [0.325, 0.275, 0.275] }, { at: h(0.41, -0.15, 0.11 * k), r: [0.2, 0.17, 0.18] }],
})
export const HAMSTER = figure({
  id: 'hamster', cell: 0.082, reach: 1.9,
  bones: { body: none, head: HEAD, cheeks: h(0.2, -0.16, 0), eyeR: none, eyeL: none, lightR: none, lightL: none, foreR: none, foreL: none, hindR: none, hindL: none },
  paints: { sock: 0xe7973f, cream: 0xfff0d6, pink: 0xff9aa0, black: 0x1f1622, red: 0xf0453c, cotton: 0xfffaf2, white: 0xffffff, blue: 0x2f7fd0 },
  skins: [
    {
      // The heel was knitted out of another wool, and sits where his belly is.
      stuff: 'knit', paint: ['sock', 'cream'], bone: 'body', gauge: 0.07, round: [-0.1, 0, 0], soft: 0.2,
      patch: (p) => (Math.hypot((p[0] - 0.28) / 0.72, (p[1] - 0.46) / 0.5, p[2] / 0.6) - 1) * 0.5, seam: (p) => (Math.hypot((p[0] - 0.28) / 0.72, (p[1] - 0.46) / 0.5, p[2] / 0.6) - 1) * 0.5,
      lumps: [{ at: [-0.1, 0.78, 0], r: [0.86, 0.72, 0.7] }, { at: [0.05, 0.56, 0], r: [0.7, 0.5, 0.64] }, { at: [0.4, 0.95, 0], r: [0.45, 0.48, 0.48] }, { at: HIP, r: [0.15, 0.13, 0.14], cut: true, soft: 0.05 }],
    },
    cotton([HIP[0], HIP[1], HIP[2] - 0.05], 0.13, [-0.3, 0.3, 1]),
    // A thread that somebody has begun to darn it with.
    ...[0, 1, 2].map((i): Part => ({ stuff: 'yarn', paint: 'blue', bone: 'body', near: 1, line: { path: (t) => { const u = (t - 0.5) * 2; return [HIP[0] + 0.2 * u * (i === 1 ? 1 : 0.8) + 0.02 * i, HIP[1] + 0.075 * (i - 1) + 0.03 * u, HIP[2] + 0.085 - 0.075 * u * u + (i === 0 ? 0.02 : 0) - 0.05 * (i === 2 ? 1 : 0)] }, r: 0.016, steps: 10, sides: 6 } })),
    // The cuff: ribs, two stripes, and a string round it.
    { stuff: 'knit', paint: ['sock', 'red'], bone: 'body', gauge: 0.1, round: [-0.95, 0.86, 0], up: [-1, 0.12, 0], patch: (p) => Math.min(Math.abs(p[0] + 1.045), Math.abs(p[0] + 1.125)) - 0.02, lathe: { at: [-0.8, 0.84, 0], axis: [-1, 0.12, 0], rows: [[-0.05, 0.3], [0.05, 0.2], [0.1, 0.165], [0.15, 0.2], [0.26, 0.27], [0.36, 0.3], [0.375, 0.28], [0.36, 0.25], [0.24, 0.18]], sides: 26 } },
    { stuff: 'yarn', paint: 'red', bone: 'body', near: 1, line: { path: (t) => { const a = t * Math.PI * 2; return [-0.898 - 0.02 * Math.sin(a), 0.852 + 0.175 * Math.sin(a), 0.175 * Math.cos(a)] }, r: 0.028, steps: 22, closed: true } },
    cotton([-1.14, 0.88, 0], 0.17, [-1, 0.1, 0]),
    { stuff: 'knit', paint: 'sock', bone: 'head', table: 'head', gauge: 0.062, round: HEAD, soft: 0.14, lumps: [{ at: HEAD, r: [0.56, 0.5, 0.56] }, { at: h(0.1, 0.1, 0), r: [0.5, 0.42, 0.48] }] },
    toe(1), toe(-1),
    { stuff: 'yarn', paint: 'black', bone: 'cheeks', table: 'mouth', near: 1, line: { path: (t) => { const u = t * 2 - 1; return h(0.606 - 0.075 * u * u, -0.212 - 0.034 * Math.sin(Math.abs(u) * 3.1), 0.15 * u) }, r: 0.0125, steps: 18, sides: 6 } },
    { stuff: 'yarn', paint: 'black', bone: 'cheeks', table: 'mouth', near: 1, line: { path: (t) => h(0.612 - 0.006 * t, -0.05 - 0.165 * t, 0), r: 0.012, steps: 3, sides: 6 } },
    { stuff: 'hard', paint: 'white', bone: 'cheeks', table: 'mouth', near: 1, sheet: { at: h(0.585, -0.262, 0), out: [1, -0.1, 0], outline: [[0, 0.06], [0.05, 0.055], [0.055, -0.02], [0.045, -0.055], [0.006, -0.055], [0, -0.03], [-0.006, -0.055], [-0.045, -0.055], [-0.055, -0.02], [-0.05, 0.055]], thick: 0.035, bulge: 0.01 } },
    { stuff: 'felt', paint: 'pink', bone: 'head', table: 'nose', bead: { at: h(0.592, -0.005, 0), r: [0.082, 0.06, 0.055], out: [1, 0.25, 0] } },
    { stuff: 'felt', paint: ['pink', 'sock'], bone: 'head', pair: true, table: 'ear', seam: (p) => 0.125 - Math.hypot(p[1] - h(0, 0.52, 0)[1], p[2] - 0.36), sheet: { at: h(-0.14, 0.52, 0.36), out: [0.88, 0.1, 0.42], up: [0, 1, 0.24], outline: Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return [0.175 * Math.cos(a), 0.195 * Math.sin(a)] as const }), thick: 0.085, bulge: -0.045 } },
    // A sweatband: he has been at it for years.
    { stuff: 'knit', paint: 'red', bone: 'head', table: 'band', gauge: 0.07, round: HEAD, warp: ([x, y, z]) => [x, y, z * 0.92], lathe: { at: h(0.045, 0.27, 0), axis: [0.06, 1, 0], rows: [[-0.085, 0.53], [-0.08, 0.578], [-0.03, 0.59], [0.03, 0.572], [0.075, 0.53], [0.08, 0.46]], sides: 34 } },
    { stuff: 'hard', paint: 'black', bone: 'eyeR', pair: true, table: 'eye', bead: { at: none, r: [0.105, 0.135, 0.075], out: [1, 0, 0] } },
    ...(['lightR', 'lightL'] as const).map((bone): Part => ({ stuff: 'hard', paint: 'white', bone, table: 'eye', near: 1, worn: -0.9, bead: { at: [0.066, 0.043, -0.026], r: [0.012, 0.034, 0.028], out: [1, 0.25, -0.2] } })),
    // Whiskers of fishing line.
    ...[1, -1].flatMap((k) => [0, 1, 2].map((i): Part => ({ stuff: 'wire', paint: 'black', bone: 'cheeks', table: 'mouth', near: 1, line: { path: (t) => h(0.46 + 0.1 * t - 0.12 * t * t, -0.09 - 0.045 * i + (0.1 - 0.07 * i) * t - 0.06 * t * t, k * (0.2 + 0.55 * t)), r: (t) => 0.0085 * (1.2 - t * 0.7), steps: 9, sides: 5 } }))),
    // Short legs, that nobody sees but whoever lies under him.
    ...(['foreR', 'hindR'] as const).map((bone): Part => ({ stuff: 'knit', paint: 'sock', bone, pair: true, table: 'leg', gauge: 0.06, cell: 0.7, near: 1, round: none, lumps: [{ at: [-0.04, 0.06, -0.02], to: [-0.05, 0.36, -0.1], r: 0.095, thin: 0.12 }] })),
    ...(['foreR', 'hindR'] as const).map((bone): Part => ({ stuff: 'felt', paint: 'pink', bone, pair: true, table: 'paw', soft: 0.04, cell: 0.7, seam: (p) => p[1] + 0.035, lumps: [{ at: [0, 0, 0], r: [0.175, 0.105, 0.115] }, ...[-1, 0, 1].map((j) => ({ at: [0.14, -0.015, 0.062 * j] as const, r: [0.075, 0.06, 0.036] as const }))] })),
  ],
})

export interface Sock {
  body: Frame
  /** The middle of his head. */
  head: Frame
  /** Where his feet are in the frame of his body: in front and behind, right before left. */
  fore: readonly [V3, V3]
  hind: readonly [V3, V3]
  /** How fast he runs: he pants. */
  speed: number
  /** Eyes wide open, 0 to 1, or shut. */
  wide?: number
  shut?: number
  live: Live
}
export function hamster(s: Sink, { body, head: still, fore, hind, speed, wide = 0, shut: asleep = 0, live }: Sock): void {
  // With his eyes wide open he looks where whoever draws him has turned his head: there is the eye one sees him with.
  const sees = asleep < 0.5 && !wide ? regard(live, still, 0.5) : null, head = sees ? at(still, none, sees.turn, 0, sees.nod * 0.5) : still, shut = Math.max(asleep, blink(live.now, live.seed))
  const [left, up] = sees?.gaze ?? [0, 0], pants = breath(live.now * (1.4 + 3.2 * Math.min(1, speed)), live.seed)
  const cheeks = sized(at(head, [0.2, -0.16, 0]), 1 + (0.03 + 0.03 * Math.min(1, speed)) * pants)
  const eye = (k: number): Frame => { const f = at(head, [0.512, 0.1 - 0.06 * wide + 0.03 * up, 0.235 * k - 0.035 * left], -0.42 * k, 0, 0.1), big = 1 + 0.2 * wide; return { ...f, y: mul(f.y, big * (1 - 0.88 * shut)), z: mul(f.z, big) } }
  const lit = shut < 0.4 && { lightR: eye(1), lightL: eye(-1) }
  const paw = (o: V3): Frame => at(body, o, 0, 0, clamp((o[1] - 0.13) * -2.5, -0.6, 0))
  show(s, HAMSTER, { body: sized(body, 1 + 0.008 * pants), head, cheeks, eyeR: eye(1), eyeL: eye(-1), ...lit, foreR: paw(fore[0]), foreL: paw(fore[1]), hindR: paw(hind[0]), hindL: paw(hind[1]) })
}

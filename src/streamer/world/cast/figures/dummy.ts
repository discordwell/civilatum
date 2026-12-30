import { clamp, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { regard, type Live } from '../craft/alive'
import { figure, show, type Skin } from '../craft/figure'
import { at } from '../paint'

// The crash-test dummy: yellow plastic out of a mould, shells screwed onto black rubber joints, and targets wherever somebody wanted to know how fast it went. The yellow is down to the
// grey where he has been slid along the road. He stands with his arms out, looks along +x, and all of him that moves is his neck: it goes round in clicks.

const none: V3 = [0, 0, 0], HEAD: V3 = [0.034, 2.196, 0], SHOULDER = 1.539
type Bone = 'body' | 'head'
type Paint = 'yellow' | 'black' | 'white' | 'steel'
type Part = Skin<Bone, Paint>
/** A disc in quarters, black and white, stuck on; `up` is the way its cross stands. */
const target = (bone: Bone, o: V3, out: V3, r: number, pair = false, back = false): Part => {
  const u = Math.abs(out[0]) > 0.7 ? ([0, 0, 1] as const) : ([1, 0, 0] as const)
  return {
    stuff: 'hard', paint: ['white', 'black'], bone, pair, worn: 0.16, table: back ? 'stuck' : '',
    patch: (p) => { const a = (p[0] - o[0]) * u[0] + (p[2] - o[2]) * u[2], b = p[1] - o[1], far = Math.hypot(a, b); return Math.max(-Math.sign(a) * Math.sign(b) * Math.min(Math.abs(a), Math.abs(b)), far - r * 0.925) },
    lathe: { at: o, axis: out, rows: [[-0.03, r * 0.98], [0.012, r], [0.026, r * 0.985], [0.03, r * 0.94], [0.03, r * 0.9], [0.03, r * 0.5], [0.03, 0.001]], sides: 40 },
  }
}
const screw = (bone: Bone, o: V3, out: V3, pair = false): Part => ({ stuff: 'wire', paint: 'steel', bone, pair, near: 1, lathe: { at: o, axis: out, rows: [[-0.01, 0.03], [0.012, 0.03], [0.018, 0.024], [0.012, 0.01], [0.012, 0.001]], sides: 12 } })
/** Folds of rubber between two shells, `n` of them. */
const bellows = (o: V3, axis: V3, long: number, r: (t: number) => number, n: number, pair = false, bone: Bone = 'body'): Part => ({
  stuff: 'rubber', paint: 'black', bone, pair, near: 1, lathe: { at: o, axis, rows: Array.from({ length: n * 4 + 1 }, (_, i) => { const t = i / (n * 4); return [t * long, r(t) * (1 + 0.075 * Math.cos(t * n * Math.PI * 2))] as const }), sides: 24 },
  // He is flatter than he is broad.
  ...(r(0) > 0.2 && { warp: ([x, y, z]: V3): V3 => [x * 0.68, y, z] }),
})
const scraped = (p: V3): number => 0.12 + 0.5 * clamp(Math.sin(p[1] * 7 + p[2] * 5) - 0.72) * 3

const skins: readonly Part[] = [
  // His skull: two halves, and a rim where they meet.
  {
    stuff: 'hard', paint: 'yellow', bone: 'head', table: 'head', soft: 0.06, seam: (p) => p[2], worn: (p) => 0.6 * clamp((p[1] - HEAD[1] - 0.33) / 0.08) + 0.5 * clamp((p[0] - HEAD[0] - 0.3) / 0.05) * clamp(1 - Math.abs(p[1] - HEAD[1] + 0.12) / 0.1),
    lumps: [
      { at: HEAD, r: [0.352, 0.433, 0.362] }, { at: [HEAD[0] + 0.06, HEAD[1] - 0.2, 0], r: [0.27, 0.22, 0.26] },
    ],
  },
  // Two holes with a rim, and that is all of a face he needs.
  ...[1, -1].flatMap((k): Part[] => { const at: V3 = [HEAD[0] + 0.318, HEAD[1] + 0.006, 0.132 * k], way: V3 = [0.93, 0.02, 0.36 * k]; return [
    { stuff: 'dark', paint: 'black', bone: 'head', table: 'stuck', bead: { at, r: [0.05, 0.082, 0.024], out: way } },
    { stuff: 'hard', paint: 'yellow', bone: 'head', table: 'stuck', near: 1, line: { path: (t) => { const a = t * Math.PI * 2, x = 0.053 * Math.cos(a); return [at[0] + 0.006 - x * way[2], at[1] + 0.086 * Math.sin(a), at[2] + x * way[0]] }, r: 0.015, steps: 24, closed: true, sides: 7 } },
  ] }),
  target('head', [HEAD[0], HEAD[1], 0.342], [0, 0, 1], 0.185, true),
  // From afar there is only what the folds are drawn over.
  { stuff: 'rubber', paint: 'black', bone: 'body', table: 'core', line: { path: (t) => [0.01, 0.8 + 1.2 * t, 0], r: 0.14, steps: 2, sides: 12 } },
  { stuff: 'rubber', paint: 'black', bone: 'body', pair: true, table: 'core', line: { path: (t) => [0, SHOULDER, 0.2 + 1.35 * t], r: 0.085, steps: 2, sides: 12 } },
  { stuff: 'rubber', paint: 'black', bone: 'body', pair: true, table: 'core', line: { path: (t) => [0, 0.2 + 0.4 * t, 0.196], r: 0.1, steps: 2, sides: 12 } },
  bellows([0.01, 1.66, 0], [0, 1, 0], 0.26, () => 0.155, 4),
  {
    stuff: 'hard', paint: 'yellow', bone: 'body', soft: 0.05, seam: (p) => p[0] + 0.02, worn: (p) => scraped(p) + 0.6 * clamp((Math.abs(p[2]) - 0.32) / 0.05) * clamp((p[1] - 1.6) / 0.08),
    lumps: [{ at: [0, 1.36, 0], r: [0.226, 0.368, 0.359], box: 0.13 }, { at: [0.09, 1.42, 0], r: [0.16, 0.24, 0.27] }],
  },
  target('body', [0.226, 1.4, 0], [1, 0, 0], 0.185), target('body', [-0.215, 1.4, 0], [-1, 0, 0], 0.185),
  bellows([0, 0.965, 0], [0, 1, 0], 0.12, (t) => 0.27 - 0.03 * t, 2),
  { stuff: 'hard', paint: 'yellow', bone: 'body', worn: (p) => scraped(p) + 0.5 * clamp((Math.abs(p[2]) - 0.3) / 0.04), seam: (p) => p[0] + 0.02, lumps: [{ at: [0, 0.86, 0], r: [0.218, 0.125, 0.341], box: 0.1 }] },
  // Arms, each in two shells, and a hand with its fingers together.
  bellows([0, SHOULDER, 0.29], [0, 0, 1], 0.16, () => 0.108, 2, true), bellows([0, SHOULDER, 0.82], [0, 0, 1], 0.19, () => 0.103, 3, true), bellows([0, SHOULDER, 1.42], [0, 0, 1], 0.1, () => 0.09, 2, true),
  ...[0.4, 0.985].map((z): Part => ({
    stuff: 'hard', paint: 'yellow', bone: 'body', pair: true, up: [0, 0, 1], round: [0, SHOULDER, 0], seam: (p) => p[1] - SHOULDER, worn: (p) => scraped([p[0], p[2], p[1]]) + 0.7 * clamp((p[1] - SHOULDER - 0.105) / 0.03) * Number(z > 0.5),
    lathe: { at: [0, SHOULDER, z], axis: [0, 0, 1], rows: [[0.02, 0.09], [0, 0.112], [0.008, 0.138], [0.03, 0.15], [0.22, 0.141], [0.42, 0.13], [0.445, 0.12], [0.452, 0.1], [0.43, 0.085]], sides: 24 },
  })),
  {
    stuff: 'hard', paint: 'yellow', bone: 'body', pair: true, soft: 0.035, cell: 0.7, worn: (p) => 0.5 * clamp((p[2] - 1.7) / 0.05),
    lumps: [{ at: [0, SHOULDER, 1.58], r: [0.092, 0.118, 0.098], box: 0.05 }, { at: [0, SHOULDER, 1.68], r: [0.075, 0.105, 0.085], box: 0.05 }, { at: [0.07, SHOULDER - 0.02, 1.53], to: [0.15, SHOULDER + 0.01, 1.6], r: 0.047, thin: 0.04 }],
  },
  // And legs; the boots were somebody else's.
  { stuff: 'hard', paint: 'yellow', bone: 'body', pair: true, round: [0, 0, 0.196], worn: scraped, seam: (p) => p[0], lathe: { at: [0, 0.482, 0.196], axis: [0, 1, 0], rows: [[0.02, 0.09], [0, 0.112], [0.008, 0.136], [0.03, 0.146], [0.24, 0.166], [0.31, 0.16], [0.32, 0.1]], sides: 24 } },
  bellows([0, 0.36, 0.196], [0, 1, 0], 0.15, () => 0.118, 3, true),
  { stuff: 'hard', paint: 'yellow', bone: 'body', pair: true, round: [0, 0, 0.196], worn: scraped, seam: (p) => p[0], lathe: { at: [0, 0.1, 0.196], axis: [0, 1, 0], rows: [[0, 0.1], [0.01, 0.122], [0.24, 0.14], [0.275, 0.135], [0.285, 0.11], [0.265, 0.09]], sides: 24 } },
  { stuff: 'rubber', paint: 'black', bone: 'body', pair: true, soft: 0.05, cell: 0.8, seam: (p) => p[1] - 0.045, worn: (p) => 0.4 * clamp((p[0] - 0.24) / 0.04), lumps: [{ at: [0.05, 0.082, 0.196], r: [0.235, 0.08, 0.142], box: 0.07 }, { at: [-0.04, 0.13, 0.196], r: [0.13, 0.08, 0.125], box: 0.06 }, { at: [0, -0.5, 0], r: [2, 0.5, 2], box: 0.01, cut: true, soft: 0.01 }] },
  target('body', [0.158, 0.7, 0.196], [1, 0, 0], 0.082, true),
  screw('body', [0.215, 1.66, 0.2], [1, 0.3, 0.3], true), screw('body', [0.225, 1.1, 0.22], [1, -0.1, 0.2], true), screw('body', [0.14, SHOULDER, 0.62], [1, 0, 0], true), screw('body', [0.132, SHOULDER, 1.2], [1, 0, 0], true), screw('head', [HEAD[0] + 0.2, HEAD[1] + 0.33, 0.12], [0.6, 0.75, 0.3], true),
]
export const DUMMY = figure({ id: 'dummy', cell: 0.066, reach: 2.7, bones: { body: none, head: HEAD }, paints: { yellow: 0xffbd17, black: 0x2b2433, white: 0xfff3dc, steel: 0xb4bfcc }, skins })

/** So far his neck goes at once, in radians: click. */
const CLICK = 0.26
/** `turn` and `cock` of his head as whoever draws him has it. Returns his head as it is drawn. */
export function dummied(s: Sink, body: Frame, turn = 0, cock = 0, live?: Live): Frame {
  const still = at(body, HEAD, turn, 0, cock), sees = live ? regard(live, still, 1.3) : null
  const head = sees ? at(still, none, Math.round(sees.turn / CLICK) * CLICK) : still
  show(s, DUMMY, { body, head })
  return head
}

import { clamp, mul, WORLD, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { blink, regard, type Live } from '../craft/alive'
import { figure, show, type Skin } from '../craft/figure'
import { at } from '../paint'

// Small brown mice in yellow helmets, two metres high: felt, as he is, but sewn by the dozen (places/coast/mice.ts). Paws on the belly, and they look along +x.

const none: V3 = [0, 0, 0]
/** Where the head sits on the body. */
export const NECK: V3 = [0, 1.12, 0]
const h = (x: number, y: number, z: number): V3 => [NECK[0] + x, NECK[1] + y, NECK[2] + z]
type Bone = 'body' | 'head' | 'eyeR' | 'eyeL' | 'lightR' | 'lightL'
type Part = Skin<Bone, 'fur' | 'cream' | 'pink' | 'black' | 'yellow' | 'red' | 'white'>
const DISC: V3 = [0.8, 0.6, 0]
export const TWIN = figure({
  id: 'twin', cell: 0.082, reach: 1.9, bones: { body: none, head: NECK, eyeR: none, eyeL: none, lightR: none, lightL: none },
  paints: { fur: 0xac643a, cream: 0xffe6af, pink: 0xff8374, black: 0x1c1019, yellow: 0xffc21a, red: 0xe5251a, white: 0xfffaea },
  skins: [
    {
      stuff: 'felt', paint: ['fur', 'cream'], bone: 'body', soft: 0.14, patch: (p) => 0.17 + 0.62 * Math.abs(p[2]) + 0.3 * Math.abs(p[1] - 0.58) - p[0], seam: (p) => (p[0] < 0 ? p[2] : 9),
      lumps: [{ at: [0, 0.62, 0], r: [0.42, 0.52, 0.43] }, { at: [0.05, 0.42, 0], r: [0.41, 0.34, 0.43] }, { at: [0, 1, 0], r: [0.26, 0.24, 0.27] }],
    },
    { stuff: 'felt', paint: 'pink', bone: 'body', pair: true, table: 'foot', soft: 0.04, cell: 0.85, seam: (p) => p[1] - 0.05, lumps: [{ at: [0.2, 0.085, 0.25], r: [0.27, 0.085, 0.15] }, ...[-1, 0, 1].map((k) => ({ at: [0.45, 0.085, 0.25 + 0.085 * k] as const, r: [0.09, 0.075, 0.05] as const }))] },
    { stuff: 'felt', paint: 'fur', bone: 'body', pair: true, soft: 0.07, lumps: [{ at: [0.03, 0.95, 0.31], to: [0.2, 0.72, 0.5], r: 0.105, thin: 0.1 }, { at: [0.2, 0.72, 0.5], to: [0.45, 0.72, 0.29], r: 0.1, thin: 0.085 }] },
    { stuff: 'felt', paint: 'pink', bone: 'body', pair: true, soft: 0.03, cell: 0.7, lumps: [{ at: [0.49, 0.72, 0.225], r: [0.095, 0.11, 0.11] }, { at: [0.47, 0.79, 0.21], to: [0.5, 0.88, 0.16], r: 0.05, thin: 0.042 }, ...[-1, 0, 1].map((k) => ({ at: [0.55, 0.735 + 0.055 * k, 0.15] as const, r: [0.045, 0.036, 0.07] as const }))] },
    { stuff: 'felt', paint: 'pink', bone: 'body', table: 'tail', line: { path: (t) => { const u = t * 3; return u < 1 ? [-0.3 - 0.45 * u, 0.2 - 0.05 * Math.sin(u * 3), 0.06 * u] : [-0.75 - 0.27 * Math.sin((u - 1) * 1.1), 0.2 + 0.33 * (u - 1), 0.06 + 0.04 * (u - 1)] }, r: (t) => 0.062 - 0.036 * t, steps: 20, sides: 9 } },
    {
      stuff: 'felt', paint: ['fur', 'cream'], bone: 'head', table: 'head', soft: 0.12, seam: (p) => (p[1] < h(0, 0.3, 0)[1] ? p[2] : 9), patch: (p) => 0.2 * (Math.hypot((p[0] - 0.5) / 0.42, (p[1] - h(0, 0.16, 0)[1]) / 0.29, p[2] / 0.36) - 1),
      lumps: [{ at: h(0.03, 0.38, 0), r: [0.45, 0.41, 0.43] }, { at: h(0.38, 0.2, 0), r: [0.3, 0.19, 0.24] }, { at: h(0.16, 0.18, 0.2), r: [0.28, 0.2, 0.22] }, { at: h(0.16, 0.18, -0.2), r: [0.28, 0.2, 0.22] }, { at: h(-0.17, 1.62, 0), r: [2, 1, 2], box: 0.01, cut: true, turn: [0, 0, 0.12], soft: 0.03 }],
    },
    { stuff: 'hard', paint: 'black', bone: 'head', table: 'head', bead: { at: h(0.672, 0.27, 0), r: [0.09, 0.066, 0.06], out: [1, 0.35, 0] } },
    { stuff: 'yarn', paint: 'black', bone: 'head', table: 'head', near: 2, line: { path: (t) => { const u = t * 2 - 1; return h(0.645 - 0.1 * u * u, 0.115 + 0.05 * u * u, 0.15 * u) }, r: 0.011, steps: 12, sides: 5 } },
    { stuff: 'hard', paint: 'white', bone: 'head', table: 'head', near: 1, sheet: { at: h(0.6, 0.082, 0.02), out: [1, 0, 0.05], outline: [[0, 0.05], [0.04, 0.045], [0.045, -0.03], [0.03, -0.045], [-0.03, -0.045], [-0.045, -0.03], [-0.04, 0.045]], thick: 0.035, bulge: 0.01 } },
    { stuff: 'hard', paint: 'black', bone: 'eyeR', table: 'eye', pair: true, bead: { at: none, r: [0.112, 0.132, 0.085], out: [1, 0, 0] } },
    // The light in them is on the same side of both.
    ...(['lightR', 'lightL'] as const).map((bone): Part => ({ stuff: 'hard', paint: 'white', bone, table: 'eye', near: 1, worn: -0.9, bead: { at: [0.07, 0.05, -0.036], r: [0.034, 0.04, 0.014], out: [1, 0.3, -0.25] } })),
    {
      stuff: 'felt', paint: 'fur', bone: 'head', pair: true, table: 'ear', seam: (p) => Math.hypot(p[1] - h(0, 0.62, 0)[1], p[2] - 0.55) - 0.235,
      sheet: { at: h(-0.1, 0.62, 0.55), out: [0.9, 0.02, 0.42], up: [0, 1, 0.25], outline: Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * Math.PI * 2; return [0.27 * Math.cos(a), 0.29 * Math.sin(a)] as const }), thick: 0.075, bulge: -0.05 },
    },
    { stuff: 'felt', paint: 'pink', bone: 'head', pair: true, table: 'lining', near: 1, sheet: { at: h(-0.052, 0.622, 0.572), out: [0.9, 0.02, 0.42], up: [0, 1, 0.25], outline: Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2; return [0.21 * Math.cos(a), 0.23 * Math.sin(a)] as const }), thick: 0.03, bulge: -0.045 } },
    // The helmet, as his: enamel, a ridge along the top, a brim and the bolt in its red disc.
    { stuff: 'hard', paint: 'yellow', bone: 'head', table: 'helmet', soft: 0.03, worn: (p) => 0.3 * clamp((p[1] - h(0, 0.86, 0)[1]) / 0.05), seam: (p) => Math.abs(p[2]) - 0.06, lumps: [{ at: h(-0.03, 0.54, 0), r: [0.53, 0.4, 0.51] }, { at: h(-0.05, 0.62, 0), r: [0.47, 0.345, 0.055] }, { at: h(0.1, -0.35, 0), r: [2, 0.9, 2], box: 0.01, cut: true, turn: [0, 0, 0.12], soft: 0.02 }] },
    { stuff: 'hard', paint: 'yellow', bone: 'head', table: 'helmet', line: { path: (t) => { const a = t * Math.PI * 2; return h(-0.02 + 0.545 * Math.cos(a), 0.54 + 0.06 * Math.cos(a), 0.515 * Math.sin(a)) }, r: (t) => 0.042 + 0.018 * Math.max(0, Math.cos(t * Math.PI * 2)), steps: 34, closed: true } },
    { stuff: 'hard', paint: 'red', bone: 'head', table: 'badge', near: 1, lathe: { at: h(0.385, 0.765, 0), axis: DISC, rows: [[-0.03, 0.12], [0.018, 0.125], [0.028, 0.11], [0.03, 0.001]], sides: 20 } },
    { stuff: 'hard', paint: 'white', bone: 'head', table: 'badge', near: 1, sheet: { at: h(0.414, 0.787, 0), out: DISC, outline: [[0.022, 0.088], [-0.012, 0.03], [-0.052, -0.012], [-0.008, -0.018], [-0.022, -0.088], [0.014, -0.028], [0.052, 0.014], [0.008, 0.02]], thick: 0.016 } },
  ],
})

/** From whole frames, sized as they are to be: its body, and its head where the neck is. All of them blink at the same time. */
export function twin(s: Sink, body: Frame, neck: Frame, live: Live): void {
  const { gaze: [left, up], turn, nod } = regard(live, neck, 0.35), head = at(neck, none, turn, 0, nod * 0.5), shut = blink(live.now)
  const eye = (k: number): Frame => { const f = at(head, [0.4, 0.33 + 0.02 * up, 0.195 * k - 0.025 * left], -0.46 * k, 0, 0.08); return { ...f, y: mul(f.y, 1 - 0.88 * shut) } }, eyeR = eye(1), eyeL = eye(-1)
  show(s, TWIN, { body, head, eyeR, eyeL, ...(shut < 0.4 && { lightR: eyeR, lightL: eyeL }) })
}
const NOWHERE: Frame = { o: none, x: none, y: none, z: none }
/** One half by itself, its foot in the origin: for those who are too far away to look back. */
export const half = (s: Sink, bone: 'body' | 'head'): void => show(s, TWIN, bone === 'body' ? { body: WORLD } : { body: NOWHERE, head: WORLD, eyeR: at(WORLD, [0.4, 0.33, 0.195], -0.46), eyeL: at(WORLD, [0.4, 0.33, -0.195], 0.46) })

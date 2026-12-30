import type { Frame, Sink, V3 } from '../../../deadwatch/ending/mesh'
import { through } from '../craft/clay'
import { figure, show, type Mien } from '../craft/figure'

// The pigeon: two greys of felt, stuffed too full and sewn up along its belly, with a piece of changeable silk let into its neck: green from here and violet from there. Its feet are
// pipe cleaners. It faces +x and stands in the origin.

const HEAD: V3 = [0.19, 0.745, 0]
const h = (x: number, y: number, z = 0): V3 => [HEAD[0] + x, HEAD[1] + y, z]
/** How far down the silk goes, and how far up. */
const COLLAR = [0.475, 0.655] as const

export const PIGEON = figure({
  id: 'pigeon', cell: 0.045, reach: 1.0,
  bones: { body: [0, 0.36, 0], head: HEAD, wingR: [0, 0, 0], wingL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0] },
  paints: { grey: 0xb3b9cb, green: 0x1f9d76, violet: 0x8a3fb0, slate: 0x8d9ab8, bar: 0x3c3a52, bill: 0xe9c08a, white: 0xf4efe6, foot: 0xf07a62, iris: 0xff9a2e },
  skins: [
    {
      stuff: 'sheen', paint: ['grey', 'green', 'violet'], bone: 'body', soft: 0.12, seam: (p) => (p[1] < 0.5 ? p[2] : 9),
      band: (p) => { const y = p[1] + 0.35 * (p[0] - 0.17) + 0.02 * Math.sin(Math.atan2(p[2], p[0] - 0.17) * 5); return Math.max(COLLAR[0] - y, y - COLLAR[1]) },
      worn: (p) => 0.7 * Math.max(0, 1 - Math.hypot(p[0] - 0.36, p[1] - 0.36, p[2]) / 0.16),
      lumps: [
        { at: [-0.03, 0.35, 0], r: [0.415, 0.285, 0.295], turn: [0, 0, 0.12] }, { at: [0.17, 0.41, 0], r: [0.255, 0.275, 0.265] },
        { at: [0.17, 0.5, 0], to: [0.185, 0.64, 0], r: 0.205, thin: 0.165, soft: 0.1 }, { at: HEAD, r: [0.215, 0.205, 0.2], bone: 'head', soft: 0.07 },
      ],
      rough: (p) => 0.004 * Math.sin(p[0] * 13 + p[1] * 7) * Math.sin(p[2] * 15 - p[1] * 9),
    },
    // Three tail feathers, the end of them dark.
    ...[-1, 0, 1].map((k) => ({
      stuff: 'felt', paint: ['slate', 'bar'], bone: 'body', patch: (p: V3) => p[0] + 0.52,
      sheet: { at: [-0.46, 0.3 - 0.012 * Math.abs(k), 0.075 * k] as const, out: [-0.18, 1, 0.1 * k] as const, up: [-1, -0.2, 0.22 * k] as const, thick: 0.045, bulge: 0.012, outline: [[-0.075, -0.2], [0.075, -0.2], [0.095, 0.08], [0.06, 0.18], [0, 0.2], [-0.06, 0.18], [-0.095, 0.08]] as const },
    } as const)),
    { stuff: 'eye', paint: ['slate', 'iris'], bone: 'head', pair: true, bead: { at: h(0.095, 0.035, 0.148), r: [0.062, 0.07, 0.066], out: [0.5, 0.03, 0.86] } },
    // Of horn, with the two white lumps over it that nobody understands.
    { stuff: 'hard', paint: 'bill', bone: 'head', worn: 0.3, line: { path: through([h(0.17, -0.04), h(0.29, -0.055), h(0.355, -0.1)]), r: (t) => 0.056 - 0.04 * t * t, steps: 8, sides: 12 } },
    { stuff: 'felt', paint: 'white', bone: 'head', pair: true, near: 1, cell: 0.45, lumps: [{ at: h(0.205, 0.012, 0.028), r: [0.048, 0.034, 0.034] }] },
    // A wing, as it hangs from its shoulder: two dark bars across it.
    ...[-0.03, -0.15].map((x) => ({
      stuff: 'felt', paint: 'bar', bone: 'wingR', pair: true, near: 1,
      line: { path: (t: number): V3 => { const y = -0.005 - 0.225 * t, u = x - 0.25 * (y + 0.115); return [u, y, 0.066 + 0.075 * Math.sqrt(Math.max(0.05, 1 - (u / 0.31) ** 2 - ((y + 0.115) / 0.17) ** 2))] }, r: (t: number) => 0.026 * Math.sin((0.12 + 0.76 * t) * Math.PI) ** 0.5, steps: 8, sides: 8 },
    } as const)),
    {
      stuff: 'felt', paint: 'slate', bone: 'wingR', pair: true, table: 'wing', soft: 0.06, cell: 0.85,
      lumps: [{ at: [0, -0.115, 0.07], r: [0.31, 0.17, 0.075] }, { at: [-0.18, -0.12, 0.06], to: [-0.44, -0.1, 0.0], r: 0.09, thin: 0.035 }],
    },
    ...[-0.5, 0, 0.5, Math.PI].map((a) => ({ stuff: 'yarn', paint: 'foot', bone: 'footR', pair: true, line: { path: (t: number): V3 => { const l = t * (a > 1 ? 0.075 : 0.125); return [Math.cos(a) * l, 0.022 + 0.012 * Math.sin(t * Math.PI), Math.sin(a) * l] }, r: 0.02, steps: 4, sides: 7 } } as const)),
    { stuff: 'yarn', paint: 'foot', bone: 'footR', pair: true, line: { path: (t) => [-0.01, 0.02 + 0.13 * t, 0], r: 0.021, steps: 3, sides: 7 } },
  ],
})
export interface Stuffed { body: Frame; head: Frame; wings: readonly [Frame, Frame]; feet: readonly [Frame, Frame]; mien?: Mien }
export const pigeonOf = (s: Sink, { body, head, wings: [wingR, wingL], feet: [footR, footL], mien }: Stuffed): void => show(s, PIGEON, { body, head, wingR, wingL, footR, footL }, mien)

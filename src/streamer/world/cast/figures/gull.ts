import type { Frame, Sink, V3 } from '../../../deadwatch/ending/mesh'
import { through } from '../craft/clay'
import { figure, show, type Mien } from '../craft/figure'

// The gull: porcelain off somebody's mantelpiece, glazed white, its back dipped in grey, its face put on with three strokes of a brush. The head is a piece of its own, hung into the
// neck so that it nods, as such figures do; a corner of the tail, one of the wing and a bit of the crown are chipped, and one sees that it is brown inside. It faces +x; the middle of
// its body is in the origin.

/** Broken off there: metres to the edge of it, less than nothing where it is gone. No edge of it is round. */
const chip = (o: V3, r: number) => ([x, y, z]: V3): number => Math.hypot(x - o[0], y - o[1], z - o[2]) - r * (1 + 0.16 * Math.sin(x * 47 + z * 31) + 0.12 * Math.sin(y * 61 - z * 23))
const TAIL = chip([-1.27, 0.22, 0.18], 0.16), CROWN = chip([-0.285, 0.365, -0.15], 0.175), WING = chip([0.25, 0.03, 0.86], 0.15)
const raw = (at: (p: V3) => number) => ({ band: at, worn: (p: V3) => (at(p) < 0 ? -1 : 0) })
const HEAD: V3 = [0.47, 0.504, 0]
const h = (x: number, y: number, z = 0): V3 => [HEAD[0] + x, HEAD[1] + y, z]
const crown = (p: V3): number => CROWN([p[0] - HEAD[0], p[1] - HEAD[1], p[2]])

export const GULL = figure({
  id: 'gull', cell: 0.066, reach: 1.9,
  bones: { body: [0, 0, 0], head: HEAD, jaw: h(0.36, -0.13), wingR: [0, 0, 0], wingL: [0, 0, 0], footR: [0, 0, 0], footL: [0, 0, 0], loot: [0, 0, 0] },
  paints: { white: 0xfffaf0, grey: 0x93a6bd, raw: 0xa38163, ink: 0x201c28, bill: 0xffb21f, red: 0xe2402c, leg: 0xff8f6a, iris: 0xffe58a, fried: 0xf3bf4a },
  skins: [
    {
      stuff: 'hard', paint: ['white', 'grey', 'raw'], bone: 'body', soft: 0.2, ...raw(TAIL),
      // Dipped: the grey ends where the glaze ran to.
      patch: (p) => 0.235 - p[1] + 0.22 * Math.max(0, p[0] - 0.02) + 0.018 * Math.sin(p[0] * 9) + 0.5 * Math.max(0, -0.86 - p[0]),
      lumps: [
        { at: [-0.05, 0, 0], r: [0.78, 0.41, 0.46], turn: [0, 0, -0.1] }, { at: [0.32, 0.02, 0], r: [0.42, 0.4, 0.41] },
        { at: [0.36, 0.2, 0], to: [0.44, 0.42, 0], r: 0.33, thin: 0.27, soft: 0.14 },
        { at: [-0.86, 0.13, 0], r: [0.46, 0.075, 0.235], turn: [0, 0, -0.2], soft: 0.16 }, { at: [-1.27, 0.22, 0.2], r: [0.14, 0.2, 0.11], cut: true, soft: 0.01 },
      ],
    },
    {
      stuff: 'hard', paint: ['white', 'white', 'raw'], bone: 'head', soft: 0.12, ...raw(crown),
      lumps: [{ at: h(0, 0), r: [0.43, 0.425, 0.415] }, { at: h(0.18, -0.08), r: [0.27, 0.27, 0.31] }, { at: h(-0.3, 0.385, -0.16), r: [0.17, 0.12, 0.15], turn: [0.4, 0.5, 0.6], cut: true, soft: 0.01 }],
    },
    // Its bill has a red spot, and hangs over at the tip.
    { stuff: 'hard', paint: ['bill', 'red'], bone: 'head', patch: (p) => Math.hypot(p[0] - HEAD[0] - 0.74, (p[1] - HEAD[1] + 0.16) * 1.1) - 0.062, line: { path: through([h(0.26, -0.05), h(0.55, -0.055), h(0.8, -0.075), h(0.93, -0.15), h(0.94, -0.25)]), r: (t) => 0.135 - 0.05 * t - 0.075 * t ** 5, steps: 18, sides: 16 } },
    { stuff: 'hard', paint: 'bill', bone: 'jaw', line: { path: through([h(0.24, -0.15), h(0.5, -0.17), h(0.76, -0.185)]), r: (t) => 0.105 - 0.075 * t ** 2, steps: 9, sides: 13 } },
    { stuff: 'dark', paint: 'ink', bone: 'head', pair: true, near: 1, bead: { at: h(0.58, 0.028, 0.075), r: [0.05, 0.016, 0.014], out: [0, 0.8, 0.6] } },
    // It has seen what he has there.
    { stuff: 'eye', paint: ['white', 'iris'], bone: 'head', pair: true, bead: { at: h(0.255, 0.085, 0.235), r: [0.115, 0.135, 0.125], out: [Math.cos(0.72), 0.03, Math.sin(0.72)] } },
    { stuff: 'hard', paint: 'ink', bone: 'head', pair: true, worn: -0.6, line: { path: through([h(0.405, 0.15, 0.135), h(0.37, 0.215, 0.235), h(0.27, 0.255, 0.32)]), r: (t) => 0.034 * Math.sin((0.15 + 0.75 * t) * Math.PI), steps: 9, sides: 8 } },
    // A wing, stretched out along z from where it is fixed: grey, black at its end.
    {
      stuff: 'hard', paint: ['grey', 'ink', 'raw'], bone: 'wingR', pair: true, table: 'wing', soft: 0.12, cell: 0.72, ...raw(WING),
      // Its feathers were scratched in before it was fired.
      seam: (p) => (p[0] < -0.02 ? 0.055 * Math.sin((p[2] + 0.5 * p[0] - 0.1) / 0.055) : 0.055 * Math.max(1, (p[0] + 0.02) * 60)),
      patch: (p) => 1.02 - p[2] - 0.3 * p[0] + 0.02 * Math.sin(p[0] * 21),
      lumps: [
        { at: [0, 0, 0.42], r: [0.36, 0.115, 0.6] }, { at: [-0.15, 0.01, 1.05], r: [0.2, 0.062, 0.46], turn: [-0.42] },
        ...[0, 1, 2, 3].map((i) => ({ at: [-0.18 - i * 0.02, 0, 0.3 + i * 0.22] as const, to: [-0.36 - i * 0.02, -0.01, 0.42 + i * 0.25] as const, r: 0.115, thin: 0.07, soft: 0.14 })),
        { at: [0.28, 0.03, 0.86], r: [0.12, 0.2, 0.11], cut: true, soft: 0.01 },
      ],
    },
    // Somebody's chip, with ketchup.
    { stuff: 'felt', paint: ['fried', 'red'], bone: 'loot', table: 'loot', aside: true, soft: 0.02, cell: 0.6, patch: (p) => 0.36 - p[2] + 0.05 * Math.sin(p[0] * 40), lumps: [{ at: [0, 0, 0], r: [0.075, 0.075, 0.5], box: 0.02, turn: [0.05] }, { at: [0.01, 0.02, 0.46], r: [0.095, 0.09, 0.12] }] },
    // Enamelled wire, and a foot cut out of tin.
    { stuff: 'hard', paint: 'leg', bone: 'footR', pair: true, line: { path: through([[0.02, 0.36, 0], [-0.03, 0.2, 0], [0, 0.02, 0]]), r: (t) => 0.045 + 0.02 * Math.exp(-(((t - 0.5) / 0.12) ** 2)), steps: 9, sides: 9 } },
    { stuff: 'hard', paint: 'leg', bone: 'footR', pair: true, sheet: { at: [0.1, 0.015, 0], out: [0, 1, 0], up: [1, 0, 0], thick: 0.035, outline: [[-0.03, -0.12], [0.03, -0.12], [0.13, 0.12], [0.07, 0.1], [0, 0.17], [-0.07, 0.1], [-0.13, 0.12]] } },
  ],
})

/** Whole frames, wherever they are now; right before left. */
export interface Porcelain { body: Frame; head: Frame; jaw: Frame; wings: readonly [Frame, Frame]; feet: readonly [Frame, Frame]; loot?: Frame; mien?: Mien }
export const gullOf = (s: Sink, { body, head, jaw, wings: [wingR, wingL], feet: [footR, footL], loot, mien }: Porcelain): void => show(s, GULL, { body, head, jaw, wingR, wingL, footR, footL, ...(loot && { loot }) }, mien)

import { hex, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show } from '../craft/figure'

// What Grandma has with her: a rubber ring, something against the sun, wool.

const R = 0.79, THICK = 0.285
/** Blown up as hard as it goes: a seam inside, a valve, eight stripes. It lies flat round the origin. */
const RING = figure({
  id: 'ring', cell: 0.1, reach: 1.2, bones: { ring: [0, 0, 0] }, paints: { white: 0xfff3dc, red: 0xe8344a, valve: 0xfff8ea },
  skins: [
    {
      stuff: 'rubber', paint: ['white', 'red'], bone: 'ring',
      patch: ([x, , z]) => 0.2 * Math.sin(Math.atan2(z, x) * 4 + 0.4), seam: ([x, y, z]) => (Math.hypot(x, z) < R ? y : 9),
      // Where it is glued the skin puckers.
      line: { path: (t) => { const a = t * Math.PI * 2; return [Math.cos(a) * R, 0, Math.sin(a) * R] }, r: (t) => THICK + 0.007 * Math.cos(t * Math.PI * 2 * 26), steps: 72, closed: true, sides: 22 },
    },
    { stuff: 'rubber', paint: 'valve', bone: 'ring', near: 1, lathe: { at: [0.5, 0.262, 0.62], axis: [0.1, 1, 0.1], rows: [[-0.02, 0.05], [0.05, 0.042], [0.055, 0.056], [0.085, 0.056], [0.09, 0.001]], sides: 12 } },
  ],
})
/** Two dark glasses, hung over her own: in the space of her head (granny.ts). */
const SUN = figure({
  id: 'sun', cell: 0.1, reach: 1.2, bones: { head: [0, 0, 0] }, paints: { dark: 0x1a1422 },
  skins: [{ stuff: 'hard', paint: 'dark', bone: 'head', pair: true, lathe: { at: [0.692, 0.02, 0.318], axis: [0.943, 0, 0.333], rows: [[0, 0.236], [0.022, 0.236], [0.034, 0.21], [0.045, 0.12], [0.048, 0.001]], sides: 26 } }],
})
const round = (up: V3, r: V3) => ({ stuff: 'yarn', paint: 'wool', bone: 'ball', wound: true, up, gauge: 0.036, lumps: [{ at: [0, 0, 0], r }] } as const)
/** A ball of wool, as large as a head of cabbage. */
const WOOL = figure({
  id: 'wool', cell: 0.05, reach: 0.4, bones: { ball: [0, 0, 0] }, paints: { wool: 0x0a9b9a },
  skins: [round([0.2, 1, 0.3], [0.23, 0.2, 0.23]), round([1, 0.2, 0.3], [0.19, 0.225, 0.235]), round([-0.3, 0.4, 1], [0.235, 0.225, 0.185])],
})
export const swimRing = (s: Sink, ring: Frame): void => show(s, RING, { ring })
export const sunglasses = (s: Sink, head: Frame): void => show(s, SUN, { head })
export const wool = (s: Sink, ball: Frame, colour?: number): void => show(s, WOOL, { ball }, { paints: [colour === undefined ? undefined : hex(colour)] })

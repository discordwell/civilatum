import { turned, within, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { through } from '../craft/clay'
import { figure, FLAMINGO_EYE, show } from '../craft/figure'
import { lerp, PAINTS, skull, STARE } from './flamingo'

// His swimming ring: a flamingo, of course, with the face of all the others, only this one has air in it. It lies flat round the origin and looks along +x; one metre is the
// radius of his cheese.

const R = 1.388, THICK = 0.318, LARGE = 1.32
const FOOT: V3 = [R - 0.02, 0.05, 0], HEAD: V3 = [R + 0.868, 1.607, 0]
const plastic = { stuff: 'blown', paint: ['pink', 'pale'] } as const
export const FLOAT = figure({
  id: 'float', cell: 0.1, reach: 2.9, bones: { body: [0, 0, 0], neck: FOOT, head: HEAD }, paints: PAINTS,
  face: { at: [HEAD[0] + 0.225 * LARGE, HEAD[1] + 0.095 * LARGE, 0.215 * LARGE], out: 0.8, size: FLAMINGO_EYE * LARGE, tall: 0.142 * LARGE },
  skins: [
    // Where it is glued the skin puckers.
    { ...plastic, bone: 'body', seam: ([x, y, z]) => (Math.hypot(x, z) < R ? y : 9), line: { path: (t) => { const a = t * Math.PI * 2; return [Math.cos(a) * R, 0, Math.sin(a) * R] }, r: (t) => THICK + 0.007 * Math.cos(t * Math.PI * 2 * 24), steps: 60, closed: true, sides: 18 } },
    { ...plastic, bone: 'neck', seam: (q) => q[2], line: { path: through([FOOT, [R + 0.3, 0.32, 0], [R + 0.44, 0.66, 0], [R + 0.3, 1.02, 0], [R + 0.29, 1.34, 0], [R + 0.42, 1.58, 0], [R + 0.72, 1.7, 0]]), r: lerp(0.28, 0.24, 0.19, 0.155, 0.142, 0.158, 0.22), steps: 24, sides: 16 } },
    ...skull(LARGE, HEAD),
    // On each side a wing of three feathers, and a tail.
    ...[0, 1, 2].map((k) => {
      const far = R + 0.17 + k * 0.05, y = 0.27 - k * 0.14, long = [0.6, 0.5, 0.38][k]!, on = (a: number, up: number): V3 => [-Math.sin(a) * far, y + up, Math.cos(a) * far]
      return { ...plastic, bone: 'body', pair: true, soft: 0.06, cell: 0.8, seam: (q: V3) => q[1] - y - 0.12 * (-q[0] - 0.1), lumps: [{ at: on(-0.28 + k * 0.05, -0.03), to: on(-0.28 + long, 0.1), r: 0.125, thin: 0.05 }] } as const
    }),
    { ...plastic, bone: 'body', seam: (q) => q[2], line: { path: through([[-R, 0.08, 0], [-R - 0.3, 0.36, 0], [-R - 0.5, 0.86, 0]]), r: lerp(0.3, 0.17, 0.02), steps: 10, sides: 14 } },
  ],
})
/** `ring`: the middle of it, as large as his cheese is; `air`: 0 to 1; its neck nods by `nod`. */
export function floatOf(s: Sink, ring: Frame, air: number, nod: number, left = 0): void {
  const high = (0.042 + air * 0.276) / THICK, thin = (v: V3, k: number): V3 => [v[0] * k, v[1] * k, v[2] * k]
  const neck = within(ring, turned([FOOT[0], FOOT[1] * air, 0], 0, 0, nod)), up: Frame = { o: neck.o, x: thin(neck.x, air), y: thin(neck.y, air), z: thin(neck.z, air) }
  show(s, FLOAT, { body: { ...ring, y: thin(ring.y, high) }, ...(air < 0.1 ? {} : { neck: up, head: within(up, turned([HEAD[0] - FOOT[0], HEAD[1] - FOOT[1], 0], 0, 0, -nod)) }) }, { ...STARE, seed: 2, gaze: [left, 0] })
}

import { mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
import { figure, show } from '../craft/figure'
import { at } from '../paint'

// The green thing: jelly out of a mould. One sees into it, there are bubbles that never got out, its foot has sagged a little, and it shakes. Two metres each way, no face.

const TOP: V3 = [0, 2, 0]
export const JELLY = figure({
  id: 'jelly', cell: 0.085, reach: 1.8, bones: { foot: [0, 0, 0], top: TOP }, paints: { green: 0x1dc471 },
  skins: [{
    stuff: 'jelly', paint: 'green', bone: 'foot', soft: 0.001,
    lumps: [{ at: [0, 1, 0], r: [1, 1, 1], box: 0.14 }],
    // The mould was a little wider below, and its sides give way in the middle.
    rough: ([x, y, z]) => 0.028 * Math.cos((y - 0.62) * 2.1) * -1 + 0.03 * Math.max(0, y - 0.9) + 0.012 * Math.sin(x * 2.2 + 1) * Math.sin(z * 2.6) * (y > 1.7 ? 1 : 0),
    // Its foot stays where it stands, and its top comes after.
    hold: (p) => { const u = Math.max(0, Math.min(1, p[1] / 2)); return ['foot', 'top', u * u * (3 - 2 * u) * 0.55 + u * 0.45] },
  }],
})
/** Its foot in `f`. `squash` above 0 is flat, below 0 is long; `leans`: how far its top is off, along x and z, in metres, and how far it has turned. */
export function jelly(s: Sink, f: Frame, squash = 0, leans: readonly [number, number, number?] = [0, 0], seed = 0): void {
  const [w, h] = [1 + squash * 0.45, 1 - squash], wide = (g: Frame, k: number): Frame => ({ o: g.o, x: mul(g.x, w * k), y: mul(g.y, h), z: mul(g.z, w * k) })
  show(s, JELLY, { foot: wide(f, 1 + 0.06 * squash), top: wide(at(f, [leans[0], 2 * h, leans[1]], leans[2] ?? 0, leans[1] * 0.3, -leans[0] * 0.3), 1) }, { seed })
}

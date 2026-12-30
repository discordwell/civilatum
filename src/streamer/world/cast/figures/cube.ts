import { clamp, mul, type Frame, type Sink, type V3 } from '../../../deadwatch/ending/mesh'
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
/**
 * How far its top is off, for `jelly`. Its foot goes ahead and the rest comes after, overtakes it as it lands, and swings on for a while. `way`: from where to where it hops, along
 * the map; `u`: how far it is, 0 to 1; `land`: seconds since it came down. `him`: from it to whoever frightens it, for it leans away from him; `shivers`: metres.
 */
export function sways({ way: [gx, gz], u, land, him: [hx, hz], shivers, now, yaw }: { way: readonly [number, number]; u: number; land: number; him: readonly [number, number]; shivers: number; now: number; yaw: number }): [number, number, number] {
  const far = Math.hypot(hx, hz) || 1, long = Math.hypot(gx, gz) || 1, after = Math.max(0, land)
  const lags = (u < 1 ? -0.34 * Math.cos(Math.PI * u) * Math.min(1, u * 5) : 0.4 * Math.exp(-after * 2.7) * Math.cos(after * 12.5)) / long, shy = (-0.26 * clamp((13 - far) / 9)) / far
  const x = gx * lags + hx * shy + Math.sin(now * 71) * shivers * 0.8 + 0.018 * Math.sin(now * 2.3), z = gz * lags + hz * shy + Math.cos(now * 59) * shivers * 0.8 + 0.015 * Math.sin(now * 1.9)
  return [x * Math.cos(yaw) - z * Math.sin(yaw), x * Math.sin(yaw) + z * Math.cos(yaw), 0.06 * lags * long]
}
/** It has gone over and lies there, for so many seconds. */
export const flops = (t: number): [number, number] => [0.3 * Math.exp(-t * 2.4) * Math.sin(t * 13), 0.1 * Math.exp(-t * 2) * Math.sin(t * 9)]
/** Its foot in `f`. `squash` above 0 is flat, below 0 is long; `leans`: how far its top is off, along x and z, in metres, and how far it has turned. */
export function jelly(s: Sink, f: Frame, squash = 0, leans: readonly [number, number, number?] = [0, 0], seed = 0): void {
  const [w, h] = [1 + squash * 0.45, 1 - squash], wide = (g: Frame, k: number): Frame => ({ o: g.o, x: mul(g.x, w * k), y: mul(g.y, h), z: mul(g.z, w * k) })
  show(s, JELLY, { foot: wide(f, 1 + 0.06 * squash), top: wide(at(f, [leans[0], 2 * h, leans[1]], leans[2] ?? 0, leans[1] * 0.3, -leans[0] * 0.3), 1) }, { seed })
}

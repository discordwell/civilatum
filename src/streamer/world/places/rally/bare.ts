// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare, Road } from '../../types'
import { inPond, land, paint, POND } from './land'
import { bankAt, GAP, LAP, stretch, TUNNEL, wideAt } from './line'

const blue = { floor: 'road', tint: [0.243, 0.318, 0.447] } as const
/** A piece of the track for the builder: its line, and how wide it is and how far it leans at each point. */
const piece = (id: string, s0: number, s1: number): Road => {
  const points = stretch(s0, s1)
  const at = points.map((_, i) => s0 + ((s1 < s0 ? s1 + LAP - s0 : s1 - s0) * i) / (points.length - 1))
  return { id, wide: 13, paint: blue, steep: 14, points, wides: at.map(wideAt), banks: at.map((s) => (Math.atan(-bankAt(s)) * 180) / Math.PI) }
}
/** The road in two pieces: it passes under itself. Between them lie the giant cone and the gap (track.ts). */
const roads: readonly Road[] = [piece('rally.after', GAP.to + 24, 480), piece('rally.home', 480, TUNNEL.mouth - 7)]

export const bareRally: Bare = {
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 102, rz: 118, land, paint, roads,
  light: { top: [0.12, 0.42, 0.93], low: [0.7, 0.93, 1] },
  waters: [{ id: 'rally.pond', y: POND.y, inside: (x, z) => inPond(x, z) < 1.02, box: [POND.x - POND.rx - 2, POND.z - POND.rz - 2, POND.x + POND.rx + 2, POND.z + POND.rz + 2] }],
}

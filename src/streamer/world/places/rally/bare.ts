// What the island is here before anything has been set down on it: places/first.ts.
import type { Bare, Road, Weather } from '../../types'
import { dressed, inPond, land, paint, POND } from './land'
import { lane } from './lane'
import { bankAt, GAP, LAP, stretch, TUNNEL, wideAt } from './line'
import { SUN } from './sun'

const blue = { floor: 'road', tint: [0.243, 0.318, 0.447] } as const
/** A piece of the track for the builder: its line, and how wide it is and how far it leans at each point. */
const piece = (id: string, s0: number, s1: number): Road => {
  const points = stretch(s0, s1)
  const at = points.map((_, i) => s0 + ((s1 < s0 ? s1 + LAP - s0 : s1 - s0) * i) / (points.length - 1))
  return { id, wide: 13, paint: blue, steep: 14, points, wides: at.map(wideAt), banks: at.map((s) => (Math.atan(-bankAt(s)) * 180) / Math.PI) }
}
/** The road in two pieces: it passes under itself. Between them lie the giant cone and the gap (track.ts). */
const track: readonly Road[] = [piece('rally.after', GAP.to + 24, 480), piece('rally.home', 480, TUNNEL.mouth - 7)]

/** It is the morning of the race, and has been since. The night's rain is still on the road, and the sun has just come up behind the giant cone and shines through it (sun.ts: the painter sets it
 * lower than one says, draw/light.ts). */
const LIGHT: Partial<Weather> = { top: [0.07, 0.36, 0.86], low: [0.78, 0.94, 1], glow: [1.3, 1.08, 0.8], shade: [0.46, 0.6, 0.96], sun: [SUN[0], SUN[1] / 0.46, SUN[2]], haze: [90, 480], clouds: 0.5, wet: 0.5 }

export const bareRally: Bare = {
  id: 'rally', file: 'cone rally', x: 215, z: 110, rx: 102, rz: 118, land, paint: dressed, roads: [...track, lane], timeless: true, light: LIGHT,
  waters: [{ id: 'rally.pond', y: POND.y, inside: (x, z) => inPond(x, z) < 1.02, box: [POND.x - POND.rx - 2, POND.z - POND.rz - 2, POND.x + POND.rx + 2, POND.z + POND.rz + 2] }],
}
/** What is different about it when it is the game Cone Rally: it is mown, nobody has built the pit lane, and it has the hour of the game. */
export const raced: Partial<Bare> = { paint, roads: track, timeless: undefined, light: { top: [0.12, 0.42, 0.93], low: [0.7, 0.93, 1] } }

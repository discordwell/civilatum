// What the ground of the alp has to know of its paths and its brook (alp/floor.ts): two more numbers for each point of the land, beside whose it is and whether there is a hole.
import type { World } from '../../types'
import { breath } from '../gpu'

/** Steps of a metre, and which step is the edge of a path. Heights are kept in halves of a metre, from so far below 0 on; 0 says there is no water near. */
export const INSIDE = { steps: 24, edge: 64 } as const, LEVEL = { steps: 2, below: 16 } as const

/** `place`: two numbers a point. Out come four: the same two, how far inside of a path it is, and how high the water stands there. */
export function* paths(w: World, place: Uint8Array): Generator<void, Uint8Array, void> {
  const { land: { side, half, cell, y, road }, waters } = w, out = new Uint8Array(side * side * 4), due = breath()
  const row = (j: number): void => {
    for (let i = 0; i < side; i++) {
      const k = j * side + i
      out[k * 4] = place[k * 2]!
      out[k * 4 + 1] = place[k * 2 + 1]!
      out[k * 4 + 2] = Math.max(0, Math.min(255, Math.round(INSIDE.edge - (road?.[k] ?? INSIDE.steps) * INSIDE.steps)))
    }
  }
  for (let j = 0; j < side; j++) {
    row(j)
    if (due()) yield
  }
  const at = (v: number): number => Math.min(side - 1, Math.max(0, Math.round((v + half) / cell)))
  for (const { y: level, box: [x0, z0, x1, z1] = [-half, -half, half, half], inside } of waters) for (let j = at(z0); j <= at(z1); j++) {
    for (let i = at(x0); i <= at(x1); i++) {
      const k = j * side + i
      // A bank that is high over it is dry, and two metres from the shore it is damp still.
      if (y[k]! < level + 2.5 && inside(i * cell - half, j * cell - half)) out[k * 4 + 3] = Math.max(1, Math.min(255, Math.round((level + LEVEL.below) * LEVEL.steps)))
    }
    if (due()) yield
  }
  return out
}

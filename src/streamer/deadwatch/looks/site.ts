// What a place gives the painter (codex.ts) to draw it with: its lamps, what is still in it, what its walls and its floor are
// made of, and what of it moves.
import type { Ghoul } from '../bodies'
import type { Frame } from '../look'
import type { Ground, Point3 } from '../map'
import type { Quads } from './gl'
import type { Parts, Print, RGB } from './kit'

export interface Site {
  ground: Ground
  /** Tubes along x under the ceiling, each of one of the hues; one of them may be about to fail. */
  lamps: readonly (readonly [x: number, z: number, hue: number])[]
  lampY: number
  hues: readonly RGB[]
  fails: number
  /** The light that comes from nowhere, and the far end of a hall. */
  shade: RGB
  haze: RGB
  /** Everything painted or written here. */
  prints: readonly Print[]
  /** GLSL: the surface of a wall (stuff 0) and of the floor (stuff 1). */
  wall: string
  floor: string
  station(q: Quads): void
  air(q: Quads): void
  /** What one plays by here, facing north or south: no word of the HUD lies over it. */
  reads?: { at: Point3; w: number; h: number }
  /** Whatever moves here and is nobody. */
  moving?(b: Parts, f: Frame): void
  /** Draws whoever is not like the others: true if he was one. */
  figure?(b: Parts, g: Ghoul, f: Frame): boolean
  /** Who is in it beside those who are up, and what they are doing. */
  others?(f: Frame): readonly Ghoul[]
}

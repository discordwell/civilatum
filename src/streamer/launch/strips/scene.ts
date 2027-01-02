import { cross, sub, unit, type Frame, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { BuildId } from '../../builds/types'
import type { Loaded } from '../../builds/worldGame'
import { newWheel } from '../../world/ride/state'
import type { Actor, Eye, Look, Shot, Spot, State, Wheel, World } from '../../world/types'

// What one of the seven is doing in his game, as Strip.tsx plays it and shoot.mjs takes it. `i` is which picture it is; between two of them go EVERY ticks.

export const EVERY = 6

export interface Scene {
  /** Which game it is: the finished one is another world. */
  on: BuildId
  at: Spot
  hats: readonly string[]
  /** The hour up there (world/alp/hours.ts). */
  hour?: number
  /** Ticks that go by before the first, for everybody to wake up. */
  warm?: number
  begin?(s: State, w: World): void
  /** What he does in picture `i`, before the world's own tick. */
  tick?(s: State, i: number, w: World, t: number): void
  eye(i: number, s: State, w: World): Eye
  more?(sink: Sink, i: number, s: State, shot: Shot, w: World): void
  /** Draws him, where he is not to be drawn as he always is. */
  him?(sink: Sink, i: number, s: State, shot: Shot, w: World): void
  look?(s: State, i: number): Look | null
  /** Who is there only for this. */
  extra?: readonly Actor<any>[]
  /** A cloud goes up before all of it: where its middle is, from 1, below the picture, to -1, over it. */
  cloud?(i: number): number | null
  /** And shreds of it go by on both sides, as fast as he falls: how far they have got, 0 to 1. */
  rises?(i: number): number
  /** Somebody else has directed it already (steam/Reveal.tsx), and nothing of the above is asked. */
  directed?(w: World, create: Loaded['create']): (i: number) => { s: State; eye: Eye; look?: Look; more?: (sink: Sink) => unknown }
}
export const ticksOf = (scene: Scene, i: number): number => (scene.warm ?? 0) + i * EVERY

/** An eye round a point: degrees from the east towards the south, metres off and up; and the point `x` metres left of the middle. */
export const round = (p: V3, deg: number, far: number, high: number, x: number, up = 0.4, wide = 0.9): Eye => {
  const a = (deg * Math.PI) / 180
  return { at: [p[0] + Math.cos(a) * far, p[1] + high, p[2] + Math.sin(a) * far], aim: [p[0] + Math.sin(a) * x, p[1] + up, p[2] - Math.cos(a) * x], up: [0, 1, 0], wide }
}
/** As wide as it is for each metre of its height. */
const SHAPE = 400 / 294
/** An eye from so many degrees, `high` metres over `p`, that has `p` at `x`, `y` of the picture, from its left and its top, in a picture that is `tall` metres high there. Where a streamer and what is said over him leave it
 * free is from 0.04 to 0.47 across and from 0.13 to 0.73 down: on his turn (directory.css) he is as large as that. */
export const framed = (p: V3, deg: number, high: number, x: number, y: number, tall: number, wide = 0.9, shape = SHAPE): Eye => {
  const far = tall / 2 / Math.tan(wide / 2), a = (deg * Math.PI) / 180, flat = Math.sqrt(Math.max(1, far * far - high * high)), at: V3 = [p[0] + Math.cos(a) * flat, p[1] + high, p[2] + Math.sin(a) * flat]
  const z = unit(sub(at, p)), r = unit(cross([0, 1, 0], z)), up = cross(z, r), [dx, dy] = [(0.5 - x) * tall * shape, (y - 0.5) * tall]
  return { at, aim: [p[0] + r[0] * dx + up[0] * dy, p[1] + r[1] * dx + up[1] * dy, p[2] + r[2] * dx + up[2] * dy], up: [0, 1, 0], wide }
}
/** Upright towards the eye. */
export const lying = ({ at, aim }: Shot): Frame => {
  const z = unit(sub(at, aim)), x = unit(cross([0, 1, 0], z))
  return { o: aim, x, y: cross(z, x), z }
}
/** He stands where he is put, and nobody but him holds him. Where his cheese is whole it stays so. */
export const stands = (s: State, at: V3, yaw: number, more: Partial<ReturnType<typeof newWheel>> = {}): void => {
  s.held = 'strip'
  // (The wheel stays the one he had: a whole one on the alp.)
  const { whole, tab } = s.ride as ReturnType<typeof newWheel>
  s.ride = { ...newWheel({ at, yaw }), v: 0.3, whole, tab, ...more }
}

import type { Carry, Frame, Shot, Sink, State, Top, Wheel, World } from '../../types'

/** What a hat does while it is uppermost. Nobody is told: it does what it looks like. */
export interface Work {
  id: string
  /** Every tick on the wheel; `c` is what he asks of the ride. `me.on` says how hard it is at work now. */
  rides(me: Top, s: State, w: World, r: Wheel, c: Carry): void
  /** He has just squeaked. */
  squeaks?(me: Top, s: State, w: World, r: Wheel): void
  /** It is not the uppermost any more. */
  goes?(me: Top, s: State, w: World): void
  /** What is to be seen of it besides the hat; `top` is where that sits. */
  draws?(sink: Sink, me: Top, s: State, shot: Shot, top: Frame): void
}
/** What the engine or somebody else has said this tick. */
export const now = (s: State, kind: string, weight = 0) => s.moments.find((m) => m.tick === s.tick && m.kind === kind && m.weight >= weight)
/** Quickly there, slowly gone. */
export const eases = (me: Top, on: boolean, up = 0.25, down = 0.05): void => { me.on += ((on ? 1 : 0) - me.on) * (on ? up : down) }

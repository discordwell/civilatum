import type { Eye, Input, Look, Shot, Sink, Site, Spot, State, V3, World } from '../../types'
import type { Rules } from './rules'

/** One thing a pointer can do, as a round. The first one, Delete, is a story of its own (deleting.ts, course.ts). */
export interface Round {
  /** What is new, for the sticker on the title. */
  news: string
  start: Spot
  lay(site: Site): void
  /** Its middle, x and z, and half its size: colour runs from there. Left out, all of the plate. */
  field?: readonly [x: number, z: number, half: number]
  begin(r: Rules): void
  step(r: Rules, s: State, w: World, input: Input): void
  draw?(r: Rules, sink: Sink, s: State, shot: Shot): void
  look?(r: Rules, s: State): Look | null
  eye?(r: Rules, s: State, own: Eye): Eye | null
  /** Where the autopilot goes, and whether it jumps there. */
  bot(r: Rules, s: State): { to: V3; slow?: boolean; jump?: boolean }
}

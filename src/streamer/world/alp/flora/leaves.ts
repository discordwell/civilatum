import type { State, V3 } from '../../types'

// A crown of leaves that moves, as a place hands it to the painter (`Place.crown`, draw/alp/crown.ts): handfuls of leaves, and the wood they grow on, from the roots to the last twig.

/** Numbers to a handful: where it grows; which way, 1 long; how large; metres from the nearest stiff wood; how much it goes along with what gives (`Now.give`, 0 to 1); how open the sky is over it; a number of its own, 0 to 1. */
export const SPRAY = 11
/** Numbers to a corner of the wood: where it is; which way it looks; its paint; how old its bark is, 0 a twig to 1 the trunk (over 1: bare wood; `INSIDE`; 3: honey); metres from the nearest stiff wood, and how much of it gives. */
export const WOOD = 12
/** How old the bark is where there is none, for one looks into the tree there: from the edge of a hole to as deep as it goes. */
export const INSIDE = [1.6, 2.4] as const
export interface Now {
  /** How far the end of the branch that gives has gone. */
  give: V3
  /** Where somebody has come down in it, how many seconds ago, and how hard, 0 to 1. */
  shaken: readonly [x: number, y: number, z: number, ago: number, hard: number]
}
export interface Crown {
  sprays: Float32Array
  /** Three corners for each triangle; `stiff`: so many of these numbers, from the first, are of wood that stands still. */
  wood: { corners: Float32Array; order: Uint32Array; stiff: number }
  now(s: State): Now
}

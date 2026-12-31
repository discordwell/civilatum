import type { State, V3 } from '../../types'

// A crown of leaves that moves, as a place hands it to the painter (`Place.crown`, draw/alp/crown.ts): handfuls of leaves, and the twigs they grow on.

/** Numbers to a handful: where it grows; which way, 1 long; how large; metres from the nearest stiff wood; how much it goes along with what gives (`Now.give`, 0 to 1); how open the sky is over it; a number of its own, 0 to 1. */
export const SPRAY = 11
/** Numbers to a corner of a twig: where it is; which way it looks; how limp it is there, and how much of it gives. */
export const TWIG = 8
export interface Now {
  /** How far the end of the branch that gives has gone. */
  give: V3
  /** Where somebody has come down in it, how many seconds ago, and how hard, 0 to 1. */
  shaken: readonly [x: number, y: number, z: number, ago: number, hard: number]
}
export interface Crown {
  sprays: Float32Array
  twigs: { corners: Float32Array; order: Uint32Array }
  now(s: State): Now
}

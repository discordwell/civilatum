import type { Car, Spot, State, V3 } from '../../types'
import type { Blast } from './blast'
import { LANES } from './lanes'
import { mouth, type Mouth } from './mouth'

// What a round remembers: plain JSON, in the state's `game`.

export const DT = 1 / 60

/** What is going on. In all but the first two nobody is at the wheel. */
export type Scene = 'ready' | 'drive' | 'house' | 'hole' | 'off' | 'flat' | 'dusk' | 'sorry' | 'lands' | 'won'
export interface Rules {
  round: number
  /** The tick of the first key. */
  began: number | null
  /** Ticks he has been driving, until he has won. */
  time: number
  scene: Scene
  since: number
  /** The player has steered. Until then, in the first round, he finds the way by himself as long as W is held. */
  steers: boolean
  /** How often he has driven off the edge since he last steered, and for how many ticks he has clung to it. */
  lost: number
  clings: number
  /** How many green things have fainted, and when the last one did. */
  greens: number
  tada: number
  /** Boxes that no longer stand where they stood. */
  boxes: number
  /** Ticks of the page for which the world goes at a quarter of its speed, and when it last did. */
  slow: number
  burst: number
  /** The wall that is just going off. */
  blast: Blast | null
  /** He has been thrown over HEAVY, and flies to where the green thing stands. */
  sails: boolean
  /** He is on his way down out of the sky. */
  drops: boolean
  /** The last tick the rules have seen: they are asked while the world stands still too. */
  seen: number
  /** How fast he went a tick ago, and for how many he has pushed against something that does not give. */
  fast: number
  stuck: number
  /** Seconds he has been in the water, and out of it again. The shark writes the tick of its last bite. */
  wet: number
  dry: number
  bitten: number
  bites: number
  /** The hole he is in, or was in last. */
  hole: number
  mouth: Mouth
  /** Where he comes down when he has driven off the edge. */
  spot: Spot
  /** The tick at which the SUN went over the edge. */
  dark: number | null
  /** Clouds of dust on sticks. */
  dust: { at: V3; tick: number; size: number }[]
  /** Seconds, for each round he has won. */
  best: Record<string, number>
}
export interface Kept { best: Record<string, number> }

export const begin = (round: number, kept: Kept | undefined): Rules => ({
  round, began: null, time: 0, scene: 'ready', since: 0, steers: round > 0, lost: 0, clings: 0, greens: 0, tada: -999, boxes: 0, slow: 0, burst: -999, blast: null, sails: false, drops: false, seen: -1, fast: 0, stuck: 0, wet: 0, dry: 0, bitten: -999, bites: 0,
  hole: -1, mouth: mouth(), spot: { at: LANES[0]!.at(6, 0), yaw: 0 }, dark: null, dust: [], best: { ...kept?.best },
})

export const carOf = (s: State): Car => s.ride as Car
export function enter(r: Rules, s: State, scene: Scene): void {
  r.scene = scene
  r.since = s.tick
}
/** Broken so that it only goes backwards, he drives the whole of it backwards: which way is ahead for him, and how he goes there. */
export const backwards = (s: State): boolean => s.bugs.includes('reverseOnly')
export function going(s: State): { yaw: number; v: number; ahead: V3; way: 1 | -1 } {
  const c = carOf(s), way = backwards(s) ? -1 : 1
  const yaw = way < 0 ? c.yaw + Math.PI : c.yaw
  return { yaw, v: c.v * way, ahead: [Math.cos(yaw), 0, -Math.sin(yaw)], way }
}

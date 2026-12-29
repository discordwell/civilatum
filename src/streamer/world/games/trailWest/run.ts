import type { Input, V3 } from '../../types'
import type { Round } from './rounds'

// What Trail West remembers while one plays: plain JSON. All times are ticks, 60 a second.

export interface Ox {
  /** He is the so-manieth to get on; 1 is Greg. */
  no: number
  /** `pulls`: in front of the wagon. `waits`: at the bank or in the river. `leaps`: on his way. `rides`: in the tower.
   * `dry`: left behind, and looks after you. `bridge`: he has taken the bridge. */
  where: 'pulls' | 'waits' | 'leaps' | 'rides' | 'dry' | 'bridge'
  at: V3
  yaw: number
  /** Ticks he has been doing that; where he leapt from, facing which way, and for how long he flies. */
  t: number
  from: V3
  turn: number
  long: number
  /** What he leaps for: the top of the tower, the ground, his place before the wagon. */
  goal: 'top' | 'dry' | 'yoke' | 'bridge'
  /** In the tower: how far he leans against the one below him, how far he is squashed, and how fast both go. */
  bend: number
  bendV: number
  press: number
  pressV: number
  /** In the river: how far along he stands, and how many metres to the right of the middle. */
  d: number
  u: number
}

export interface Peg {
  /** Which of the names is his. */
  who: number
  where: 'roof' | 'swims' | 'west'
  /** Across the roof: -1 hangs out on the left, 1 on the right. Up is over the canvas. */
  z: number
  h: number
  v: number
  /** Ticks until he has understood which side. */
  slow: number
  to: number
  /** Swimming ahead of the others: how far along, and how many metres to the right. */
  d: number
  u: number
  /** How many fish he has on his head, and how long he will be wet. */
  fish: number
  wet: number
}

export interface Wave {
  d: number
  /** The bank it comes from: -1 the left one. */
  side: 1 | -1
  /** How far to the right of the middle it is; null: it has not begun. */
  u: number | null
  /** It has reached the wagon. */
  hit: boolean
}
export interface Rock { d: number; u: number; hit: number }

/** The wagon on the river. */
export interface Float {
  d: number
  u: number
  /** Where it came into the water beside that, in metres: it makes up for it by and by. */
  off: [x: number, z: number]
  /** Along, and thrown sideways. */
  v: number
  w: number
  /** How far it leans to the right, and how fast. */
  a: number
  b: number
  /** Up and down on its waves; and how high it hops. */
  y: number
  yv: number
  h: number
  hv: number
  crouch: number
  /** Ticks since it began to go round, and which way; null: it does not. */
  round: { t: number; way: 1 | -1 } | null
  /** Ticks left without a wave. */
  calm: number
  waves: Wave[]
  rocks: Rock[]
}

export type Now =
  /** On its wheels. */
  | 'road'
  /** Greg looks at the water, and at you. */
  | 'looks'
  /** He leaps, and sits, and they wait for W. */
  | 'sits'
  | 'floats'
  /** Everybody gets down again. */
  | 'beach'
  /** On the grey plate. */
  | 'west'

export type Goods = 'piano' | 'barrels' | 'anvil'
export interface Splash { tick: number; at: V3; big: number }

export interface Run {
  level: number
  /** He has made them lean once, on the water. */
  leans?: boolean
  /** The keys as he holds them; the engine gets others (road.ts pulled). */
  key: Required<Input>
  /** What is new this time (rounds.ts). */
  round: Round
  now: Now
  /** Ticks since that began. */
  t: number
  oxen: Ox[]
  /** Which of them ride, from the roof up; and which pull, the first in front. */
  tower: number[]
  team: number[]
  pegs: Peg[]
  /** How far they have moved up for whoever sits on the roof: 0 to 1. */
  room: number
  /** The footbridge: how high its planks hang over the water, once he is near enough to be measured; for how many oxen; and the tick at which he was through. */
  bridge: { high: number; n: number; done: number } | null
  /** Ticks since the last one was called, or since one can read that he should call (0: not yet); and whether W has been up since he knows. */
  called: number
  fresh: boolean
  /** For how many ticks one has been able to read that W goes. */
  told: number
  /** One of the pegs hangs in mid air for so many ticks more: his line is bad. */
  buffers: { who: number; left: number } | null
  /** How far the team has gone round, in metres of their steps; how high they are in a hop, and how fast. */
  gait: number
  hop: number
  hopV: number
  /** Ticks the jump key is still held for the wagon, after Greg has jumped. */
  late: number
  /** Ticks without a key, and since the first W (0: not yet). */
  idle: number
  off: number
  /** Ticks he has pushed and not moved. */
  stuck: number
  /** When he squeaked on the road, and the tick at which Greg turned round to have a look at who does that. */
  squeaks: number[]
  heard: number
  /** Ticks since he began to move. */
  first: number
  /** What Greg has seen: which daisy, since when; and which are eaten. */
  flower: { i: number; t: number; eats: number } | null
  eaten: number[]
  fuel: number
  /** Which loose things have flown out of his way, and the tick of the first (0: none yet). */
  kicked: number[]
  crash: number
  /** What he bought: since when, how far it has slid to the right, how many of it there are, and how often he has sold the last one. */
  goods: { what: Goods; tick: number; z: number; v: number; n: number; more: number } | null
  /** The pile has toppled: when, and how many of them roll there. */
  spilt?: { tick: number; n: number }
  /** Hours of the day, 0 to 12; then it is night. */
  hour: number
  float: Float
  /** The river lies behind him. */
  across: boolean
  /** How often it went round. */
  rounds: number
  splashes: Splash[]
  /** The most that ever rode at once, this time and ever. */
  most: number
  best: number
  /** The line there is now, and when it was begun; and what is to be said after it. */
  line: { text: string; tick: number } | null
  next: string[]
  /** Lines that have been said and are not said again. */
  said: string[]
  /** The list at the end, and when each line of it comes. */
  list: { text: string; tick: number }[]
  done: boolean
}

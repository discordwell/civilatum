import type { Floor } from '../types'

// Every number that decides how the cheese feels. Metres (the radius of the cheese), seconds, radians; `ride.check.ts`
// prints what comes out of them against the table of WORLD.md.

export const DT = 1 / 60
export const G = 14.5

/** What the sliders of the park move, each 1 as it is meant. They live in the state, so that a run stays the same. */
export interface Feel {
  /** How fast he trots. */
  speed: number
  /** How long everything takes: getting going, stopping, leaning over. */
  weight: number
  /** How easily it goes over, and how restless it is. */
  wobble: number
  /** How sharply it turns for its lean. */
  turn: number
  jump: number
  /** How far back the camera is. */
  camera: number
}
export const FEEL: Feel = { speed: 1, weight: 1, wobble: 1, turn: 1, jump: 1, camera: 1 }

export const WHEEL = {
  /** Half its width; what stands nearer than this beside it is touched. */
  half: 0.42,
  /** The highest kerb it rolls up, and how fast it is lifted when one comes from the side. */
  climb: 0.38,
  lift: 3,
  /** It is let down this much in a tick before it counts as in the air. */
  stick: 0.02,
}

export const DRIVE = {
  /** On the flat: the push of the first step, the speed at which he pushes no more, and his fastest backwards. */
  push: 8.4,
  top: 8.4,
  /** So many times as fast on the wheel they give him in the pit. */
  hot: 1.32,
  back: 3,
  /** Rolling back down something steep. */
  backMost: 11,
  brake: 6.2,
  /** And on a map with an edge, on whatever slope (ride/onward.ts). */
  firm: 8.4,
  /** Hands off: he trots to a stop, and stands still on anything flatter than `holds`. */
  coast: 2,
  holds: 0.3,
  /** How much of its weight pulls it down a slope, and up one holds it back. */
  down: 0.8,
  up: 0.56,
  /** The steeper it is, the more: from 28 degrees on up to all of it. */
  steep: 1.05,
  /** Faster than he can trot, the air slows it by this much a second. */
  drag: 0.58,
  max: 18,
  crouched: 0.8,
  /** Flat down on it, faster than he trots: so much less wind. And back on it after a fall with W held: so much more push, for so many ticks. */
  tucked: 0.45,
  eager: 2.4,
  soon: 80,
  /** In the air he can push only up to this speed, so that nobody is stuck in front of something. */
  air: 2.6,
}

/** Four numbers at 0, 4, 8 and 14 m/s, and straight lines between. */
export type ByV = readonly [number, number, number, number]

export const LEAN = {
  /** The lean at which it starts to go over by itself. */
  edge: [0.46, 0.64, 0.78, 0.88] as ByV,
  /** How strongly he rights it below that. */
  right: [13, 14, 16, 21] as ByV,
  /** A key's pull, as a part of the most he can right: above 1 a held key goes over in the end, below it never does. */
  pull: [0.8, 1.08, 1.05, 1.01] as ByV,
  damp: 6,
  /** Past the edge: how fast it goes, and how much more the other key does there. */
  tip: 5.2,
  slow: 0.17,
  fast: 0.66,
  rescue: 2.6,
  /** How much more strongly he rights it when no key is held. */
  upright: 8,
  /** Letting go saves him up to so many times the edge. */
  alone: 1.35,
  /** On its side; and the part of the edge from which on he is in trouble, and to which he has to come back. */
  down: 1.22,
  trouble: 0.9,
  saved: 0.55,
  /** His weight takes so long to get across. */
  shift: 0.05,
  /** A slope across, for each metre it rises in one. */
  cross: 7.5,
  /** Standing it wobbles, for the eye; it never goes over from it. */
  unrest: [1.6, 0.5, 0.17, 0.07] as ByV,
}

export const TURN = {
  /** Its lean turns it this much more than the books say, and standing about as if it went this fast. */
  gain: 1.15,
  slow: 2.9,
  /** The hand turns the nose at once, before the lean is there: so fast, radians a second, for all of it, at 0, 4, 8 and 14 m/s; the lean takes over, and this goes with it, until it has leant so far the way of the hand
   * (radians, for all of the hand); so much of it stays: tight at a walk, and at full speed the lean alone. */
  nose: [2.8, 1.8, 1.35, 1.2] as ByV,
  gives: 0.34,
  stays: [0.7, 0.2, 0, 0] as ByV,
  /** A little is less than a little to a thumb: 8 pixels aside of 58 shall be felt. And from this much on it is all hand, and no more of the lean it had. */
  fine: 0.85,
  sure: 0.12,
  /** With the hand let go, or taken back, it goes straight on sooner than it is upright: so one rolls where one looked when one let go. */
  after: 0.25,
  /** On the spot, radians a second, at 0, 4, 8 and 14 m/s. */
  most: [3.4, 2.4, 1.9, 1.9] as ByV,
  air: 0.7,
  /** With W held before a slope steeper than this, metres up for one along, he turns along it, so fast. */
  steep: 0.6,
  round: 1.7,
  /** With no key held, on a narrow way, he finds its middle. */
  middle: 1.6,
}

/** Across him, in m/s: how much of it leans him over at most, and what he stands against before the rest carries him along, and how much of it. */
export const WIND = { leans: 18, holds: 9, shoves: 0.22 }

export const JUMP = {
  /** Seconds to crouch all the way; and how high tapped, held, and what the thunk makes of it, in metres. */
  charge: 0.5,
  tap: 0.5,
  held: 1.6,
  thunk: 2.7 / 1.6,
  /** So much of his weight on the way up, round the top (slower than `near` up and `hangs` down, m/s), and down again, until he falls at `till`: from there on
   * nothing pulls him harder than anything else, or a jump off something high would squash him. */
  rise: 0.95,
  light: 0.55,
  near: 1.6,
  hangs: 0.8,
  sink: 2.1,
  till: 9,
  /** The thunk throws him on as well, as long as he is not faster than `most`. */
  kick: 1.6,
  most: 14,
  /** Seconds before and after the thunk that count, but together never more than this part of a turn, or at speed everybody would hit it by luck. Space
   * let go too early waits for it; a tap hardly. */
  early: 0.17,
  late: 0.15,
  round: 0.34,
  tapped: 0.08,
  /** So long after an edge a jump still counts. */
  grace: 0.16,
}

/** Letting go of Space where a slope begins to rise pushes him on instead of up: m/s, and how hollow the ground has to be. */
export const PUMP = { by: 1.9, hollow: 0.2 }

export const LAND = {
  /** Just short of a deck its edge still catches him, so far below it. */
  lip: 0.6,
  /** What it does to the lean it lands with, and what a landing at 10 m/s adds to it. */
  calm: 0.75,
  jolt: 1.6,
  /** Nobody goes over so soon after a landing or a bump. */
  help: 20,
  /** Ticks before he touches down in which letting go of Space still counts. */
  late: 8,
  /** Harder than this and they part. */
  hard: 16,
  /** With this much air under him he sees it coming and lets go, in metres. */
  deep: 9,
  /** Steeper down than this, metres for a metre, a landing gives him so many m/s; flat it takes such a part of them. */
  slope: 0.09,
  gives: 0.7,
  costs: 0.13,
}

/** Standing up out of a bend: from which part of the edge on, how many m/s for all of it, and up to which speed. */
export const BEND = { from: 0.22, gives: 4, most: 13 }

/** A late save: how near it has to have been, for how many ticks he and everybody holds his breath, how slow that is; and how it throws him on, m/s. */
export const SAVE = { close: 0.3, breath: 11, slow: 0.38, kick: 2.6, most: 13 }

/** One good move after another: at most so many of them count, each for so many seconds. All of them together: so much less wind, and that much more, m/s, up to which a move throws him on. */
export const FLOW = { most: 4, stays: 3, glides: 0.5, lifts: 3 }

/** The cheese kicked round in the air: seconds it takes; how many he must have left when he presses, and when he only taps; from which part on it counts as round; what
 * each is worth, m/s, and up to which speed; and landed across, what it does to his lean, in edges, and how much of his speed is left. */
export const TWIRL = { takes: 0.42, sure: 0.5, dares: 0.27, nearly: 0.86, gives: 2, most: 14, trips: 1.04, keeps: 0.72 }

/** For somebody new: until so many saves, then less and less until twice as many. How much slower it goes over then, and how much harder he may run into something. */
export const KIND = { saves: 5, slower: 0.3, bonk: 1.8 }

/** A hard landing: harder than this (m/s) everything stands nearly still for so many ticks. */
export const BLINK = { from: 7, least: 4, more: 2, rate: 0.08 }

/** From how many m/s² to the side on it slips over the ground, and how many more are all of it. */
export const SKID = { from: 8.5, over: 7 }

export const WALL = {
  /** Head on, harder than this he flies off it. */
  bonk: 7.2,
  back: 0.32,
  /** Radians a second it is turned along a wall. */
  along: 7,
}

export const SEA = {
  /** How deep it swims, in radii: the cheese a log; and with the ring round it. */
  draft: 1.05,
  ring: 0.72,
  /** And with a duck on his head. */
  duck: 0.5,
  /** His fastest, on the log and in the ring. */
  log: 3,
  boat: 5,
  /** Who pedals on and does nothing else sets the log rolling under him: after so many seconds it throws him. How hard it rocks then, and
   * how soon it is quiet again when he lets go. */
  rolls: 2.8,
  rocks: 21,
  calms: 0.7,
  /** Seconds under water before the ring blows itself up, and how long that takes. */
  under: 0.6,
  blow: 0.45,
  /** In less water than this the ring flies off. */
  off: 0.55,
  /** Hands off, in the ring: the way home, in m/s. */
  home: 1.5,
  /** W and nothing else: land nearer than this turns his nose to it, so fast (radians a second), if it is not more than so far round. */
  near: 12,
  turns: 0.7,
  back: 2,
  /** Over the edge of the world: how fast it carries him out. */
  spills: 4,
  /** At a cliff he pushes so long, and flies so far above it. */
  push: 0.7,
  over: 2,
  /** What swims and is no longer than this, half of it, is a boat: he lands in the middle of it. */
  deck: 4,
}

/** How a floor holds, brakes and shakes: grip 0 to 1, drag 0 to 1 of his top speed, shake at 8 m/s. */
export const FLOOR: Record<Floor, { grip: number; drag: number; shake: number }> = {
  plate: { grip: 1, drag: 0, shake: 0 },
  grass: { grip: 1, drag: 0.08, shake: 0.3 },
  dirt: { grip: 1, drag: 0.03, shake: 0.3 },
  sand: { grip: 0.75, drag: 0.4, shake: 0.2 },
  mud: { grip: 0.5, drag: 0.38, shake: 0.2 },
  road: { grip: 1, drag: 0, shake: 0 },
  stone: { grip: 1, drag: 0.05, shake: 2.6 },
  wood: { grip: 1, drag: 0, shake: 0.4 },
  metal: { grip: 0.85, drag: 0, shake: 0.1 },
  card: { grip: 1, drag: 0, shake: 0.1 },
  paper: { grip: 0.9, drag: 0, shake: 0 },
  cloth: { grip: 1, drag: 0.1, shake: 0 },
  rubber: { grip: 1, drag: 0, shake: 0 },
  ice: { grip: 0.08, drag: 0, shake: 0 },
  glass: { grip: 0.35, drag: 0, shake: 0 },
  wet: { grip: 1, drag: 0, shake: 0 },
  cloud: { grip: 0.7, drag: 0.2, shake: 0 },
  snow: { grip: 0.7, drag: 0.1, shake: 0.12 },
}

/** What he weighs in a jump of his own, going up or down at `vy` m/s: it is quicker down than up, and for a moment at the top he hangs. */
export const jumpWeighs = (vy: number): number => (vy >= JUMP.near ? JUMP.rise : vy > -JUMP.hangs ? JUMP.light : vy > -JUMP.till ? JUMP.sink : 1)

export const clamp = (x: number, lo = 0, hi = 1): number => (x < lo ? lo : x > hi ? hi : x)
export const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a))
/** After `dt` seconds, for something that goes there: it sets out softly, arrives softly and does not go past. Where it is then, and how fast. */
export function follows(at: number, v: number, to: number, fast: number, dt: number): [number, number] {
  const off = at - to, pulls = v + fast * off, rests = Math.exp(-fast * dt)
  return [to + (off + pulls * dt) * rests, (v - fast * pulls * dt) * rests]
}
const STEPS = [0, 4, 8, 14] as const
export function byV(f: ByV, v: number): number {
  const a = Math.abs(v)
  if (a >= 14) return f[3]
  const i = a < 4 ? 0 : a < 8 ? 1 : 2
  const u = (a - STEPS[i]!) / (STEPS[i + 1]! - STEPS[i]!)
  return f[i]! + (f[i + 1]! - f[i]!) * u
}

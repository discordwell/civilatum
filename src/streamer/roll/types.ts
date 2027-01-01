import type { Frame, V3 } from '../deadwatch/ending/mesh'
import type { Shape } from './shape'

// Everything the parts of Big Cheese tell each other. Several people build on these at once, so a field changes only when
// everybody who reads it agrees. Which files belong together:
//   the rules           engine, state, things, fall, course, shape, tuning, bot, people, roll.check
//   the Heap            heap/ (a file a section), toys, shaders, paint
//   the mouse, the eye  pose, mouse, head, rider, cheese, effects, camera, ink, and in a fall arcs, clear, tumble, catch
//   the bugs            faults and flock in the rules; what they draw: glitches, litter, glitcheye, strokes, squeak
//   round the game      menu, view, hints, title, pause, said, words, places, foresee, letters, sound, music, and builds/
//   the page            part, feel
//   everybody           types, math, model, and bugs: a line a bug, changed by whoever builds it
// The rules write State and nobody else does. The others read it and draw or play what it says.
// Lengths are metres (the cheese's radius), times seconds, a tick is 1/60 s, angles radians.
//   x  along the way, from the foot     z  across it, + is outwards, towards us     y  up

/** `test` is MOUSE GAME (1), `beta` the lower half of the Heap, `full` all of it. */
export type CourseId = 'test' | 'beta' | 'full'
export type SectionId = 'grey' | 'plate' | 'trail' | 'road' | 'ramps' | 'family' | 'storm' | 'tower'

/** The bugs, by the names the project gives them (builds/bugs.ts). bugs.ts here says which can be switched on. */
export type Bug =
  | 'cubeWheel' | 'cheeseShrinks'
  | 'mouseMissing' | 'mouseWalks' | 'mouseGiant'
  | 'cannotFall' | 'tipsAlone'
  | 'jumpGone' | 'moonJump'
  | 'flamingos' | 'carLoose'
  | 'controlsFlip' | 'cameraInside'
  | 'squeakLoop'
  | 'oldBuildOpens' | 'pauseSoftlock'

/** One tick of hands: W/S and A/D as -1 to 1, Space held. */
export interface Input { drive?: number; lean?: number; jump?: boolean }

/** What the owner's hands decide: a number or a switch each, in the state so that a run plays the same again. */
export interface Feel {
  /** Top speed on the flat, m/s. */
  speed: number
  /** How heavy it starts and stops: twice takes twice as long. */
  weight: number
  /** Seconds a wobble warns, from the first orange tick to the fall. */
  warn: number
  /** How hard A and D pull. */
  pull: number
  /** Seconds to a full crouch. */
  crouch: number
  /** How high a full jump goes, in metres. */
  jump: number
  /** It rolls by itself and S brakes; off, W is held. */
  rolls: boolean
  /** Metres of picture from top to bottom while he rides. */
  size: number
  /** What a drop and the well cost, as a share of the plan's metres. */
  cost: number
  /** The wheel cranks the music; off, it plays at its own pace. */
  crank: boolean
}

// ---- the course: data, the same for every run ----

export type ThingKind =
  // he can touch these
  | 'bar' | 'canvas' | 'cone' | 'car' | 'rail' | 'suitcase' | 'wagon' | 'gust' | 'board' | 'button' | 'flag' | 'cube'
  // these are only there, and some of them do something
  | 'chalk' | 'ox' | 'ducks' | 'grandma' | 'dog' | 'cloud'
  // jumpGone lays it over every gap and up everything one has to jump (planks.ts); glitches.ts draws it
  | 'plank'

/** Something standing at its place. The rules let it act, and the picture draws the same list. */
export interface Thing {
  kind: ThingKind
  /** Where it begins, and how much of the way it takes. */
  x: number
  long: number
  /** Its middle across the way, and half its width. */
  z: number
  wide: number
  /**
   * Its top, [metres from x, metres over the way] from one end to the other: a wheel lands on it and rolls over it, and
   * what stands up in front of a wheel by more than T.climb stops it. Without a top there is nothing to stand on.
   */
  tops?: readonly (readonly [number, number])[]
  /** It has a roof, [metres over the way, metres from x]: whoever jumps under it hits his helmet. */
  roof?: readonly [high: number, long: number]
  /** A gust: how hard it pushes, 1 when left out (T.gust.push). */
  hard?: number
  /** Which of several: 'door', 'ladder', 'sign' or 'surf' of the tower's boards. */
  look?: string
}

/** One stretch of the way: `wide` is half of it. With a kerb nobody rolls off its edge. */
export interface Section { id: SectionId; from: number; to: number; wide: number; kerb: boolean }
/** Tilted boards. `by` 1 is steep; + tips him outwards. */
/** `soft`: here nobody goes over, however he leans, nor for a few metres after it. */
export interface Tilt { from: number; to: number; by: number; soft?: true }
export interface Gap {
  from: number
  to: number
  /** This far under its edge he counts as lost. */
  deep: number
  fall: FallKind
}
export interface Course {
  id: CourseId
  shape: Shape
  /** Reaching this is the goal, and here the way ends. */
  goal: number
  long: number
  /** Beyond this the Heap stands in the grey of the test course, not built yet. */
  built: number
  sections: readonly Section[]
  /** The height of the way, [x, y]: straight from point to point. Two at one x are a step. */
  floor: readonly (readonly [number, number])[]
  /** Steps in it that a wheel cannot roll up, [x, top]. */
  steps: readonly (readonly [number, number])[]
  tilts: readonly Tilt[]
  gaps: readonly Gap[]
  things: readonly Thing[]
}

// ---- a fall ----

/** `up` is no fall: the canvas throws him up the well. It uses the same arcs and is not counted. */
export type FallKind = 'slip' | 'drop' | 'well' | 'up'
/** What he comes down on, which throws him up again. */
export type Catcher =
  | 'floor' | 'ox' | 'tyres' | 'spring' | 'mattress' | 'umbrella' | 'grandma'
  | 'junk' // over the inner edge, on every section
  | 'void' // the test course: out of the world, and in again from above
  | 'car' | 'canvas'

/** A place in the Heap's own space: the angle round it (it goes on growing with the turns), metres from its axis, height. */
export type Spot = readonly [turn: number, out: number, up: number]
/** From one place to another; `rise` is how far its middle lies over the straight line, `bow` how far outside it (arcs.ts writes both). */
export interface Arc { t0: number; t1: number; from: Spot; to: Spot; rise: number; bow?: number }

/** Worked out whole as it begins (fall.ts). All its times are seconds from there. */
export interface Fall {
  kind: FallKind
  by: Catcher
  /** Where he went, and where he goes on: known at once, so the eye can be there. */
  from: number
  to: number
  side: 1 | -1
  time: number
  last: number
  /** He hangs in the air until `hang`, meets what catches him at `hit`, sits on the way at `seat`, and the cheese rolls in
   * under him at `scoop`. */
  hang: number
  hit: number
  /** It has thrown him off again; from `hit` until then he is in it (arcs.ts writes this). */
  leaves: number
  seat: number
  scoop: number
  /** Metres from where he went to where he goes on, and to the lowest place on the way. */
  drop: number
  deep: number
  mouse: Arc[]
  wheel: Arc[]
  /** The cheese lands on his helmet first: that is where the dents come from. */
  onHead: boolean
}

// ---- a run ----

/**
 * What happened, for the ear, the words on the picture and the stream. `weight` 5 is a clip, 1 is only to be heard;
 * `x` and `power` (0 to 1) say where and how hard.
 */
export interface Moment { tick: number; kind: MomentKind; weight: number; x: number; power: number }
export type MomentKind =
  | 'thunk' | 'fall' | 'save' | 'goal'
  | 'cocked' // he is crouched as deep as he can: a jump goes no farther
  | 'land' | 'bonk' | 'boing' | 'honk' | 'splash' | 'cone' | 'case' | 'gust' | 'rail' | 'up'
  // the bugs', all of weight 1 (bugs of State.odd):
  | 'pop' // cheeseShrinks: it has its size again
  | 'quake' // mouseGiant comes down
  | 'flop' // cannotFall: flat on its face, the one side or the other; and the green cube when he touches it
  | 'timber' // tipsAlone: it keels over; and `land` as it lies there
  | 'nope' // jumpGone: Space came up, and he holds up the sign
  | 'moon' // moonJump: off he goes
  | 'squeak' // a flamingo is hit
  | 'whip' // controlsFlip: the picture rolls over, or back
  | 'swell' // cameraInside: the cheese swells over the picture, or shrinks back
  | 'nudge' // mouseWalks: the cheese has caught up with him

/** What this run has done to a thing of the course: it stands at the same place in State.things as in Course.things. */
export interface Live {
  /** Not there: the seed left the cone out, it flew away, the suitcase has not come yet. */
  gone: boolean
  /** The tick the wheel last touched it; -1000 is never. */
  hit: number
  /** Where it has got to from its place, how far it has turned, and how fast all that goes on. */
  x: number
  y: number
  z: number
  a: number
  vx: number
  vy: number
  vz: number
  va: number
}

/** What the bugs do to a run (faults.ts writes it, glitches.ts and hints read it). Without them all of it stays as it began. */
export interface Odd {
  /** cannotFall: which way the flat wheel lies, how fast it goes round, and for how many seconds it has lain. */
  way: number
  whirl: number
  flat: number
  /** tipsAlone: seconds it has stood; seconds since it began to keel over, null while it does not; to which side. */
  stood: number
  faint: number | null
  side: 1 | -1
  /** jumpGone: the tick Space last came up for nothing, and whether that was not the first time. */
  nope: number
  told: boolean
  /** moonJump: he is up there, until he lands; from what height; and how far the wheel is turned out of its place till then. */
  moon: boolean
  from: number
  twist: number
  /** controlsFlip, cameraInside: whether it is on, and since which tick. */
  over: { on: boolean; tick: number }
  inside: { on: boolean; tick: number }
  /** carLoose: the tick it comes again. */
  next: number
  /** flamingos: what has become of each of the flock (flock.ts says where they stand), and how many sit on his helmet. */
  flock: Live[]
  birds: number
}

export interface State {
  course: CourseId
  seed: number
  dice: number
  bugs: Bug[]
  feel: Feel
  tick: number
  /** Seconds for the suitcases, which run slower in a slower climb (things.ts). */
  clock: number
  /** While a menu is up the run stands still, its ticks too; the menu has a clock of its own. `refused` is its age when a button
   * last did nothing (menu.ts writes it). */
  menu: { kind: 'title' | 'pause' | 'oldBuild'; age: number; pick: number; refused?: number } | null
  /** The tick a key woke him at the title (menu.ts writes it). */
  woke: number

  // the wheel
  x: number
  z: number
  height: number
  speed: number
  vy: number
  /** Axle angle; 0 has the missing wedge underneath. */
  angle: number
  /** 1, but while cheeseShrinks is on. */
  radius: number
  /** What carries him: a place in Course.things, or -1 for the way itself. In the air it is what he left. */
  on: number

  // the balance: lean -1 or 1 is a fall
  lean: number
  omega: number
  peril: boolean
  /** The lean key still down as he got up from a fall: until it comes up, or for T.stale seconds, it cannot tip him. */
  stale: -1 | 0 | 1

  // the jump
  charge: number
  /** Seconds off the ground, 0 on it. */
  air: number
  jumping: boolean
  boost: boolean
  /** Space came up a little before the thunk: the jump waits for it. */
  wait: { charge: number; left: number } | null
  /** The tick Space last came up. */
  letGo: number

  // the mouse
  /** 0 looks up the way, 1 has turned round to brake. */
  turn: number
  gait: number
  dents: number
  /** A cone on his helmet. */
  hat: boolean
  /** He is off his wheel and walks, 0 to 1; and then the wheel is here. */
  walking: number
  loose: { x: number; z: number; height: number; angle: number; speed: number } | null
  /** Seconds with no key held: he rolls out within one or two, and stands. */
  still: number

  // what the course does
  things: Live[]
  gust: { tick: number; side: 1 | -1 } | null
  jury: { tick: number; marks: [number, number, number] } | null
  /** carLoose: the old car, driving about. Its x is where on the way it is, y how high it jumps. */
  car: Live | null
  odd: Odd

  // falls
  fall: Fall | null
  falls: { tick: number; kind: FallKind; by: Catcher; from: number; to: number; drop: number; deep: number }[]
  /** Misses at each gap of the course. */
  misses: number[]

  // what the stream wants to know
  best: number
  goal: boolean
  goalTick: number | null
  /** The tick the button went down under the cheese. */
  pressed: number | null
  saves: number
  thunkJumps: number
  moments: Moment[]

  // the ticks things last happened, for the picture
  landed: number
  /** Something stopped him. */
  stopped: number
  thud: number
  launch: number
  save: number
  reset: number
}

// ---- the picture ----

/** What a surface is made of: the last number of a corner. */
export { STUFF } from '../world/types'

/** What the page tells the picture. */
export interface Look {
  /** The button is lit: this climb can finish the game. */
  lit?: boolean
  /** Reduced motion: the eye cuts and does not ease. */
  calm?: boolean
  /** How high the picture stands on the page, in CSS pixels: a small one never opens far. */
  px?: number
  /** What lies over a corner of it, your face: 0 to 1 of its width and height, from its top left (view.tsx writes it). */
  face?: { x: number; y: number; w: number; h: number }
}

/** What the eye sees this frame (camera.ts), handed to both shaders as uniforms by paint.ts. */
export interface Shot {
  vp: Float32Array
  /** Points towards whoever looks. */
  eye: V3
  /** The lens that has taken it: where it is, what is in the middle, which way is up, and its angle from top to bottom (lens.ts writes it). */
  lens?: { at: V3; aim: V3; up: V3; wide: number }
  /** What it looks at, mostly the mouse's feet: there the mist begins. */
  aim: V3
  /** Metres of picture from top to bottom, where he is. */
  size: number
  /** Where along the way it looks, in a fall not where he is; and how much heap/picture.ts may fit the sets there into it: 1, and
   * 0 while a fall has its own view (camera.ts writes both). */
  where: number
  fit: number
  /** 0 to 1: how far it has drawn back until the whole Heap is in the picture (camera.ts). */
  far: number
  /** How far the picture is rolled over, an angle (controlsFlip). It is in vp already; the sky has to follow. */
  roll: number
  /** 0 to 1: the eye is in the cheese (cameraInside); how dark the sky is (moonJump). */
  inside: number
  night: number
  /** Where the hub of the wheel is in the picture, 0 to 1 from its left and from its foot, and how far it has turned. */
  hub: readonly [number, number, number]
}

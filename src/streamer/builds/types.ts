// The data shapes of the Roblox game's builds. A build is a configuration of one driving engine, a bug is a named
// switch, the drive state is plain JSON, and a playtest ends in one report: the only thing the stream simulation reads.
import type { Quat, Vec3 } from './math'
import type { ChaseView } from './picture'

/** The project's tier, 0 (an empty baseplate) to 6 (the release). The economy's build points pick it. */
export type Tier = 0 | 1 | 2 | 3 | 4 | 5 | 6

/** One build per tier. */
export type BuildId = 'baseplate' | 'carGame' | 'coneRally' | 'flipLot' | 'trailWest' | 'lastExitBeta' | 'lastExit'

/** A feature, in the harness's terms: what a terminal builds, what holds bugs, what a playtest stamps. */
export type FeatureId =
  | 'car'
  | 'track'
  | 'blockyWorld'
  | 'ramps'
  | 'tricks'
  | 'family'
  | 'longRoad'
  | 'supplies'
  | 'packing'
  | 'storm'
  | 'damage'
  | 'weather'
  | 'dashboard'
  | 'voices'
  | 'menus'

/** His screen's departments (research/timeline.md). "Island" builds the highway, which is its own small joke. */
export type Department = 'Cars' | 'Main' | 'Graphics' | 'Island' | 'Functionality'

export interface FeatureDef {
  id: FeatureId
  name: string
  department: Department
  /** Build points it is worth; the 15 add up to 10,000. */
  points: number
  /** The tier whose build first has it. Every later build keeps it. */
  tier: Tier
}

export type BugId =
  // car
  | 'fallThrough'
  | 'wheelsOff'
  | 'hornStuck'
  | 'steerInverted'
  | 'cameraStuck'
  | 'reverseOnly'
  | 'hugeCar'
  // track and blockyWorld
  | 'gatesShuffled'
  | 'iceRoad'
  | 'treeTrampoline'
  | 'timerHours'
  | 'cloudsFall'
  // ramps and tricks
  | 'bounceDoubles'
  | 'gravityQuits'
  | 'spinForever'
  | 'scoreNegative'
  | 'everythingKickflip'
  | 'landingExplodes'
  // family, longRoad, supplies
  | 'familyCubes'
  | 'grandmaRoof'
  | 'fuelBackwards'
  | 'dogDriving'
  | 'stopEverySecond'
  | 'riverFloor'
  // packing, storm, damage
  | 'cargoYeet'
  | 'fogWall'
  | 'familyInTrunk'
  | 'stormAhead'
  | 'rainUp'
  | 'tapeBall'
  // dashboard, voices, menus, weather
  | 'headlightsOff'
  | 'voiceLoop'
  | 'pauseSoftlock'
  | 'nightNeverEnds'

export type Severity =
  /** Stops the build's goal, so the playtest cannot stamp anything while it shows. */
  | 'blocker'
  /** Costs score or distance, and hurts the release if it ships. */
  | 'major'
  /** Funny and harmless. Chat likes these most. */
  | 'cosmetic'

export interface BugDef {
  id: BugId
  /** What the found-bugs list and the fix ticket say. */
  name: string
  feature: FeatureId
  /** Harness terms: tests can find logic bugs; only playing finds feel bugs. */
  kind: 'feel' | 'logic'
  severity: Severity
  /** 0..1, how big a stream moment one sighting is; 0.8 and up is a weight-4 gag. */
  fun: number
  /** Lower-case stems that name the bug when said aloud or typed ("horn", "honk"). */
  words: readonly string[]
  /** What chat posts when it shows; the stream picks one with its own dice. */
  chat: readonly string[]
  /** What the engine does when the switch is on, in one line. */
  shows: string
}

export type WorldKind = 'baseplate' | 'lot' | 'highway'

export type Goal =
  /** Nothing to do (the empty baseplate): the playtest runs out its time. */
  | { kind: 'none' }
  /** Drive into the flag. */
  | { kind: 'reach'; z: number }
  /** One lap through the gates in order. */
  | { kind: 'lap' }
  | { kind: 'score'; target: number }
  /** Arrive at the nth stop. */
  | { kind: 'stops'; count: number }
  | { kind: 'distance'; target: number }

export type CarModel = 'none' | 'box' | 'coupe' | 'stunt' | 'wagon'

/** How a build looks: pure data, read only by the scene builder and the HUD. Colours are 0..1 RGB. */
export interface Look {
  skyTop: Vec3
  skyHorizon: Vec3
  fogNear: number
  fogFar: number
  sun: Vec3
  /** Box edge darkness: 0.5 draws strong grid lines on everything, 1 none. */
  edge: number
  /** 0 untextured blocks; 1 colour variation and props; 2 particles, weather and lights. */
  detail: 0 | 1 | 2
  /** Ground colours: open ground, the paved or dirt road, and the shoulder. */
  grass: Vec3
  road: Vec3
  car: CarModel
  carColor: Vec3
  /** 'prairie' and 'ash' pick the highway's palette and props. */
  biome: 'grid' | 'lot' | 'prairie' | 'ash'
}

export interface CarTuning {
  /** m/s */
  topSpeed: number
  /** m/s^2 */
  accel: number
  brake: number
  /** rad/s at full steer */
  turnRate: number
  /** 0..1; the share of sideways speed lost each second */
  grip: number
  /** rad/s^2 of air control */
  airTurn: number
  /** Share of the landing speed kept as a bounce. */
  bounce: number
}

export interface BuildConfig {
  id: BuildId
  tier: Tier
  /** The Roblox window's title while it runs. */
  title: string
  /** One line under the title: what you do. */
  tagline: string
  world: WorldKind
  look: Look
  /** Everything this build has: the features of its own tier and of every tier below. */
  features: readonly FeatureId[]
  goal: Goal
  /** The playtest's cap in seconds of driving (packing and the title screen do not count). */
  seconds: number
  car: CarTuning
}

/** One 1/60 s tick of player input. Keys, a replay or the bot all make this. */
export interface DriveInput {
  /** -1..1, on the ground. */
  throttle: number
  /** -1..1, positive is right, on the ground. */
  steer: number
  /** -1..1, in the air: forward flip / back flip. The keys send it with the throttle. */
  pitch: number
  /** -1..1, in the air: spin the car round, positive to the right. The keys send it with the steering. */
  spin: number
  horn: boolean
  /** The packing minute only. */
  pack: PackCommand | null
  /** A stop card's answer: the first or the second choice. */
  choice: 0 | 1 | null
  /** Toggles the pause menu (Last Exit 1.0's menus). */
  pause: boolean
  /** "Press Enter" on the title screen. */
  start: boolean
  /**
   * The window the picture is drawn in, and what lies over it there, in its CSS pixels; null for the verifiers' 590x400
   * with nothing over it (picture.ts PICTURE). Left out, the last one stands.
   */
  screen?: Screen | null
}
/** A rectangle over the picture: its top left, width and height, in pixels. */
export interface Cover {
  x: number
  y: number
  w: number
  h: number
}
/** The window a playtest is drawn in: its size, and what hides the picture in it. */
export interface Screen {
  w: number
  h: number
  /** The desk's facecam and the HUD's opaque panels (its gauges, the family row, toasts): nothing under them shows. */
  covers: readonly Cover[]
}
export type PackCommand = 'left' | 'right' | 'up' | 'down' | 'rotate' | 'place' | 'next' | 'done'

export const NO_INPUT: DriveInput = {
  throttle: 0,
  steer: 0,
  pitch: 0,
  spin: 0,
  horn: false,
  pack: null,
  choice: null,
  pause: false,
  start: false,
}

export interface Car {
  pos: Vec3
  vel: Vec3
  rot: Quat
  /** Angular velocity, world frame, rad/s. */
  spin: Vec3
  /** Heading on the ground, radians about +y; 0 faces +z. */
  yaw: number
  /** How fast the heading turns on the ground, rad/s; the chase camera swings round the car with it. */
  yawRate: number
  /** The car touched something solid last tick (a wreck, a pole, the bus, a fallen cloud). */
  against: boolean
  grounded: boolean
  /** Seconds left of a crash tumble; the car respawns when it ends. */
  wrecked: number
  /** Rotation in the current jump, local axes, radians: what a landing scores. */
  air: { pitch: number; roll: number; yaw: number; time: number }
  /**
   * The way each air control has been held since the car was last on its wheels (-1, 0 or 1). W and S also drive and
   * A and D also steer, so a key held over a ramp is driving, not a trick: it turns the car only once let go and
   * pressed again in the air.
   */
  held: { pitch: number; spin: number }
  wheelsOn: boolean
  /** Doors knocked off, 0..4. */
  partsLost: number
  bounces: number
  /** landingExplodes: seconds left of the car being in pieces. */
  burst: number
  /** tapeBall: bands of tape wrapped round the car. */
  tape: number
}

/** A loose box in the world: a detached wheel, thrown cargo, a knocked cone, a door. */
export interface Loose {
  kind: 'wheel' | 'cargo' | 'debris' | 'part'
  pos: Vec3
  vel: Vec3
  rot: Quat
  spin: Vec3
  size: Vec3
  color: Vec3
}

export interface Ramp {
  /** Centre of the footprint. */
  x: number
  z: number
  /** Ground height under the ramp's foot. */
  y: number
  width: number
  length: number
  /** Height of the lip above the foot. */
  height: number
  /** The way the ramp faces, radians about +y. */
  yaw: number
}

export type PropKind = 'cone' | 'flag' | 'tree' | 'wreck' | 'rock' | 'sign' | 'bus' | 'pole' | 'mesa' | 'post' | 'cloud'

export interface Prop {
  kind: PropKind
  pos: Vec3
  yaw: number
  /** Solid props stop the car; others are knocked over. */
  solid: boolean
  hit: boolean
}

/** A gate arch (the lot) or a checkpoint banner (the highway). Passed in order. */
export interface Gate {
  x: number
  z: number
  y: number
  yaw: number
  width: number
}

/** A cloud: decoration, until cloudsFall drops it onto the course. */
export interface Cloud {
  pos: Vec3
  size: Vec3
  /** Falling speed; 0 while it floats. */
  vy: number
  state: 'sky' | 'falling' | 'down'
}

export interface CargoDef {
  id: string
  name: string
  w: number
  h: number
  color: Vec3
  /** What packing it gives the drive. */
  gives: 'fuel' | 'repair' | 'snacks' | 'family' | 'junk' | 'person'
  /** What the packing panel says when it goes in. */
  quip?: string
}
export interface Placed {
  id: string
  x: number
  y: number
  w: number
  h: number
}
export interface Packing {
  cols: number
  rows: number
  /** Items still on the driveway, in order. */
  queue: string[]
  placed: Placed[]
  cursor: { x: number; y: number; rotated: boolean }
  secondsLeft: number
}

export type PassengerName = 'Dad' | 'Mom' | 'Kid' | 'Grandma' | 'Dog'

export interface Passenger {
  name: PassengerName
  color: Vec3
  seat: number
  /** Thrown out or left behind; drawn where they were lost. */
  out: boolean
  /** familyInTrunk: packed as cargo, not in a seat. */
  inTrunk: boolean
  pos: Vec3
}

/** A stop's choice card. */
export interface CardDef {
  id: string
  /** The landmark the stop is at. */
  place: string
  text: string
  choices: readonly [CardChoice, CardChoice]
}
export interface CardChoice {
  label: string
  /** Changes to supplies, 0..1 scales, and seconds lost waiting. */
  fuel?: number
  snacks?: number
  morale?: number
  wait?: number
  /**
   * Metres the storm comes on while you stop for this. A stop that froze the car for seconds while the storm came on
   * read as a car that would not go, and a player who backed out of it met the storm (verify-builds2-w3e-r1).
   */
  storm?: number
  damage?: number
  /** A dog joins the family. */
  dog?: boolean
  /** What the toast says after picking it. */
  result: string
}
export interface OpenCard {
  card: string
  /** The tick it opened: a card that pauses the game stops t, so its patience counts ticks. */
  openedTick: number
  /** The stop index it belongs to. */
  stop: number
  /** stopEverySecond: how many times it has come back. */
  reopened: number
}

/** A family member's line, shown as a subtitle. */
export interface VoiceLine {
  who: PassengerName
  line: string
  t: number
}

/** A stream moment, weighted 1..5 as in design/harness.md section 13. */
export type Moment =
  | { kind: 'gag'; t: number; bug: BugId; weight: number }
  | { kind: 'filed'; t: number; bug: BugId; weight: number }
  | { kind: 'falseReport'; t: number; weight: number }
  | { kind: 'trick'; t: number; name: string; points: number; weight: number }
  | { kind: 'crash'; t: number; weight: number }
  | { kind: 'goal'; t: number; weight: number }
  | { kind: 'nearMiss'; t: number; weight: number }
  | { kind: 'emptyBaseplate'; t: number; weight: number }

/** A line the HUD shows for a moment. */
export interface Toast {
  t: number
  text: string
  /** Bugs this line gives away ("GATE 3/3" after one gate): each is on screen while the line is. */
  bugs?: readonly BugId[]
  /** A landed trick: Flip Lot shows it big in the middle instead of as a toast. */
  trick?: { name: string; points: number }
}

/** One bug's visibility in this playtest. */
export interface Seen {
  /** The first time it was on screen. */
  first: number
  /** On screen while t <= until; an event that stays readable (a toast, a fall) sets it ahead. */
  until: number
  /** The tick it was last on screen. While the game is paused its clock stands still, and this says what still shows. */
  tick: number
  /** Separate times it showed: a stuck horn is one, a car that falls through the floor three times is three. */
  episodes: number
  /** Where it showed last, for "right there". */
  at: Vec3
}

export type Phase = 'title' | 'pack' | 'drive' | 'over'
/**
 * Why a drive ended: its cap, its goal, an empty tank, the storm, Esc, or a bug already filed that holds the car for
 * good (stopEverySecond's card back again, pauseSoftlock's lock: engine closeWhenDone).
 */
export type EndReason = 'time' | 'goal' | 'fuel' | 'storm' | 'quit' | 'held'

/** How far a drive got toward its goal, in the goal's own unit: metres, gates, points or stops. */
export interface GoalProgress {
  have: number
  need: number
}

export interface DriveState {
  build: BuildId
  /** Bugs switched on for this playtest: only ones whose feature this build has. */
  bugs: BugId[]
  seed: number
  rng: number
  tick: number
  /** Seconds since the playtest started, pauses excluded. */
  t: number
  phase: Phase
  /** t when driving began, after the title screen and packing. */
  driveStart: number
  /** The tick driving began: pauses stop t but not ticks, and the cap counts both so a playtest always ends. */
  driveStartTick: number
  paused: boolean
  /** pauseSoftlock: the car will not move again. */
  softlocked: boolean
  car: Car
  /** The chase camera as the picture draws it (picture.ts): engine state, so the count sees what the picture shows. */
  view: ChaseView
  /** The window the picture is drawn in and what lies over it (DriveInput.screen): the count reckons in it. */
  screen: Screen
  /**
   * Until when each bug that is the way the car moves (it reverses, slides, floats) last showed in the car's motion.
   * Each counts as on screen on the ticks the picture has the car (screen.ts).
   */
  onCar: Partial<Record<BugId, number>>
  loose: Loose[]
  ramps: Ramp[]
  props: Prop[]
  gates: Gate[]
  /** Next gate wanted, gates passed this lap, laps done, the lap's start time. */
  lap: { next: number; passed: number; laps: number; startT: number; best: number | null }
  clouds: Cloud[]
  /** Where a bot steers on the lot and the plate (the highway bot follows the road). */
  route: Vec3[]
  packing: Packing | null
  family: Passenger[]
  /** 0..1 each. Fuel only matters with supplies; morale is the family's mood. */
  fuel: number
  snacks: number
  morale: number
  /** The storm front's z, and which way it moves. */
  storm: { z: number; dir: 1 | -1 }
  /**
   * Seconds the player has driven with no throttle key down, not held by a stop or a wreck: a driver who stops draws
   * the storm on (run.ts storm).
   */
  idle: number
  /** z of each stop along the road, and how many the car has reached. */
  stops: { at: number[]; cards: string[]; reached: number }
  card: OpenCard | null
  /** Seconds the car must wait at a stop after a slow choice. */
  waitLeft: number
  /** Repairs packed (tape and tools) and when the next one lands. */
  repairs: number
  repairAt: number | null
  /** 0 day .. 1 night. */
  night: number
  /** The headlights are on (the dashboard feature turns them on at dusk). */
  lights: boolean
  /** 0 clear .. 1 pouring. */
  rain: number
  voice: VoiceLine | null
  nextVoice: number
  score: number
  combo: number
  /** Where the car started; the camera stays here when cameraStuck is on. */
  spawn: { pos: Vec3; yaw: number }
  /** Last ground spot the car was upright on, for respawns. */
  safe: { pos: Vec3; yaw: number }
  safeAt: number
  startZ: number
  lastNearMiss: number
  hornOn: boolean
  /** When the horn last started sounding: its bubble's blink starts lit, so the first HONK shows the tick it does. */
  hornAt: number
  /** Runtime bits that only bug switches use. */
  glitch: {
    /** spinForever: yaw rate the car keeps after landing. */
    spin: number
    /** gravityQuits: set by the first landed trick. */
    noGravity: boolean
    /** fallThrough: when the floor first stops existing. */
    floorGoneAt: number
    cargoGone: boolean
    /** Seconds the player has held a control that the bug breaks. */
    held: number
    /** cloudsFall: when the next cloud drops. */
    nextCloud: number
    /** stopEverySecond: when the answered card opens again, and how many times it has. */
    cardAgain: { at: number; n: number } | null
    /** gatesShuffled: a gate counted out of order, so the counter has been wrong since. */
    gatesWrong: boolean
    /** treeTrampoline: the car is in the air because a tree threw it there. */
    launched: boolean
    /** fallThrough: the car fell out of the world and is dropping back in from the sky. */
    fromSky: boolean
  }
  /** Lightning, sparks and other one-frame flashes. */
  flash: number
  /** Splash: the car is in the river. */
  wet: boolean
  /** falls: respawns after the car fell off the edge of the map (respawns counts every respawn). */
  stats: { distance: number; topSpeed: number; airtime: number; tricks: number; crashes: number; respawns: number; falls: number }
  seen: Partial<Record<BugId, Seen>>
  /** Bugs the player reported in time, in the order reported. */
  found: BugId[]
  /** Bugs filed before this playtest began (PlaytestInput known): nothing to find there. */
  known: BugId[]
  moments: Moment[]
  /** HUD toasts, newest last. */
  toasts: Toast[]
  goalReached: boolean
  /** Seconds of driving when the goal was reached. */
  goalAt: number | null
  /** The features the goal stamped, fixed when it was reached: a bug that shows after it takes no stamp away. */
  kept: FeatureId[] | null
  /**
   * The build's features a clean goal stamps now, by the simulation's rule (complete, unstamped, nothing filed on them):
   * the Roblox window keeps it up to date while the drive runs (BuildView stampable). Every feature of the build when
   * no project stands behind the drive (the builds page). The clock's words at the goal are true of it (core
   * goalStamps).
   */
  stampable: FeatureId[]
  /**
   * The drive will end itself on this tick: 'goal', the goal reached with nothing left to find; 'held', a bug already
   * filed holds the car for good (`bug`). Null while it runs on.
   */
  closing: { tick: number; why: 'goal' | 'held'; bug: BugId | null } | null
  endReason: EndReason | null
}

/** What the simulation hands a playtest: which build, with which bugs switched on. */
export interface PlaytestInput {
  tier: Tier
  seed: number
  /** Every bug still unfixed (hidden or known). Bugs of features this build lacks are ignored. */
  bugs: readonly BugId[]
  /** Those already filed (known): with every other one found too, the drive ends itself after its goal. */
  known?: readonly BugId[]
  /** What a clean goal stamps now (DriveState stampable); left out, every feature of the build. */
  stampable?: readonly FeatureId[]
}

/** What a playtest hands the simulation when it ends. */
export interface PlaytestReport {
  tier: Tier
  build: BuildId
  seed: number
  /** Seconds of driving. */
  seconds: number
  endReason: EndReason
  /** The filed bug that held the car, when that ended it ('held'). */
  heldBy: BugId | null
  goalReached: boolean
  /** Seconds of driving when it reached its goal. */
  goalSec: number | null
  /**
   * Features this playtest stamps (core goalStamps): the goal was met, none of the feature's bugs showed before it or
   * was filed after it, and the feature was stampable.
   */
  stamped: FeatureId[]
  /** How far it got: metres from home on the highway, as its HUD counts them, and metres driven elsewhere. */
  distance: number
  /** How far toward the goal, in the goal's unit (hudText.ts goalProgress). */
  progress: GoalProgress
  score: number
  stats: DriveState['stats']
  /** Every bug that was switched on: how often it showed, and whether the player reported it in time. */
  bugs: { id: BugId; sightings: number; found: boolean }[]
  moments: Moment[]
}

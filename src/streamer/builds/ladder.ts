import type { PlaceId } from '../world/types'
import type { BuildConfig, BuildId, CarBuild, CarConfig, CarTuning, FeatureDef, FeatureId, Look, MouseBuild, MouseConfig, Tier } from './types'

// The ladder: nine tiers, nine builds. In the first five playable ones the mouse drives a car; then he has a new idea,
// deletes them all, and in the last three he stands on a cheese.
// (user, 2026-12-27) "let's make the final game like that; we can keep the car games as a prototype just like how the
// oregon trail-esque version is the first prototype"

export interface TierDef {
  tier: Tier
  build: BuildId
  /** Build points at which the project reaches this tier (the economy's thresholds). */
  points: number
  /** The build's name, as the Roblox window's title says it. */
  title: string
}

export const TIERS: readonly TierDef[] = [
  { tier: 0, build: 'baseplate', points: 0, title: 'Baseplate' },
  { tier: 1, build: 'trailWest', points: 300, title: 'Trail West' },
  { tier: 2, build: 'carGame', points: 700, title: 'CAR GAME (1)' },
  { tier: 3, build: 'coneRally', points: 1200, title: 'Cone Rally' },
  { tier: 4, build: 'flipLot', points: 2000, title: 'Flip Lot' },
  { tier: 5, build: 'lastExit', points: 3000, title: 'Last Exit' },
  { tier: 6, build: 'mouseGame', points: 4700, title: 'MOUSE GAME (1)' },
  { tier: 7, build: 'bigCheeseBeta', points: 7200, title: 'Big Cheese (beta)' },
  // Big Cheese 1.0 arrives with the last point, so a run ends in playtests of a nearly finished game, and that is meant:
  // "honestly if you move towards playtests when your game is actually getting good THIS IS TOTALLY FINE AND GOOD
  // EMERGENT GAMEPLAY" (user, 2026-12-20). The measure is the share of the run those last days take: "maybe if it's
  // like 3/8 days that's too much, but 3/15 feels absolutely fine" (user, 2026-12-20).
  { tier: 8, build: 'bigCheese', points: 10000, title: 'Big Cheese 1.0' },
]

/**
 * What each build runs on: 'world', the game of its name on the open world's engine (world/games/index.ts), or 'old', what it
 * has been until that game is there: the driving engine or the climb. To swap a game, change its word.
 */
export const ENGINE: Record<BuildId, 'old' | 'world'> = {
  alp: 'world',
  baseplate: 'old',
  trailWest: 'world',
  carGame: 'world',
  coneRally: 'world',
  flipLot: 'world',
  lastExit: 'world',
  mouseGame: 'world',
  bigCheeseBeta: 'world',
  bigCheese: 'world',
}
export const onWorld = (tier: Tier): boolean => ENGINE[tierDef(tier).build] === 'world'

/** The finished game: another world, after the last of the ladder. It is no step of that: nothing is built towards it. */
const ALP: TierDef = { tier: 9, build: 'alp', points: Infinity, title: 'Big Cheese' }
export const tierDef = (tier: Tier): TierDef => (tier === ALP.tier ? ALP : TIERS[tier]!)

/**
 * THE SWITCH: which game he goes on with once his game is out (sim/afterwards.ts). 'bigCheese' is 1.0 on the island, until the alp can be played;
 * then this word is 'alp', and that is all. A run that has gone on already comes over with his hats, and begins where that map begins.
 */
export const FINISHED = 'bigCheese' as 'bigCheese' | 'alp'
export const FINISHED_TIER: Tier = FINISHED === 'alp' ? ALP.tier : 8

/** The order in which the island gets its colours, one place more with every feature tested. */
export const ISLAND: readonly PlaceId[] = ['plate', 'trail', 'rally', 'coast', 'flips', 'exit', 'heap']

/** The tier a project with this many build points has reached. */
export function tierAt(points: number): Tier {
  let t: Tier = 0
  for (const d of TIERS) if (points >= d.points) t = d.tier
  return t
}

/** The game's 16 features. Points add up to 10,000. */
export const FEATURES: Record<FeatureId, FeatureDef> = {
  wagon: { id: 'wagon', name: 'The Wagon Trail', department: 'Graphics', points: 300, tier: 1 },
  car: { id: 'car', name: 'Car', department: 'Cars', points: 400, tier: 2 },
  track: { id: 'track', name: 'Track and Checkpoints', department: 'Main', points: 500, tier: 3 },
  ramps: { id: 'ramps', name: 'Ramps', department: 'Island', points: 400, tier: 4 },
  tricks: { id: 'tricks', name: 'Air Tricks', department: 'Functionality', points: 400, tier: 4 },
  family: { id: 'family', name: 'The Family', department: 'Graphics', points: 300, tier: 5 },
  packing: { id: 'packing', name: 'Packing', department: 'Functionality', points: 400, tier: 5 },
  storm: { id: 'storm', name: 'The Storm', department: 'Island', points: 300, tier: 5 },
  // Nobody told the car guys that the car game is over.
  wheel: { id: 'wheel', name: 'The Cheese', department: 'Cars', points: 900, tier: 6 },
  mouse: { id: 'mouse', name: 'The Mouse', department: 'Graphics', points: 800, tier: 6 },
  balance: { id: 'balance', name: 'Balance', department: 'Functionality', points: 800, tier: 7 },
  jump: { id: 'jump', name: 'Jumping', department: 'Functionality', points: 800, tier: 7 },
  heap: { id: 'heap', name: 'The Heap', department: 'Island', points: 900, tier: 7 },
  camera: { id: 'camera', name: 'Camera', department: 'Main', points: 800, tier: 8 },
  sound: { id: 'sound', name: 'Music and Squeaks', department: 'Main', points: 1000, tier: 8 },
  menus: { id: 'menus', name: 'Title and Menus', department: 'Main', points: 1000, tier: 8 },
}

export const FEATURE_IDS = Object.keys(FEATURES) as FeatureId[]

/** The tier of the first cheese. When it arrives the car prototypes are deleted, with their bugs and their stamps. */
export const PIVOT: Tier = 6

/** What the car prototypes were made of, deleted at the pivot, and what the published game is made of. */
export const CAR_FEATURES = FEATURE_IDS.filter((f) => FEATURES[f].tier < PIVOT)
export const MOUSE_FEATURES = FEATURE_IDS.filter((f) => FEATURES[f].tier >= PIVOT)

const mouseUpTo = (tier: Tier): FeatureId[] => MOUSE_FEATURES.filter((f) => FEATURES[f].tier <= tier)

const baseCar: CarTuning = { topSpeed: 24, accel: 11, brake: 18, turnRate: 1.9, grip: 0.92, airTurn: 14, bounce: 0.22 }

const GRID_LOOK: Look = {
  skyTop: [0.42, 0.62, 0.92],
  skyHorizon: [0.8, 0.87, 0.95],
  fogNear: 140,
  fogFar: 460,
  sun: [0.4, 0.85, 0.3],
  edge: 0.55,
  detail: 0,
  grass: [0.6, 0.6, 0.61],
  road: [0.6, 0.6, 0.61],
  car: 'box',
  carColor: [0.64, 0.66, 0.7],
  biome: 'grid',
}

/** Trail West looks like the computer game in the school library, 1985. */
const RETRO_LOOK: Look = {
  skyTop: [0, 0, 0.4],
  skyHorizon: [0.2, 0.6, 0.72],
  fogNear: 120,
  fogFar: 420,
  sun: [0.6, 0.7, 0.3],
  edge: 1,
  detail: 0,
  grass: [0.05, 0.6, 0.05],
  road: [0.62, 0.32, 0.04],
  car: 'covered',
  carColor: [0.66, 0.34, 0.06],
  biome: 'prairie',
  retro: 150,
}

/** Last Exit runs from the storm into a low red sun: dark behind, and light enough ahead to see the road by. */
const ASH_LOOK: Look = {
  skyTop: [0.3, 0.26, 0.46],
  skyHorizon: [1, 0.6, 0.36],
  fogNear: 70,
  fogFar: 280,
  sun: [-0.3, 0.55, 0.85],
  edge: 0.86,
  detail: 2,
  grass: [0.68, 0.6, 0.34],
  road: [0.36, 0.36, 0.4],
  car: 'wagon',
  carColor: [0.8, 0.2, 0.16],
  biome: 'ash',
}

export const BUILDS: { [K in CarBuild]: CarConfig } & { [K in MouseBuild]: MouseConfig } = {
  baseplate: {
    id: 'baseplate',
    tier: 0,
    title: 'Baseplate',
    tagline: 'an empty place',
    world: 'baseplate',
    look: { ...GRID_LOOK, car: 'none' },
    features: [],
    goal: { kind: 'none' },
    seconds: 5,
    car: baseCar,
  },
  trailWest: {
    id: 'trailWest',
    tier: 1,
    title: 'Trail West',
    tagline: 'take the wagon west. there is no bridge',
    world: 'highway',
    look: RETRO_LOOK,
    features: ['wagon'],
    goal: { kind: 'stops', count: 3 },
    seconds: 75,
    car: { ...baseCar, topSpeed: 21, accel: 9, turnRate: 1.7 },
  },
  carGame: {
    id: 'carGame',
    tier: 2,
    title: 'CAR GAME (1)',
    tagline: 'drive to the green thing',
    world: 'baseplate',
    look: GRID_LOOK,
    features: ['car'],
    goal: { kind: 'reach', z: 90 },
    seconds: 30,
    car: { ...baseCar, topSpeed: 16, grip: 0.97 },
  },
  coneRally: {
    id: 'coneRally',
    tier: 3,
    title: 'Cone Rally',
    tagline: 'three laps against five ducks',
    world: 'lot',
    look: {
      skyTop: [0.24, 0.5, 0.95],
      skyHorizon: [0.74, 0.86, 0.97],
      fogNear: 140,
      fogFar: 420,
      sun: [0.45, 0.9, 0.2],
      edge: 0.8,
      detail: 1,
      grass: [0.33, 0.6, 0.27],
      road: [0.36, 0.36, 0.38],
      car: 'coupe',
      carColor: [0.12, 0.42, 0.92],
      biome: 'lot',
    },
    features: ['car', 'track'],
    goal: { kind: 'lap' },
    seconds: 45,
    car: { ...baseCar, topSpeed: 26, accel: 13, turnRate: 2.1, grip: 0.95 },
  },
  flipLot: {
    id: 'flipLot',
    tier: 4,
    title: 'Flip Lot',
    tagline: 'land flips for points',
    world: 'lot',
    look: {
      skyTop: [0.18, 0.4, 0.92],
      skyHorizon: [0.99, 0.72, 0.48],
      fogNear: 100,
      fogFar: 320,
      sun: [0.55, 0.32, -0.6],
      edge: 0.82,
      detail: 1,
      grass: [0.36, 0.55, 0.24],
      road: [0.33, 0.32, 0.33],
      car: 'stunt',
      carColor: [0.97, 0.33, 0.16],
      biome: 'lot',
    },
    features: ['car', 'track', 'ramps', 'tricks'],
    goal: { kind: 'score', target: 2000 },
    seconds: 60,
    car: { ...baseCar, topSpeed: 30, accel: 14 },
  },
  // The last car game is the long road again, with everything on it.
  lastExit: {
    id: 'lastExit',
    tier: 5,
    title: 'Last Exit',
    tagline: 'pack the car, then outrun the storm',
    world: 'highway',
    look: ASH_LOOK,
    features: CAR_FEATURES,
    // Far enough that a person on the keyboard needs most of the 90 s, and one who dawdles meets the storm. At 1,600 m
    // a slower person (a 350 ms reaction, or the browser's own lag) came up short on 4 seeds of 10 (keyboard.check.ts).
    goal: { kind: 'distance', target: 1500 },
    seconds: 90,
    car: { ...baseCar, topSpeed: 28, accel: 10, turnRate: 1.65 },
  },
  mouseGame: {
    id: 'mouseGame',
    tier: 6,
    title: 'MOUSE GAME (1)',
    tagline: 'new idea. delete everything',
    features: mouseUpTo(6),
    course: 'test',
    goal: { kind: 'climb' },
    // The mouse's caps are only there so that a playtest ends: nobody is to be stopped short of the button. Of the
    // beginners of roll/roll.check.ts who keep looking away, 19 in 20 are up within each.
    seconds: 60,
  },
  bigCheeseBeta: {
    id: 'bigCheeseBeta',
    tier: 7,
    title: 'Big Cheese (beta)',
    tagline: 'roll the cheese up the Heap',
    features: mouseUpTo(7),
    course: 'beta',
    goal: { kind: 'climb' },
    seconds: 150,
  },
  bigCheese: {
    id: 'bigCheese',
    tier: 8,
    title: 'Big Cheese 1.0',
    tagline: 'roll the cheese onto the button on top',
    features: mouseUpTo(8),
    course: 'full',
    goal: { kind: 'climb' },
    seconds: 240,
  },
  alp: {
    id: 'alp',
    tier: 9,
    title: 'Big Cheese',
    tagline: 'a mouse, a cheese, a mountain',
    features: [], // nothing in it is unfinished
    course: 'full',
    goal: { kind: 'climb' },
    seconds: 240,
  },
}

export const buildOfTier = (tier: Tier): BuildConfig => BUILDS[tierDef(tier).build]

export const isMouse = (cfg: BuildConfig): cfg is MouseConfig => cfg.tier >= PIVOT

export const hasFeature = (cfg: BuildConfig, f: FeatureId): boolean => cfg.features.includes(f)

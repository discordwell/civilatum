import type { BuildConfig, BuildId, CarTuning, FeatureDef, FeatureId, Look, Tier } from './types'

// The ladder of design/builds.md section 2: seven tiers, seven builds, three worlds. Each build is a configuration of
// the one engine. A build has every feature of its own tier and of every tier below, so later builds are earlier ones
// with more switched on, and every bug can still show in the release.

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
  { tier: 1, build: 'carGame', points: 300, title: 'CAR GAME (1)' },
  { tier: 2, build: 'coneRally', points: 1000, title: 'Cone Rally' },
  { tier: 3, build: 'flipLot', points: 2500, title: 'Flip Lot' },
  { tier: 4, build: 'trailWest', points: 4500, title: 'Trail West' },
  { tier: 5, build: 'lastExitBeta', points: 7000, title: 'Last Exit (beta)' },
  // Last Exit 1.0 arrives with the last point, so a run ends in playtests of a nearly finished game, and that is meant:
  // "honestly if you move towards playtests when your game is actually getting good THIS IS TOTALLY FINE AND GOOD
  // EMERGENT GAMEPLAY" (user, 2026-12-20). The measure is the share of the run those last days take: "maybe if it's
  // like 3/8 days that's too much, but 3/15 feels absolutely fine" (user, 2026-12-20). On seeds 1-8 of the seven season
  // profiles the tail is at most a quarter of a run (build-playtest-w3k notes, "For the docs").
  { tier: 6, build: 'lastExit', points: 10000, title: 'Last Exit 1.0' },
]

/** The tier a project with this many build points has reached. */
export function tierAt(points: number): Tier {
  let t: Tier = 0
  for (const d of TIERS) if (points >= d.points) t = d.tier
  return t
}

/** The harness's 15 features, rewritten for driving (builds.md 2.4). Points add up to 10,000. */
export const FEATURES: Record<FeatureId, FeatureDef> = {
  car: { id: 'car', name: 'Car', department: 'Cars', points: 300, tier: 1 },
  track: { id: 'track', name: 'Track and Checkpoints', department: 'Main', points: 400, tier: 2 },
  blockyWorld: { id: 'blockyWorld', name: 'Blocky World', department: 'Graphics', points: 300, tier: 2 },
  ramps: { id: 'ramps', name: 'Ramps', department: 'Island', points: 700, tier: 3 },
  tricks: { id: 'tricks', name: 'Air Tricks', department: 'Functionality', points: 800, tier: 3 },
  family: { id: 'family', name: 'The Family', department: 'Graphics', points: 600, tier: 4 },
  longRoad: { id: 'longRoad', name: 'The Long Road', department: 'Island', points: 800, tier: 4 },
  supplies: { id: 'supplies', name: 'Supplies and Stops', department: 'Functionality', points: 600, tier: 4 },
  packing: { id: 'packing', name: 'Packing', department: 'Functionality', points: 900, tier: 5 },
  storm: { id: 'storm', name: 'The Storm', department: 'Island', points: 800, tier: 5 },
  damage: { id: 'damage', name: 'Damage', department: 'Cars', points: 800, tier: 5 },
  weather: { id: 'weather', name: 'Weather and Night', department: 'Graphics', points: 700, tier: 6 },
  dashboard: { id: 'dashboard', name: 'Dashboard and Rear Cam', department: 'Cars', points: 600, tier: 6 },
  voices: { id: 'voices', name: 'Family Voices', department: 'Main', points: 800, tier: 6 },
  menus: { id: 'menus', name: 'Title and Menus', department: 'Main', points: 900, tier: 6 },
}

export const FEATURE_IDS = Object.keys(FEATURES) as FeatureId[]

const upTo = (tier: Tier): FeatureId[] => FEATURE_IDS.filter((f) => FEATURES[f].tier <= tier)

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

const ASH_LOOK: Look = {
  skyTop: [0.16, 0.12, 0.22],
  skyHorizon: [0.78, 0.42, 0.26],
  fogNear: 40,
  fogFar: 210,
  sun: [-0.3, 0.35, 0.85],
  edge: 0.82,
  detail: 2,
  grass: [0.42, 0.42, 0.2],
  road: [0.17, 0.17, 0.19],
  car: 'wagon',
  carColor: [0.33, 0.52, 0.42],
  biome: 'ash',
}

export const BUILDS: Record<BuildId, BuildConfig> = {
  baseplate: {
    id: 'baseplate',
    tier: 0,
    title: 'Baseplate',
    tagline: 'an empty place',
    world: 'baseplate',
    look: { ...GRID_LOOK, car: 'none' },
    features: upTo(0),
    goal: { kind: 'none' },
    seconds: 5,
    car: baseCar,
  },
  carGame: {
    id: 'carGame',
    tier: 1,
    title: 'CAR GAME (1)',
    tagline: 'drive to the green thing',
    world: 'baseplate',
    look: GRID_LOOK,
    features: upTo(1),
    goal: { kind: 'reach', z: 90 },
    seconds: 30,
    car: { ...baseCar, topSpeed: 16, grip: 0.97 },
  },
  coneRally: {
    id: 'coneRally',
    tier: 2,
    title: 'Cone Rally',
    tagline: 'one lap through the gates in order',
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
    features: upTo(2),
    goal: { kind: 'lap' },
    seconds: 45,
    car: { ...baseCar, topSpeed: 26, accel: 13, turnRate: 2.1, grip: 0.95 },
  },
  flipLot: {
    id: 'flipLot',
    tier: 3,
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
    features: upTo(3),
    goal: { kind: 'score', target: 2000 },
    seconds: 60,
    car: { ...baseCar, topSpeed: 30, accel: 14 },
  },
  trailWest: {
    id: 'trailWest',
    tier: 4,
    title: 'Trail West',
    tagline: 'drive the family west, three stops',
    world: 'highway',
    look: {
      skyTop: [0.3, 0.58, 0.95],
      skyHorizon: [0.98, 0.9, 0.72],
      fogNear: 90,
      fogFar: 330,
      sun: [0.6, 0.7, 0.3],
      edge: 0.84,
      detail: 1,
      grass: [0.8, 0.68, 0.3],
      road: [0.62, 0.46, 0.3],
      car: 'wagon',
      carColor: [0.55, 0.3, 0.17],
      biome: 'prairie',
    },
    features: upTo(4),
    goal: { kind: 'stops', count: 3 },
    seconds: 90,
    car: { ...baseCar, topSpeed: 25, accel: 10, turnRate: 1.7 },
  },
  lastExitBeta: {
    id: 'lastExitBeta',
    tier: 5,
    title: 'Last Exit (beta)',
    tagline: 'pack the car, then get your family as far as you can',
    world: 'highway',
    look: ASH_LOOK,
    features: upTo(5),
    // Far enough that a person on the keyboard needs most of the 90 s, and one who dawdles meets the storm. At 1,500 m
    // here and 1,800 m for 1.0 the keyboard driver of keyboard.check.ts got there in 82 and 86 s of 90 at the median,
    // and missed the 1.0 on a third of the seeds: the bot, steering by an analog value, set those distances. 1.0's
    // 1,600 m still left a slower person (a 350 ms reaction, or the browser's own lag) short on 4 seeds of 10.
    goal: { kind: 'distance', target: 1400 },
    seconds: 90,
    car: { ...baseCar, topSpeed: 27, accel: 9, turnRate: 1.6 },
  },
  lastExit: {
    id: 'lastExit',
    tier: 6,
    title: 'Last Exit 1.0',
    tagline: 'pack the car, then outrun the storm',
    world: 'highway',
    look: { ...ASH_LOOK, carColor: [0.62, 0.16, 0.14], edge: 0.86 },
    features: upTo(6),
    // See the beta's goal.
    goal: { kind: 'distance', target: 1500 },
    seconds: 90,
    car: { ...baseCar, topSpeed: 28, accel: 10, turnRate: 1.65 },
  },
}

export const BUILD_IDS = TIERS.map((t) => t.build)

export const buildOfTier = (tier: Tier): BuildConfig => BUILDS[TIERS[tier]!.build]

export const hasFeature = (cfg: BuildConfig, f: FeatureId): boolean => cfg.features.includes(f)

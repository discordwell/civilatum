import { RIVER_Z, STOPS } from './content'
import { hasFeature } from './ladder'
import { hash2, nextRand, norm, type Vec3 } from './math'
import type { BuildConfig, Cloud, Gate, Prop, PropKind, Ramp, WorldKind } from './types'

// The ground of each world. The engine collides with groundHeight and the scene draws the same numbers, so what you
// see is what you drive on.

export const VOID = -1000
export const PLATE = { x0: -50, x1: 50, z0: -30, z1: 130 }
/** The lot: grass out to `edge`, where the map ends, as a Roblox place does; paved inside `paved`. */
export const LOT = { half: 90, paved: 72, edge: 120 }
export const ROAD_HALF = 5
export const ROAD_END = 3000
const RIVER_HALF = 10
const RIVER_DEPTH = 4

export const roadX = (z: number): number => 14 * Math.sin(z / 110) + 6 * Math.sin(z / 41 + 1.3)
export const roadY = (z: number): number => 5 * Math.sin(z / 160) + 2.5 * Math.sin(z / 63 + 0.7)
/** The road's heading at z, radians about +y. */
export const roadYaw = (z: number): number => Math.atan2(roadX(z + 1) - roadX(z - 1), 2)
/** The river's surface, flat across the map. */
export const WATER_Y = roadY(RIVER_Z) - 0.45

const smooth = (a: number, b: number, x: number): number => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

/** 0 outside the river, rising to 1 at its middle. */
export function riverDepth(z: number): number {
  const d = Math.abs(z - RIVER_Z)
  if (d >= RIVER_HALF) return 0
  const c = Math.cos((d / RIVER_HALF) * (Math.PI / 2))
  return c * c
}

/**
 * Height of the terrain alone, without ramps. `bed` reads the river's floor instead of its surface: the river is
 * normally shallow water you drive across, and only the riverFloor bug makes it something you drive under.
 */
export function terrainHeight(world: WorldKind, x: number, z: number, bed = false): number {
  switch (world) {
    case 'baseplate':
      return x >= PLATE.x0 && x <= PLATE.x1 && z >= PLATE.z0 && z <= PLATE.z1 ? 0 : VOID
    case 'lot':
      return Math.abs(x) <= LOT.edge && Math.abs(z) <= LOT.edge ? 0 : VOID
    case 'highway': {
      const d = Math.abs(x - roadX(z))
      const k = smooth(ROAD_HALF + 3, 28, d)
      const hills = 5 * Math.sin(x / 23) * Math.cos(z / 31) + 2.5 * Math.sin((x + z) / 13) + 3
      const land = roadY(z) + k * hills
      const p = riverDepth(z)
      if (p === 0) return land
      const floor = land + (WATER_Y - RIVER_DEPTH - land) * p
      return bed ? floor : Math.max(floor, WATER_Y)
    }
  }
}

/** Height of a ramp's top at (x, z), or VOID when the point is off it. */
export function rampTop(r: Ramp, x: number, z: number): number {
  const dx = x - r.x
  const dz = z - r.z
  const c = Math.cos(r.yaw)
  const s = Math.sin(r.yaw)
  // Local frame: lz runs up the ramp (it faces +z when yaw is 0), lx across.
  const lx = dx * c - dz * s
  const lz = dx * s + dz * c
  if (Math.abs(lx) > r.width / 2 || Math.abs(lz) > r.length / 2) return VOID
  return r.y + (r.height * (lz + r.length / 2)) / r.length
}

export function groundHeight(world: WorldKind, ramps: readonly Ramp[], x: number, z: number, bed = false): number {
  let h = terrainHeight(world, x, z, bed)
  for (const r of ramps) {
    const t = rampTop(r, x, z)
    if (t > h) h = t
  }
  return h
}

export function groundNormal(world: WorldKind, ramps: readonly Ramp[], x: number, z: number, bed = false): Vec3 {
  const e = 0.4
  const at = (px: number, pz: number) => groundHeight(world, ramps, px, pz, bed)
  const h = at(x, z)
  // One-sided slopes, so a ramp's lip or the plate's edge (a cliff) does not tilt the ground beside it.
  const slope = (plus: number, minus: number): number => {
    const a = plus - h
    const b = h - minus
    const okA = Math.abs(a) < 1
    const okB = Math.abs(b) < 1
    if (okA && okB) return (a + b) / (2 * e)
    if (okA) return a / e
    if (okB) return b / e
    return 0
  }
  return norm([-slope(at(x + e, z), at(x - e, z)), 1, -slope(at(x, z + e), at(x, z - e))])
}

/** Paved ground, where iceRoad takes the grip away. */
export function isPaved(world: WorldKind, x: number, z: number): boolean {
  if (world === 'lot') return Math.abs(x) < LOT.paved && Math.abs(z) < LOT.paved
  if (world === 'highway') return Math.abs(x - roadX(z)) < ROAD_HALF + 0.5 && riverDepth(z) === 0
  return false
}

export interface WorldLayout {
  ramps: Ramp[]
  props: Prop[]
  gates: Gate[]
  clouds: Cloud[]
  /** Waypoints a bot follows on the lot and the plate. */
  route: Vec3[]
  spawn: { pos: Vec3; yaw: number }
}

const prop = (kind: PropKind, x: number, y: number, z: number, yaw: number, solid: boolean): Prop => ({
  kind,
  pos: [x, y, z],
  yaw,
  solid,
  hit: false,
})

/** The lot's loop, anticlockwise seen from above, starting up the left side. */
const LOT_ROUTE: Vec3[] = [
  [-40, 0, -15], [-40, 0, 30], [-38, 0, 48], [-25, 0, 60], [-10, 0, 60], [30, 0, 60], [48, 0, 58], [50, 0, 45],
  [50, 0, 25], [50, 0, -35], [48, 0, -48], [35, 0, -50], [20, 0, -50], [-25, 0, -50], [-38, 0, -48], [-40, 0, -35],
]
/** Three arches round the loop and the finish line, in the order a lap passes them. */
const LOT_GATES: Gate[] = [
  { x: -40, z: 44, y: 0, yaw: 0, width: 16 },
  { x: -15, z: 60, y: 0, yaw: Math.PI / 2, width: 16 },
  { x: 50, z: 32, y: 0, yaw: Math.PI, width: 16 },
  { x: 22, z: -50, y: 0, yaw: -Math.PI / 2, width: 16 },
]
/**
 * A ramp on each side of the loop and the mega ramp in the middle. Each side's jump comes down with 10 m or more of
 * straight before the corner, so a car that lands can still make the turn; the right side's jump clears the bus.
 */
const LOT_RAMPS: Ramp[] = [
  { x: -40, z: -8, y: 0, width: 8, length: 12, height: 4, yaw: 0 },
  { x: -2, z: 60, y: 0, width: 8, length: 14, height: 5, yaw: Math.PI / 2 },
  { x: 50, z: 10, y: 0, width: 9, length: 16, height: 6, yaw: Math.PI },
  { x: 12, z: -50, y: 0, width: 8, length: 12, height: 4.5, yaw: -Math.PI / 2 },
  { x: -5, z: 5, y: 0, width: 10, length: 20, height: 8, yaw: 0 },
]
/**
 * Flip Lot's landing targets, painted where a flip off each side of the loop first touches down (the bot's and the
 * keyboard driver's, keyboard.check.ts): a flip or a roll landed on one pays BULLSEYE. Something to aim at, so the lot reads as a place to do
 * tricks (play-w3d: "an almost empty orange screen with a small car").
 */
export const LOT_PADS: readonly { x: number; z: number }[] = [
  { x: -39, z: 33 },
  { x: 44, z: 56 },
  { x: 47, z: -38 },
  { x: -23, z: -46 },
]
/** A landing target's radius, metres: the car's middle inside it. */
export const PAD_RADIUS = 4.5

/**
 * Trail West opens with a jump 6 s in, not 10 s of road, and has another between the first stop and the river, so the
 * trip never goes quiet for long.
 */
const HIGHWAY_RAMPS: Partial<Record<string, number[]>> = {
  trailWest: [110, 430, 880],
  lastExitBeta: [300, 760, 1300, 1650],
  lastExit: [300, 760, 1300, 1650],
}

/**
 * Metres past a highway ramp with no wreck: a jump at top speed comes down 35 to 45 m on, and nobody can steer in the
 * air, so the road gives a car that lands room to pick its lane before the next wreck.
 */
const LANDING_CLEAR = 62

function highwayRamp(z: number): Ramp {
  const length = 9
  return { x: roadX(z), z, y: roadY(z - length / 2), width: 9, length, height: 2.6, yaw: roadYaw(z) }
}

/** The fixed and seeded parts of a world. It draws from the run's dice, so call it once, at creation. */
export function layout(cfg: BuildConfig, dice: { rng: number }): WorldLayout {
  const has = (f: Parameters<typeof hasFeature>[1]) => hasFeature(cfg, f)
  const clouds: Cloud[] = []
  const cloud = (x: number, y: number, z: number) =>
    clouds.push({ pos: [x, y, z], size: [3 + nextRand(dice) * 4, 1.2 + nextRand(dice), 2.5 + nextRand(dice) * 3], vy: 0, state: 'sky' })
  switch (cfg.world) {
    case 'baseplate': {
      const props: Prop[] = []
      if (has('car')) {
        props.push(prop('flag', 0, 0, 90, 0, false))
        for (let i = 0; i < 9; i++) props.push(prop('cone', -14 + nextRand(dice) * 28, 0, 20 + i * 7, nextRand(dice) * 6, false))
      }
      const route: Vec3[] = [[9, 0, 22], [-9, 0, 46], [7, 0, 68], [0, 0, 90]]
      return { ramps: [], props, gates: [], clouds, route, spawn: { pos: [0, 0.95, 0], yaw: 0 } }
    }
    case 'lot': {
      const ramps = has('ramps') ? LOT_RAMPS.map((r) => ({ ...r })) : []
      const props: Prop[] = []
      if (has('ramps')) props.push(prop('bus', 50, 0, -22, Math.PI / 2, true))
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2
        const r = LOT.half - 6 + nextRand(dice) * 4
        props.push(prop('tree', Math.cos(a) * r, 0, Math.sin(a) * r, nextRand(dice) * 6, true))
      }
      for (const [x, z] of [[-22, -32], [32, -30], [34, 42], [-24, 44], [14, -26]] as const) {
        props.push(prop('tree', x + nextRand(dice) * 3, 0, z + nextRand(dice) * 3, nextRand(dice) * 6, true))
      }
      // The course: cones down both edges of each side of the loop, none on a ramp.
      const nearRamp = (x: number, z: number) => ramps.some((r) => Math.hypot(r.x - x, r.z - z) < r.length / 2 + 5)
      const cone = (x: number, z: number) => {
        if (!nearRamp(x, z)) props.push(prop('cone', x, 0, z, nextRand(dice) * 6, false))
      }
      for (let z = -36; z <= 44; z += 10) {
        cone(-47, z)
        cone(-33, z)
        cone(43, z)
        cone(57, z)
      }
      for (let x = -26; x <= 36; x += 10) {
        cone(x, 53)
        cone(x, 67)
        cone(x, -43)
        cone(x, -57)
      }
      for (let i = 0; i < 12; i++) cloud(-80 + nextRand(dice) * 160, 42 + nextRand(dice) * 18, -80 + nextRand(dice) * 160)
      return { ramps, props, gates: LOT_GATES.map((g) => ({ ...g })), clouds, route: LOT_ROUTE, spawn: { pos: [-40, 0.95, -40], yaw: 0 } }
    }
    case 'highway': {
      const ramps = has('ramps') ? (HIGHWAY_RAMPS[cfg.id] ?? []).map(highwayRamp) : []
      const stops = STOPS[cfg.id]?.at ?? []
      const clear = (z: number) =>
        Math.abs(z - RIVER_Z) > 18 && ramps.every((r) => z < r.z - 12 || z > r.z + LANDING_CLEAR) && stops.every((s) => Math.abs(z - s) > 20)
      const props: Prop[] = []
      const ash = cfg.look.biome === 'ash'
      if (ash) {
        for (let z = 60; z < ROAD_END; z += 38 + nextRand(dice) * 50) {
          const lane = nextRand(dice) < 0.5 ? -2.5 : 2.5
          if (clear(z)) props.push(prop('wreck', roadX(z) + lane, roadY(z), z, (nextRand(dice) - 0.5) * 1.2, true))
        }
        for (let z = 20; z < ROAD_END; z += 22) {
          if (Math.abs(z - RIVER_Z) > 12) props.push(prop('pole', roadX(z) + ROAD_HALF + 4, roadY(z), z, 0, true))
        }
      } else {
        for (let z = 12; z < ROAD_END; z += 12) {
          if (Math.abs(z - RIVER_Z) < 12) continue
          props.push(prop('post', roadX(z) + ROAD_HALF + 2.5, roadY(z), z, 0, false))
          props.push(prop('post', roadX(z) - ROAD_HALF - 2.5, roadY(z), z, 0, false))
        }
        // The canyon: mesas close in on both sides for a stretch.
        for (let z = 700; z < 1120; z += 26 + nextRand(dice) * 14) {
          for (const side of [-1, 1]) {
            const x = roadX(z) + side * (34 + nextRand(dice) * 30)
            props.push(prop('mesa', x, terrainHeight('highway', x, z), z, nextRand(dice) * 0.6, true))
          }
        }
      }
      for (let i = 0; i < 260; i++) {
        const z = nextRand(dice) * ROAD_END
        const off = (ROAD_HALF + 8 + nextRand(dice) * 50) * (nextRand(dice) < 0.5 ? -1 : 1)
        const x = roadX(z) + off
        if (riverDepth(z) > 0) continue
        const kind = hash2(i, 7) < 0.6 ? 'tree' : 'rock'
        props.push(prop(kind, x, terrainHeight('highway', x, z), z, nextRand(dice) * 6, true))
      }
      props.sort((a, b) => a.pos[2] - b.pos[2])
      const gates: Gate[] = []
      if (has('track')) {
        for (let z = 200; z < ROAD_END; z += 300) gates.push({ x: roadX(z), z, y: roadY(z), yaw: roadYaw(z), width: 13 })
      }
      for (let z = 40; z < ROAD_END; z += 70) {
        cloud(roadX(z) + (nextRand(dice) - 0.5) * 50, roadY(z) + 38 + nextRand(dice) * 16, z + nextRand(dice) * 30)
      }
      return { ramps, props, gates, clouds, route: [], spawn: { pos: [roadX(0), roadY(0) + 0.95, 0], yaw: roadYaw(0) } }
    }
  }
}

/** How far a long prop's spine runs each way from its centre, along its heading: its footprint is a capsule. */
export const PROP_SPINE: Partial<Record<PropKind, number>> = { bus: 4.2 }

/** Collision radius of a prop in the ground plane, round its spine if it has one. */
export const PROP_RADIUS: Record<PropKind, number> = {
  cone: 0.5,
  // The flag's green pad, 6 m across (shapes.ts): driving onto the pad reaches it, not only hitting the pole. play3-first:
  // "15 s to the green pad", and a new player drove past the pad that stamps the car.
  flag: 3,
  tree: 0.9,
  wreck: 2.1,
  rock: 1.6,
  sign: 0.5,
  bus: 1.3,
  pole: 0.4,
  mesa: 9,
  post: 0.2,
  cloud: 3,
}

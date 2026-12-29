import type { V3 } from '../../types'
import type { Flat } from './flats'
import { LANES, PLATE, TURN, WALLS } from './lanes'
import { rooms, type RoomName } from './rooms'

// A round, worked out on paper: which rooms its three lanes have, and all that stands in them. The map is built from it and
// the rules read it. The same round is always the same.

export interface Pool { lane: number; from: number; to: number; bridge: readonly (readonly [u: number, w: number])[] }
export interface Hole { at: V3; r: number }
export interface Ramp { at: V3; yaw: number; long: number; wide: number; high: number }
export interface Bricks { at: V3; yaw: number; lane: number; u: number; heavy: boolean }
export interface Plan {
  round: number
  /** On the title, and on the small boxes on top of it. */
  title: readonly string[]
  news: readonly string[]
  rooms: readonly RoomName[]
  flats: Flat[]
  /** For each lane the wide flat that shuts its turn. */
  gates: number[]
  greens: { at: V3; yaw: number }[]
  walls: Bricks[]
  pools: Pool[]
  holes: Hole[]
  ramps: Ramp[]
  /** The row of houses: where it begins, which flat is the first to go. */
  town: { lane: number; first: number; from: number; many: number } | null
  tall: { lane: number; flat: number } | null
  sun: boolean
  /** The seconds somebody good takes. */
  good: number
  /** The line the autopilot drives, lane after lane. */
  way: V3[][]
}

interface Round { news: readonly string[]; rooms: readonly [RoomName, RoomName, RoomName]; sun?: boolean; good: number }
const ROUNDS: readonly Round[] = [
  { news: [], rooms: ['wall', 'water', 'town'], good: 38 },
  { news: ['new'], rooms: ['holes', 'todo', 'walls'], good: 36 },
  { news: ['new', 'new'], rooms: ['holes', 'water', 'town'], sun: true, good: 44 },
]
const MORE: readonly RoomName[] = ['wall', 'walls', 'water', 'holes', 'town']

const dice = (seed: number) => {
  let h = Math.imul(seed + 11, 0x9e3779b1) | 0
  return () => {
    h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d)
    h = Math.imul(h ^ (h >>> 12), 0x297a2d39)
    h ^= h >>> 15
    return (h >>> 0) / 4294967296
  }
}

function roundOf(n: number): Round {
  const known = ROUNDS[n]
  if (known) return known
  const roll = dice(n)
  const pick = [...MORE].map((name) => [roll(), name] as const).sort((a, b) => a[0] - b[0]).slice(0, 3).map((p) => p[1])
  const at = pick.indexOf('town')
  // The tall house comes down at the end, or not at all.
  if (at >= 0) pick.push(...pick.splice(at, 1))
  return { news: ['FINAL', ...(n > 3 ? [`${n - 2}`] : [])], rooms: pick as [RoomName, RoomName, RoomName], sun: n % 3 === 2, good: 46 }
}

const plans = new Map<number, Plan>()
export function planOf(n: number): Plan {
  const old = plans.get(n)
  if (old) return old
  const round = roundOf(n)
  const plan: Plan = {
    round: n, title: ['CAR', 'GAME (1)'], news: round.news, rooms: round.rooms, flats: [], gates: [], greens: [], walls: [], pools: [], holes: [],
    ramps: [], town: null, tall: null, sun: !!round.sun, good: round.good, way: [],
  }
  between(plan)
  LANES.forEach((lane, i) => rooms[round.rooms[i]!](plan, lane))
  sky(plan)
  plans.set(n, plan)
  return plan
}

/** The walls between the lanes, and the wide one at each turn. */
function between(p: Plan) {
  const wide = 14
  WALLS.forEach((z, k) => {
    // It looks at whoever is in the lane before it.
    const yaw = -Math.PI / 2
    const from = k ? PLATE.rx : -PLATE.rx, many = Math.round((2 * PLATE.rx - TURN) / wide)
    const each = (2 * PLATE.rx - TURN) / many
    for (let i = 0; i < many; i++)
      p.flats.push({ id: `wall.${k}.${i}`, at: [from + (k ? -1 : 1) * each * (i + 0.5), PLATE.top, z], yaw, wide: each - 0.12, high: 6, text: 'WALL', foot: 'holds' })
    p.gates.push(p.flats.length)
    p.flats.push({ id: `gate.${k}`, at: [(k ? -1 : 1) * (PLATE.rx - TURN / 2), PLATE.top, z], yaw, wide: TURN - 0.3, high: 6, text: 'WALL', letters: 3.2, foot: 'holds', way: -1, time: 0.9 })
  })
}

/** Clouds on strings beyond the plate, a tree, and the same tree again. */
function sky(p: Plan) {
  const cloud = (id: string, x: number, y: number, z: number, wide: number, yaw: number) =>
    p.flats.push({ id, at: [x, y, z], yaw, wide, high: wide * 0.45, text: 'CLOUD', foot: 'waits', hangs: true, shape: puffs(wide), word: 0.4, letters: wide * 0.15 })
  // Before whoever drives east, before whoever drives west, and a few to the sides.
  cloud('cloud.0', 96, 19, 300, 26, Math.PI)
  cloud('cloud.1', 112, 31, 262, 30, Math.PI)
  cloud('cloud.2', 98, 17, 226, 20, Math.PI)
  cloud('cloud.3', 104, 29, 188, 26, Math.PI)
  cloud('cloud.4', -98, 19, 262, 24, 0)
  cloud('cloud.5', -110, 31, 226, 30, 0)
  cloud('cloud.6', -96, 16, 192, 20, 0)
  cloud('cloud.7', 24, 25, 336, 26, Math.PI / 2)
  cloud('cloud.8', -26, 27, 138, 28, -Math.PI / 2)
  cloud('cloud.9', 40, 17, 146, 19, -Math.PI / 2)
}
/** A cloud's edge: over the tops of a few bows of different sizes, on a flat foot. */
function puffs(wide: number): readonly (readonly [number, number])[] {
  const bows = [[-0.35, 0.1, 0.13], [-0.16, 0.17, 0.17], [0.07, 0.24, 0.2], [0.26, 0.14, 0.15], [0.39, 0.08, 0.1]] as const
  const out: [number, number][] = [[-0.46 * wide, 0], [0.47 * wide, 0]]
  const n = 40
  for (let i = 0; i <= n; i++) {
    const x = 0.485 - (0.97 * i) / n
    const y = Math.max(...bows.map(([a, b, r]) => (Math.abs(x - a) < r ? b + Math.sqrt(r * r - (x - a) ** 2) : 0)))
    if (y > 0.02) out.push([x * wide, y * wide])
  }
  return out
}

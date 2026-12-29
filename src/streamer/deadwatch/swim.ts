// The baths (baths.ts) and their rules. They have come to swim their lengths, each has the number he still has to do on his cap,
// and nobody gets out before he has done them. So one reads the caps: who has one left, and which way he is swimming, says who
// gets out next, and at which end. In a match's last round the pool fills up, there is a whistle, and everybody gets out at
// once, over the edge that is nearest. And nobody runs here, or he slips: you as well. Pure, and stepped by the engine.
import { GHOULS } from './bodies'
import type { Ghoul, GhoulKind } from './bodies'
import { BATHS, CHAIR, EDGE, LANES, POOL, RIM, WATER, laneX } from './baths'
import { between, pick, rand } from './dice'
import { DT, hardness, lastRound, mostIn, runnerShare, sizeNow, tell, wrap } from './engine'
import type { DeadwatchEvent, DeadwatchState, Point3, ShotHit } from './engine'
import { groundOf } from './places'

export interface Swim {
  lane: number
  /** Lengths still to do; with none left he is on his way out. */
  left: number
  /** Towards your end. */
  south: boolean
  /** Whistled out of the water: his lengths are off, and he makes for this edge. */
  out?: Edge
}

/** The end he swims to, or the side of an outer lane: nobody goes under a rope. */
export type Edge = 'south' | 'north' | 'west' | 'east'

export interface Pool {
  /** The last round alone: how many swim when the pool is full, and how many of the wave are kept back until it has been whistled. */
  closing: { full: number; keeps: number } | null
  /** When it was full, and when the whistle blew; null while it was not, and has not. */
  fullAt: number | null
  whistleAt: number | null
  /** Seconds you have been running, and when you last slipped. */
  ran: number
  slipAt: number
  /** When somebody last shot the duck. */
  duckAt?: number
}

export const newPool = (): Pool => ({ closing: null, fullAt: null, whistleAt: null, ran: 0, slipAt: -99 })

/** A duck somebody forgot goes round and round. */
export function duckNow(t: number): Point3 {
  const u = t * 0.13
  return { x: BATHS.cols / 2 + 3.6 * Math.sin(u), y: WATER + 0.07 + 0.015 * Math.sin(t * 2.1), z: 8 + 3.8 * Math.cos(u * 1.7) }
}
/** So long it is in the air. */
export const DUCK_SEC = 0.85
/** It is the first thing everybody shoots at in here, and it is made of rubber: it squeaks, and jumps, and comes down again. */
export function hitDuck(s: DeadwatchState, p: Pool, from: Point3, hits: readonly ShotHit[], events: DeadwatchEvent[]): void {
  if (s.t - (p.duckAt ?? -99) < DUCK_SEC) return
  const at = duckNow(s.t), to = [at.x - from.x, at.y + 0.06 - from.y, at.z - from.z] as const, far = Math.hypot(...to)
  const met = hits.some((h) => {
    const way = [h.at.x - from.x, h.at.y - from.y, h.at.z - from.z] as const, long = Math.hypot(...way) || 1
    const along = (to[0] * way[0] + to[1] * way[1] + to[2] * way[2]) / long
    return along > 0 && along < long + 0.5 && far * far - along * along < 0.27 ** 2
  })
  if (!met) return
  p.duckAt = s.t
  tell(s, 'duck')
  events.push({ type: 'duck', at })
}

/** NO RUNNING: so long it goes well, and so long one slides. */
const RUNS_SEC = 0.85
export const SLIP_SEC = 1.05
/** Whether his feet are his own. */
export const slides = (s: DeadwatchState): boolean => s.pool !== null && s.t - s.pool.slipAt < SLIP_SEC

/** The rule holds for you as well. */
export function slipStep(s: DeadwatchState, p: Pool, events: DeadwatchEvent[]): void {
  p.ran = s.player.running ? p.ran + DT : Math.max(0, p.ran - 2 * DT)
  if (p.ran < RUNS_SEC || slides(s)) return
  p.ran = 0
  p.slipAt = s.t
  tell(s, 'slip')
  events.push({ type: 'slip' })
}

/**
 * As many as five lanes hold with room to swim. The whistle lets the last of them get wet and waits until one is past the middle, so
 * that some get out at your end and some at the other, but no longer than so many seconds: a good shot has always shot the foremost.
 */
const FULL = 8
const FULL_SEC = { least: 1.2, most: 4 }
const PAST_Z = POOL.z0 + 0.62 * (POOL.z1 - POOL.z0)
/** Seconds between two who come while it fills up. */
const FILL_GAP = 0.4

/** A wave begins. */
export function startSwim(s: DeadwatchState, p: Pool): void {
  const n = sizeNow(s)
  Object.assign(p, {
    ...{ whistleAt: null, fullAt: null },
    closing: s.round === lastRound(s) ? { full: Math.min(FULL, Math.round(0.6 * n)), keeps: Math.floor(0.2 * n) } : null,
  } satisfies Partial<Pool>)
}

const swimmer = (s: DeadwatchState, kind: GhoulKind, least = 1): Ghoul => {
  const door = pick(s, groundOf(s).openings)
  const { pace, hp } = GHOULS[kind]
  const busy = (lane: number): number => s.ghouls.filter((g) => g.swim?.lane === lane && g.swim.left > 0).length
  const fewest = Math.min(...Array.from({ length: LANES }, (_, i) => busy(i)))
  const lane = pick(s, Array.from({ length: LANES }, (_, i) => i).filter((i) => busy(i) === fewest))
  const { x, z } = door.out
  // The quick ones do more of them.
  const left = Math.max(least, kind === 'runner' ? pick(s, [2, 3, 4]) : pick(s, [1, 1, 1, 2, 2, 3]))
  return {
    ...{ id: s.nextId++, kind, hp, x, z, px: x, pz: z, yaw: Math.PI, pace: between(s, pace[0], pace[1]) },
    ...{ act: 'come' as const, actAt: s.t, actEnd: Infinity, gait: 0, kx: 0, kz: 0, opening: door.id, outward: false, sill: EDGE },
    ...{ toX: laneX(lane, true), toZ: POOL.z0 - 0.55, lookAt: 0, clear: false, hitAt: -99, look: rand(s), diedAt: null, headshot: false },
    swim: { lane, left, south: true },
  }
}

const gap = (hard: number): number => Math.max(0.4, 1.2 - 0.12 * hard)

export function bathStep(s: DeadwatchState, p: Pool, events: DeadwatchEvent[]): void {
  if (s.phase !== 'play') return
  /** The last round before its whistle: they come one after the other until the pool is full, and nobody is done yet. */
  const fills = p.whistleAt === null ? p.closing : null
  if (fills) whistleStep(s, p, fills, events)
  if (s.toCome <= 0 || s.t < s.nextSpawnAt || s.ghouls.length >= (fills ? fills.full : mostIn(hardness(s)) + 4)) return
  if (fills && s.toCome <= fills.keeps && s.ghouls.length > 0) return
  const brute = s.brutes > 0 && s.toCome <= Math.ceil(sizeNow(s) * 0.5)
  if (brute) s.brutes--
  const g = swimmer(s, brute ? 'brute' : rand(s) < runnerShare(hardness(s)) ? 'runner' : 'walker', fills ? 3 : 1)
  if (p.whistleAt !== null) {
    // Too late for a swim: through the door, and he sees you.
    const o = groundOf(s).openings[g.opening]!
    g.swim!.left = 0
    Object.assign(g, { act: 'climb', actEnd: s.t + 1.1, sill: 0, toX: o.in.x, toZ: o.in.z } satisfies Partial<Ghoul>)
  }
  s.toCome--
  s.ghouls.push(g)
  events.push({ type: 'spawn', id: g.id, kind: g.kind, opening: g.opening })
  const first = sizeNow(s) - s.toCome <= 3
  s.nextSpawnAt = s.t + (first ? 0.35 : fills ? FILL_GAP : gap(hardness(s))) * between(s, 0.7, 1.3)
}

/**
 * EVERYBODY OUT: blown once the pool is full, or once all who are still to swim are in it, and never over an empty one.
 * Regression (check of 2026-12-29): it blew three seconds into the round, while they walked in from the doors.
 */
function whistleStep(s: DeadwatchState, p: Pool, { full, keeps }: { full: number; keeps: number }, events: DeadwatchEvent[]): void {
  const wet = s.ghouls.filter((g) => g.act === 'swim')
  if (wet.length >= full || (wet.length > 0 && wet.length === s.ghouls.length && s.toCome <= keeps)) p.fullAt ??= s.t
  if (p.fullAt === null || wet.length === 0) return
  if (s.t < p.fullAt + (wet.some((g) => g.z > PAST_Z) ? FULL_SEC.least : FULL_SEC.most)) return
  p.whistleAt = s.t
  // Nobody has to look at the doors as well while they climb out.
  s.nextSpawnAt = s.t + 2
  for (const g of s.ghouls) {
    if (!g.swim || g.swim.left <= 0) continue
    if (g.act === 'come') g.swim.left = 0
    else g.swim.out = nearest(g)
  }
  tell(s, 'whistle')
  events.push({ type: 'whistle' })
}

const nearest = (g: Ghoul): Edge => {
  const ways: Edge[] = ['south', 'north']
  if (g.swim!.lane === 0) ways.push('west')
  // The lifeguard's chair is in the way for some of them.
  if (g.swim!.lane === LANES - 1 && Math.abs(g.z - CHAIR.z) > 1) ways.push('east')
  return ways.reduce((a, b) => (toEdge(g, b).far < toEdge(g, a).far ? b : a))
}

/** Whoever is shot while he swims swallows half the pool: a hit counts for so many (docs/balance-log.md). */
export const GULPS = 3

/** Metres a second in the water: breaststroke, and the crawl of the quick ones. */
const speed = (g: Ghoul): number => (g.kind === 'runner' ? 2.2 : g.kind === 'brute' ? 0.95 : 0.85 * g.pace)
const OVER_SEC: Record<GhoulKind, number> = { walker: 1.3, runner: 0.8, brute: 1.9 }
/** Whistled out he first stops and looks who that was, each a little later than the other, and then he is quicker than he ever swam. */
export const HEARD_SEC = 0.7
const FLEES = 1.9
/** Metres from the rim at which he takes hold of it. */
const GRIP = 0.7

/** The way straight to an edge, and metres to it. */
function toEdge(g: { x: number; z: number }, edge: Edge): { dx: number; dz: number; far: number } {
  if (edge === 'south') return { dx: 0, dz: 1, far: POOL.z1 - g.z }
  if (edge === 'north') return { dx: 0, dz: -1, far: g.z - POOL.z0 }
  return edge === 'west' ? { dx: -1, dz: 0, far: g.x - POOL.x0 } : { dx: 1, dz: 0, far: POOL.x1 - g.x }
}

/** The big one's gun floats, and drifts to the nearest edge, where one can reach it from the tiles. */
export function floatStep(l: { x: number; z: number }): void {
  const { dx, dz, far } = (['south', 'north', 'west', 'east'] as const).map((e) => toEdge(l, e)).reduce((a, b) => (b.far < a.far ? b : a))
  if (far <= RIM) return
  const go = Math.min(1.1 * DT, far - RIM)
  l.x += dx * go
  l.z += dz * go
}

/** To his lane, in, up and down, and out: none of it has anything to do with you. True while it goes on. */
export function swimStep(s: DeadwatchState, g: Ghoul, events: DeadwatchEvent[]): boolean {
  const w = g.swim
  if (!w || (g.act !== 'come' && g.act !== 'swim')) return false
  const over = (x: number, z: number): void => {
    Object.assign(g, { act: 'climb', actAt: s.t, actEnd: s.t + OVER_SEC[g.kind], toX: x, toZ: z, sill: EDGE, yaw: Math.atan2(x - g.x, g.z - z) } satisfies Partial<Ghoul>)
  }
  if (g.act === 'come') {
    // Whistled back on his way to the water.
    if (w.left <= 0 && g.z > 1.35) {
      Object.assign(g, { act: 'walk', actAt: s.t, actEnd: Infinity } satisfies Partial<Ghoul>)
      return false
    }
    const [dx, dz] = [g.toX - g.x, g.toZ - g.z]
    const d = Math.hypot(dx, dz)
    if (d < 0.08) return over(g.toX, POOL.z0 + 0.75), true
    const go = Math.min(d, 1.7 * g.pace * DT)
    g.yaw = Math.atan2(dx, -dz)
    g.x += (dx / d) * go
    g.z += (dz / d) * go
    g.gait += go
    return true
  }
  if (w.out) {
    if (s.t < s.pool!.whistleAt! + HEARD_SEC * (0.7 + 0.6 * g.look)) return true
    const { dx, dz, far } = toEdge(g, w.out)
    if (far <= GRIP) {
      w.left = 0
      over(g.x + dx * (far + 0.6), g.z + dz * (far + 0.6))
      events.push({ type: 'out', id: g.id, at: { x: g.x, y: 0.5, z: g.z } })
      return true
    }
    const turn = wrap(Math.atan2(dx, -dz) - g.yaw)
    g.yaw += Math.sign(turn) * Math.min(Math.abs(turn), 8 * DT)
    const go = Math.min(FLEES * Math.max(speed(g), 0.85) * DT, far - GRIP + 1e-6)
    g.x += dx * go
    g.z += dz * go
    g.gait += go
    return true
  }
  const v = speed(g) * DT * (w.south ? 1 : -1)
  g.z += v
  g.x += (laneX(w.lane, w.south) - g.x) * Math.min(1, 2.2 * DT)
  g.gait += Math.abs(v)
  g.yaw = w.south ? Math.PI : 0
  const end = w.south ? POOL.z1 - GRIP : POOL.z0 + GRIP
  if (w.south ? g.z < end : g.z > end) return true
  w.left--
  if (w.left > 0) w.south = !w.south
  else {
    over(g.x, w.south ? POOL.z1 + 0.6 : POOL.z0 - 0.6)
    events.push({ type: 'out', id: g.id, at: { x: g.x, y: 0.5, z: g.z } })
  }
  return true
}


// The baths (baths.ts) and their rules. They have come to swim their lengths, each has the number he still has to do on his cap,
// and nobody gets out before he has done them. So one reads the caps: who has one left, and which way he is swimming, says who
// gets out next, and at which end. In a match's last round there is a whistle, and everybody is to get out at once. And nobody
// runs here, or he slips: you as well. Pure, and stepped by the engine.
import { GHOULS } from './bodies'
import type { Ghoul, GhoulKind } from './bodies'
import { EDGE, LANES, POOL, laneX } from './baths'
import { between, pick, rand } from './dice'
import { DT, bruteCount, hardness, lastRound, mostIn, runnerShare, sizeNow, tell } from './engine'
import type { DeadwatchEvent, DeadwatchState } from './engine'
import { groundOf } from './places'

export interface Swim {
  lane: number
  /** Lengths still to do; with none left he is on his way out. */
  left: number
  /** Towards your end. */
  south: boolean
}

export interface Pool {
  /** When the whistle blew; null while it has not. */
  whistleAt: number | null
  /** How many are still to come when it does. */
  whistleFor: number
  /** Seconds you have been running, and when you last slipped. */
  ran: number
  slipAt: number
}

export const newPool = (): Pool => ({ whistleAt: null, whistleFor: 0, ran: 0, slipAt: -99 })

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

/** A wave begins. */
export function startSwim(s: DeadwatchState, p: Pool): void {
  p.whistleAt = null
  p.whistleFor = s.round === lastRound(s) ? Math.floor(sizeNow(s) * 0.45) : -1
}

const swimmer = (s: DeadwatchState, kind: GhoulKind): Ghoul => {
  const door = pick(s, groundOf(s).openings)
  const { pace, hp } = GHOULS[kind]
  const busy = (lane: number): number => s.ghouls.filter((g) => g.swim?.lane === lane && g.swim.left > 0).length
  const least = Math.min(...Array.from({ length: LANES }, (_, i) => busy(i)))
  const lane = pick(s, Array.from({ length: LANES }, (_, i) => i).filter((i) => busy(i) === least))
  const { x, z } = door.out
  // The quick ones do more of them.
  const left = kind === 'runner' ? pick(s, [2, 3, 4]) : pick(s, [1, 1, 1, 2, 2, 3])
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
  if (p.whistleAt === null && s.toCome <= p.whistleFor && s.ghouls.length > 0) {
    p.whistleAt = s.t
    for (const g of s.ghouls) if (g.swim) g.swim.left = Math.min(g.swim.left, g.act === 'swim' ? 1 : 0)
    tell(s, 'whistle')
    events.push({ type: 'whistle' })
  }
  if (s.toCome <= 0 || s.t < s.nextSpawnAt || s.ghouls.length >= mostIn(hardness(s)) + 4) return
  const brute = s.brutes > 0 && s.toCome <= Math.ceil(sizeNow(s) * 0.5)
  if (brute) s.brutes--
  const g = swimmer(s, brute ? 'brute' : rand(s) < runnerShare(hardness(s)) ? 'runner' : 'walker')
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
  s.nextSpawnAt = s.t + (first ? 0.35 : gap(hardness(s))) * between(s, 0.7, 1.3)
}

/** Metres a second in the water: breaststroke, and the crawl of the quick ones. */
const speed = (g: Ghoul): number => (g.kind === 'runner' ? 2.2 : g.kind === 'brute' ? 0.95 : 0.85 * g.pace)
const OVER_SEC: Record<GhoulKind, number> = { walker: 1.3, runner: 0.8, brute: 1.9 }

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
  const v = speed(g) * DT * (w.south ? 1 : -1)
  g.z += v
  g.x += (laneX(w.lane, w.south) - g.x) * Math.min(1, 2.2 * DT)
  g.gait += Math.abs(v)
  g.yaw = w.south ? Math.PI : 0
  const end = w.south ? POOL.z1 - 0.7 : POOL.z0 + 0.7
  if (w.south ? g.z < end : g.z > end) return true
  w.left--
  if (w.left > 0) w.south = !w.south
  else {
    over(g.x, w.south ? POOL.z1 + 0.6 : POOL.z0 - 0.6)
    events.push({ type: 'out', id: g.id, at: { x: g.x, y: 0.5, z: g.z } })
  }
  return true
}


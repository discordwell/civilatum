// Where the player's ears are. Pure: the state goes in, filter and level targets for each bus come out.
// Stereo is gameplay: the work laptop is on the left, the home laptop on the right. The one you are not
// looking at is a little muffled but always audible; from the hallway the whole room is behind a door.
import { DAY_START_MIN, WORK_END_MIN } from '../../sim/types'
import type { Busy, GameState, Phase, View } from '../../sim/types'
import { agentsUrgency } from '../../sim/systems/agents'
import { incidentUrgency } from '../../sim/systems/incident'
import { workSilent, workUrgency } from '../../sim/systems/work'
import { inApartment } from '../../sim/world'

/** How far left (work) and right (home) the laptops sit. */
export const LAPTOP_PAN = 0.75

export interface BusTarget {
  /** Lowpass cutoff in Hz. */
  cutoff: number
  gain: number
}

export interface Mix {
  work: BusTarget
  home: BusTarget
  /** Everything in the room, laptops included. Muffled when you are out in the hallway. */
  room: BusTarget
  music: BusTarget
}

/** What the mix depends on. The sound bench sets these by hand. */
export interface Listener {
  view: View
  /** 0 in your room .. 1 out of it (the hallway and beyond); in between while going through your door. */
  hallway: number
  /** Up and away from both laptops (at the fridge, at the door). */
  away: boolean
  paused: boolean
  phase: Phase
}

/** Busy away from both laptops (up at the fridge, at the door), as opposed to on the way somewhere. */
const UP_FROM_THE_DESK: Record<Busy['kind'], boolean> = { eating: true, delivery: true, favor: true, sitting: false, door: false, stairs: false }

const outside = (v: View): number => (inApartment(v) ? 0 : 1)

export function listenerOf(s: GameState): Listener {
  const p = s.player
  let hallway = outside(p.view)
  if (p.busy?.kind === 'door') {
    // Out through your door, or back in through it; any other door keeps you out.
    const done = 1 - p.busy.remaining / Math.max(0.01, p.busy.total)
    hallway += (outside(p.busy.then) - hallway) * done
  }
  const away = p.busy !== null && UP_FROM_THE_DESK[p.busy.kind]
  return { view: p.view, hallway: clamp01(hallway), away, paused: s.clock.paused || s.job.call !== null, phase: s.clock.phase }
}

const OPEN = 20000
const MUFFLED = 1600 // "a little muffled": the tune survives, the sparkle goes
const HALLWAY = 300 // through a door
const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x)
/** Geometric blend: filters are heard in octaves, not hertz. */
const glide = (open: number, shut: number, amount: number) => open * (shut / open) ** clamp01(amount)

/** 1 = you are looking right at this laptop, 0 = it is behind you. */
function facing(l: Listener, laptop: 'work' | 'home'): number {
  if (l.away) return 0.3
  if (l.view === laptop) return 1
  if (l.view === 'work' || l.view === 'home') return 0
  return 0.5 // leaning back in the room, or out in the hallway (the room filter does the rest)
}

export function mixFor(l: Listener): Mix {
  const laptop = (side: 'work' | 'home'): BusTarget => {
    const f = facing(l, side)
    return { cutoff: glide(OPEN, MUFFLED, 1 - f), gain: 0.72 + 0.28 * f }
  }
  const h = l.hallway
  const music: BusTarget = l.paused
    ? { cutoff: 700, gain: 0.45 }
    : { cutoff: glide(OPEN, 900, h), gain: 1 - 0.35 * h }
  return { work: laptop('work'), home: laptop('home'), room: { cutoff: glide(OPEN, HALLWAY, h), gain: 1 - 0.5 * h }, music }
}

// ---------- adaptive music inputs ----------

/** What the music listens to. The sound bench sets these by hand. */
export interface MusicInputs {
  phase: Phase
  /** 0..1, how loudly everything wants you at once. */
  urgency: number
  /** 0..1 through the day, from 9:00 to bedtime. */
  dayFrac: number
  /** After 5:00 PM: the evening progression. */
  evening: boolean
  /** In-game minutes until bedtime: the clock starts ticking near the end. */
  bedtimeIn: number
  tier: number
}

/** 0..1: any one emergency is enough to make it loud; agents alone count for less. */
export function totalUrgency(work: number, incident: number, agents: number): number {
  return 1 - (1 - clamp01(work)) * (1 - clamp01(incident)) * (1 - 0.7 * clamp01(agents))
}

export function musicInputsOf(s: GameState): MusicInputs {
  const c = s.clock
  const span = Math.max(1, c.bedtime - DAY_START_MIN)
  // (user, 2026-11-27) A locked work laptop tells you nothing, so the music cannot tell you how bad it is either.
  const silent = workSilent(s)
  return {
    phase: c.phase,
    urgency: totalUrgency(silent ? 0 : workUrgency(s), silent ? 0 : incidentUrgency(s), agentsUrgency(s)),
    dayFrac: clamp01((c.minute - DAY_START_MIN) / span),
    evening: c.minute >= WORK_END_MIN,
    bedtimeIn: c.bedtime - c.minute,
    tier: s.project.tier,
  }
}

/** Where the music's energy is heading: mostly urgency, plus a little as the day runs out. */
export function targetIntensity(m: MusicInputs): number {
  return clamp01(m.urgency * 0.85 + 0.15 * m.dayFrac)
}

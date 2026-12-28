import { DT, configOf, driveTime, goalStamps, on } from './core'
import type { BugId, CarBuild, DriveState, GoalProgress, TestState, Toast } from './types'

// The words a build's HUD shows, as pure functions, so a bug in the HUD (timerHours) is a change you can test, and the
// engine can know a bug is on screen exactly while the HUD shows it.

/**
 * What a HUD can read out while driving. `clock`: Cone Rally's lap time. `left`: the seconds the playtest has left, where
 * the build has no clock of its own to get wrong (timerHours). `family`: who is aboard, with whoever fell off struck out.
 */
export type Readout = 'clock' | 'left' | 'gates' | 'score' | 'trickPopup' | 'fuel' | 'storm' | 'family'

/** The readouts each build's HUD has. A bug in a readout is on screen exactly while the readout is (agree.ts checks it). */
export const READOUTS: Record<CarBuild, readonly Readout[]> = {
  baseplate: [],
  trailWest: ['fuel'],
  carGame: [],
  coneRally: ['clock', 'gates'],
  flipLot: ['left', 'score', 'trickPopup'],
  lastExit: ['left', 'fuel', 'storm', 'family'],
}

export const shows = (s: DriveState, r: Readout): boolean => READOUTS[s.build].includes(r)

/**
 * The bugs a readout gives away now. The HUD marks the readout with them and the engine counts them while it shows, so
 * the two read one answer (verify-builds-w2-r1 found gatesShuffled's counter wrong on screen and not counted).
 */
export function readoutBugs(s: DriveState, r: Readout): BugId[] {
  switch (r) {
    case 'clock':
      return on(s, 'timerHours') ? ['timerHours'] : []
    case 'left':
      return on(s, 'timerHours') && !s.goalReached && !s.closing ? ['timerHours'] : []
    case 'gates':
      return s.glitch.gatesWrong ? ['gatesShuffled'] : []
    case 'score':
      return s.score < 0 ? ['scoreNegative'] : []
    case 'trickPopup':
      return [...(trickPopup(s)?.bugs ?? [])]
    case 'fuel':
      return fuelPercent(s.fuel) > 100 ? ['fuelBackwards'] : []
    case 'storm':
      return s.storm.dir < 0 ? ['stormAhead'] : []
    case 'family':
      // Once Grandma falls off, the family row shows her struck out for the rest of the drive.
      return s.family.some((p) => p.name === 'Grandma' && p.out) ? ['grandmaRoof'] : []
  }
}

/** The horn sounds while driving, and its bubble blinks HONK over the car (hornStuck is on screen all that time). */
export const honking = (s: DriveState): boolean => s.phase === 'drive' && s.hornOn

/**
 * What the bubble over the car says this tick: the horn blinks HONK three times a second from the tick it starts (so
 * a stuck horn shows the moment the drive does); a dog at the wheel barks.
 */
export function bubbleWord(s: DriveState): 'HONK' | 'WOOF' | null {
  if (s.phase !== 'drive') return null
  // A third of a second is 20 ticks; the nudge keeps a sum of 1/60 s steps from landing just short of a boundary.
  const lit = Math.floor((s.t - s.hornAt) * 3 + 1e-6) % 2 === 0
  return honking(s) && lit ? 'HONK' : dogBarks(s) ? 'WOOF' : null
}

/** How long a toast stays up, and Flip Lot's trick popup. */
export const TOAST_SECONDS = 2.2
export const POPUP_SECONDS = 1.6

/**
 * The toasts the HUD shows now: the newest three still fresh, none while packing or once the end card is up. Where the
 * build has a trick popup, a trick's toast is left out: the popup says it bigger.
 */
export function cornerToasts(s: TestState): Toast[] {
  if (s.phase === 'over' || s.phase === 'pack') return []
  const popup = s.build === 'flipLot'
  return s.toasts.filter((x) => s.t - x.t < TOAST_SECONDS && x.t <= s.t && !(popup && x.trick)).slice(-3)
}

/** The newest trick while it is fresh, for the middle of the stunt HUD, with the bugs its line gives away. */
export function trickPopup(s: DriveState): { t: number; name: string; points: number; combo: number; bugs: readonly BugId[] } | null {
  if (!shows(s, 'trickPopup') || s.phase === 'over') return null
  for (let i = s.toasts.length - 1; i >= 0; i--) {
    const x = s.toasts[i]!
    if (s.t - x.t >= POPUP_SECONDS) return null
    if (x.trick) return { t: x.t, ...x.trick, combo: s.combo, bugs: x.bugs ?? [] }
  }
  return null
}

const pad = (n: number) => String(Math.floor(n)).padStart(2, '0')

/** timerHours: someone formatted seconds as hours, and kept the hundredths as a fourth field. */
const inHours = (secs: number): string => `0:00:${pad(secs / 60)}:${pad(secs % 60)} h`

/** Cone Rally's lap time. */
export function clockText(s: DriveState): string {
  const secs = s.t - s.lap.startT
  if (on(s, 'timerHours')) return inHours(secs)
  // Whole tenths first, so 3.4999999 from adding up 1/60 s ticks reads 3.5.
  const tenths = Math.round(secs * 10)
  return `${Math.floor(tenths / 600)}:${pad((tenths / 10) % 60)}.${tenths % 10}`
}

/** The gate counter: "2/3", then where to go once they are all passed. */
export function gateText(s: DriveState): string {
  return !s.glitch.gatesWrong && s.lap.passed >= lapGates(s) ? 'FINISH' : `${s.lap.passed}/${lapGates(s)}`
}

/** The gates a lap passes before its finish on the lot (the finish ends the lap); every checkpoint on the highway. */
const lapGates = (s: DriveState): number => (configOf(s).world === 'lot' ? s.gates.length - 1 : s.gates.length)


/**
 * A whole number with commas between thousands: 12,345. Not toLocaleString: the first call to it in a page loads the
 * locale's number data, about 5 ms, and in the builds whose HUD shows no big number that first call was the end card's.
 */
export function thousands(n: number): string {
  const whole = Math.round(n)
  const digits = String(Math.abs(whole)).replace(/\B(?=(\d{3})+$)/g, ',')
  return whole < 0 ? `-${digits}` : digits
}

/** dogDriving: the dog at the wheel barks for most of a second every three. */
export function dogBarks(s: DriveState): boolean {
  const atWheel = s.family.some((p) => p.name === 'Dog' && p.seat === 0 && !p.out)
  return atWheel && s.phase === 'drive' && driveTime(s) % 3 < 0.8
}

/** Metres from home on the highway. */
export const distanceFromHome = (s: DriveState): number => Math.max(0, Math.round(s.car.pos[2] - s.startZ))

/**
 * How far the drive got toward its goal, in the goal's own unit, for the playtest's report: the metres of the way to
 * the green pad (the way less what is left of it), gates passed of those before the lap's finish, points of the
 * target, stops reached, metres from home of the safe zone's. The Baseplate has no goal: nothing of nothing.
 */
export function goalProgress(s: DriveState): GoalProgress {
  const goal = configOf(s).goal
  switch (goal.kind) {
    case 'none':
      return { have: 0, need: 0 }
    case 'reach': {
      const flag = s.props.find((p) => p.kind === 'flag')
      const at = flag ? flag.pos : [0, 0, goal.z]
      const need = Math.round(Math.hypot(at[0] - s.spawn.pos[0], at[2] - s.spawn.pos[2]))
      const left = Math.hypot(at[0] - s.car.pos[0], at[2] - s.car.pos[2])
      return { have: s.goalReached ? need : Math.max(0, Math.min(need, Math.round(need - left))), need }
    }
    case 'lap': {
      // The gates before the finish, as the HUD's counter reads them (gateText; verify-playtest-w3k-r2: the HUD read
      // "GATE 0/3" and the report "1 of 4 gates").
      const need = lapGates(s)
      return { have: s.goalReached ? need : s.lap.passed, need }
    }
    case 'score':
      return { have: Math.round(s.score), need: goal.target }
    case 'stops':
      return { have: Math.min(s.stops.reached, goal.count), need: goal.count }
    case 'distance':
      return { have: distanceFromHome(s), need: goal.target }
  }
}

/**
 * The playtest's clock in words, for either game: the seconds left (`low` for the last ten); once the goal is reached,
 * that its stamps are kept (or that a bug showed and none is) and what Esc does now, or, with nothing left to find, when
 * it ends; once a filed bug holds the car for good, that the test is done.
 */
export function testClock(s: TestState): { big: string; small: string; low: boolean } {
  const c = s.closing
  const ends = c ? `Ends in ${Math.max(1, Math.ceil((c.tick - s.tick) * DT - 1e-6))} s` : ''
  if (c?.why === 'held') return { big: 'Test done', small: `A filed bug holds the car. ${ends}`, low: false }
  if (s.goalReached) {
    const kept = goalStamps(s).length > 0 ? 'Stamps kept' : s.stampable.length === 0 ? 'Nothing to stamp' : 'A bug showed: no stamp'
    return { big: 'Goal reached', small: `${kept}. ${c ? ends : 'Esc ends the test'}`, low: false }
  }
  const left = Math.max(0, Math.ceil(configOf(s).seconds - driveTime(s) - 1e-6))
  const hours = on(s, 'timerHours')
  return { big: hours ? inHours(left) : String(left), small: hours ? 'left' : 's left', low: left <= 10 }
}

/** Metres to the next stop, or null past the last one. */
export function toNextStop(s: DriveState): number | null {
  const next = s.stops.at[s.stops.reached]
  return next === undefined ? null : Math.max(0, Math.round(next - (s.car.pos[2] - s.startZ)))
}

/** The fuel gauge's number, in percent. fuelBackwards is on screen once this number climbs, not when the tank does. */
export const fuelPercent = (fuel: number): number => Math.round(fuel * 100)

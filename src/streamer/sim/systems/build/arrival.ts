// What the build puts on the stream by itself: a new version's title, some seconds over whatever is on, once nothing there
// would mind; and a playtest's stamps, falling one by one on its last picture. The desk draws both from here, and neither
// comes over the other.
import { FINISHED_TIER } from '../../../builds/ladder'
import type { Tier } from '../../../builds'
import { afterwards } from '../../afterwards'
import type { GameState } from '../../types'
import { emit } from '../../util'
import { showingTurn } from '../agents/jobs'
import { openMoment } from '../audience'
import { CLOCK } from '../clock'
import { shownOn } from '../desk'
import { bigWinOn } from '../gacha'
import { handsOnGame, midLine } from '../senses'
import { BUILD } from './tuning'
import type { Arrival, TestResult } from './types'

// ---------- a new build's title ----------

/** The build the desk shows and chat talks about: the one being played, and the last one until the new one's title is up. */
export function shownTier(s: GameState): Tier {
  if (afterwards(s)) return FINISHED_TIER
  const { playtest, arrival, tier } = s.build
  return playtest?.tier ?? (arrival && arrival.at === null ? arrival.from : tier)
}

/** The title on the stream now. */
export const titleUp = (s: GameState): (Arrival & { at: number }) | null => {
  const a = s.build.arrival
  return a && a.at !== null ? { ...a, at: a.at } : null
}

/** A build has come and he has not had its window on the stream since: its tile asks for him. */
export const unopened = (s: GameState): boolean => s.build.arrival === null && s.build.opened < s.build.tier

/** In the middle of a wave with the hands on it: the title waits for the round to end. */
const inWave = (s: GameState): boolean =>
  handsOnGame(s) === 'deadwatch' && s.audience.share.deadwatch > 0 && s.deadwatch.last !== null && s.deadwatch.last.phase !== 'over'

/** Nothing on the stream minds some seconds of something else: he plays nothing just now, and it is calm. */
export const breather = (s: GameState): boolean => s.build.playtest === null && !inWave(s) && calm(s)

/** No stamps falling, no light, no show, no wrong turn to steer, nobody typing, and chat not walking out. He may be playing. */
export function calm(s: GameState): boolean {
  const { agents, lights, clock } = s
  return (
    ceremony(s) === null &&
    s.happening.on === null &&
    lights.on === null &&
    bigWinOn(s) === null &&
    s.audience.deadSec === 0 &&
    !agents.terminals.some((t) => t.scene !== null || showingTurn(t.job)) &&
    clock.sec - agents.lastKeyAt > BUILD.typedSec &&
    !midLine(s) &&
    clock.sec + BUILD.titleSec < CLOCK.liveSec
  )
}

/** The title comes up now. For the stream this is when the build arrives. */
export function reveal(s: GameState, a: Arrival): void {
  a.at = s.clock.sec
  emit(s, { type: 'build/title', tier: a.tier })
  openMoment(s, { kind: 'tier', valence: 1, size: 5 })
}

export function tickArrival(s: GameState): void {
  const b = s.build
  if (b.arrival && b.arrival.at === null && breather(s)) reveal(s, b.arrival)
  if (b.arrival && b.arrival.at !== null && s.clock.sec - b.arrival.at >= BUILD.titleSec) b.arrival = null
  if (b.arrival === null && shownOn(s.desk).includes('roblox')) b.opened = b.tier
}

// ---------- the stamps ----------

/** He got to the end and there was nothing left to test in it: that is a stamp too. After 90 s of falling a stranger had read "Nothing new to test." (2026-12-29). */
export const onlyWon = (r: TestResult): boolean => r.goalReached && r.stamped.length + r.found.length === 0 && !r.ships

/**
 * When each stamp lands, in seconds after the report: the features that came through, the bugs he reported, and, when that
 * was the last thing to test in the whole game, one more over them all.
 */
export function stampTimes(r: TestResult): number[] {
  if (onlyWon(r)) return [BUILD.stampFrom]
  const times = [...r.stamped, ...r.found].map((_, i) => BUILD.stampFrom + i * BUILD.stampSec)
  return r.ships ? [...times, BUILD.stampFrom + times.length * BUILD.stampSec + BUILD.shipsSec] : times
}

/** When the one line after them comes, in seconds after the report. */
export const lineAt = (r: TestResult): number => (stampTimes(r).at(-1) ?? 0) + BUILD.stampFrom

/** The playtest whose stamps are falling, or whose one line stands, now. */
export function ceremony(s: GameState): TestResult | null {
  const r = s.build.lastTest
  if (!r || afterwards(s) || s.build.playtest || r.ended === 'stream' || r.day !== s.clock.day) return null
  const age = s.clock.sec - r.at
  return age >= 0 && age < lineAt(r) + BUILD.resultSec ? r : null
}

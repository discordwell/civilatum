// What the build says outside the Roblox window's game: the last playtest's report as the sim filed it (shown in the
// window until the next playtest), refusals and reports as private toasts when the window cannot be seen, and a new
// build as a moment: a chime, a toast with the keys that put it on stream, the window's banner and the top bar's meter
// lit for a few seconds. One subscription, made when this module loads, as the terminals' is.
import { PIVOT, TIERS } from '../../../builds'
import type { Tier } from '../../../builds'
import { PIVOT_TEXT } from '../../../content/screens'
import type { TestResult } from '../../../sim/systems/build/types'
import { onAir, windowOf } from '../../../sim/systems/desk'
import type { GameEvent, GameState } from '../../../sim/types'
import { PROJECT } from '../../panes'
import { onEvents } from '../../store'
import { toast } from '../../toasts'
import { chime } from './chime'

/** The report stays up this long (clock seconds) unless closed or a new playtest starts. */
export const REPORT_SEC = 20

/** The report the player closed with its ×: the window's own memory, not the run's. */
let closed: TestResult | null = null

/** The last playtest the sim filed (build.lastTest), while the window shows it: today, for REPORT_SEC, until closed. */
export function lastReport(s: GameState): TestResult | null {
  const last = s.build.lastTest
  if (!last || last.day !== s.clock.day || s.build.playtest || sameTest(last, closed)) return null
  const age = s.clock.sec - last.at
  return age >= 0 && age < REPORT_SEC ? last : null
}

const sameTest = (a: TestResult, b: TestResult | null): boolean => b !== null && a.day === b.day && a.at === b.at

export function closeReport(s: GameState): void {
  closed = s.build.lastTest
}

/** A new build stays news this long (clock seconds): the window's banner and the meter's glow. */
export const NEWS_SEC = 6

let news: { tier: Tier; at: number; day: number; word?: string } | null = null

/** The build that just arrived, while it is news. */
export function newBuild(s: GameState): { tier: Tier; at: number; word?: string } | null {
  if (!news || news.day !== s.clock.day || news.tier !== s.build.tier) return null
  const age = s.clock.sec - news.at
  return age >= 0 && age < NEWS_SEC ? news : null
}

/** Nobody can see the Roblox window's game: it is minimized, or another tab is in front of it. */
const hidden = (s: GameState): boolean => {
  const w = windowOf(s.desk, 'roblox')
  return !w || w.minimized || w.active !== 'roblox'
}
const streamed = (s: GameState): boolean => (onAir(s.desk).panes.roblox ?? 0) > 0

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`

/** What the player is told with a new build: what to press for chat's first look at it. */
const firstLook = (s: GameState): string =>
  streamed(s) ? "It's on stream. Play it for chat's first look." : "Alt+8 puts it on stream. Play it for chat's first look."

/** The day the mouse arrives, the one word on where the car games went. */
const pivotLine = (closed: number): string =>
  closed === 0 ? PIVOT_TEXT.none : closed === 1 ? PIVOT_TEXT.one : PIVOT_TEXT.more.replace('{n}', String(closed))

export function onBuildEvent(ev: GameEvent, s: GameState): void {
  switch (ev.type) {
    case 'build/window':
      if (s.clock.phase === 'live' && hidden(s))
        toast({ title: 'The Roblox window is here', detail: `${PROJECT}'s Baseplate. Alt+8 puts it on stream.` })
      return
    case 'build/tier':
      news = { tier: ev.tier, at: s.clock.sec, day: s.clock.day }
      chime(ev.tier)
      // What went with the mouse's arrival is said once, below.
      if (ev.tier !== PIVOT) toast({ title: `New build: ${TIERS[ev.tier]!.title}`, detail: firstLook(s), tone: 'good' })
      return
    case 'build/pivot':
      // On the window's own banner, big, where the car game was a moment ago; as a toast when nobody can see it there.
      if (news && !hidden(s)) news = { ...news, word: pivotLine(ev.closed) }
      else toast({ title: pivotLine(ev.closed), detail: `New build: ${TIERS[PIVOT]!.title}. ${firstLook(s)}`, tone: 'good' })
      return
    case 'build/report':
      if (hidden(s))
        toast({
          title: 'Playtest report',
          detail: `${plural(ev.found.length, 'bug')} filed, ${plural(ev.stamped.length, 'feature')} stamped`,
          tone: ev.stamped.length > 0 ? 'good' : 'info',
        })
      return
    case 'build/refused':
      toast({ title: ev.why, tone: 'wait' })
      return
  }
}

let installed = false

export function installBuildEvents(): void {
  if (installed) return
  installed = true
  onEvents(onBuildEvent)
}

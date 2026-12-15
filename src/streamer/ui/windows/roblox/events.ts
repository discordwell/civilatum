// What the build says outside the Roblox window's game: the last playtest's report as the sim filed it (shown in the
// window until the next playtest), refusals and reports as private toasts when the window cannot be seen, and a new
// build as a moment: a chime, a toast with the keys that put it on stream, the window's banner and the top bar's meter
// lit for a few seconds. One subscription, made when this module loads, as the terminals' is.
import { TIERS } from '../../../builds'
import type { BugId, FeatureId, Tier } from '../../../builds'
import { onAir, windowOf } from '../../../sim/systems/desk'
import type { GameEvent, GameState } from '../../../sim/types'
import { PROJECT } from '../../panes'
import { onEvents } from '../../store'
import { toast } from '../../toasts'
import { chime } from './chime'

/** A playtest's report as filed: bugs found, features stamped, fixes that did not hold. `at` is the clock sec. */
export interface Filed {
  found: BugId[]
  stamped: FeatureId[]
  back: BugId[]
  at: number
  day: number
}

/** The report stays up this long (clock seconds) unless closed or a new playtest starts. */
export const REPORT_SEC = 20

let last: Filed | null = null

export function lastReport(s: GameState): Filed | null {
  if (!last || last.day !== s.clock.day || s.build.playtest) return null
  const age = s.clock.sec - last.at
  return age >= 0 && age < REPORT_SEC ? last : null
}

export function closeReport(): void {
  last = null
}

/** A new build stays news this long (clock seconds): the window's banner and the meter's glow. */
export const NEWS_SEC = 6

let news: { tier: Tier; at: number; day: number } | null = null

/** The build that just arrived, while it is news. */
export function newBuild(s: GameState): { tier: Tier; at: number } | null {
  if (!news || news.day !== s.clock.day || news.tier !== s.build.tier) return null
  const age = s.clock.sec - news.at
  return age >= 0 && age < NEWS_SEC ? news : null
}

const hidden = (s: GameState): boolean => windowOf(s.desk, 'roblox')?.minimized ?? true
const streamed = (s: GameState): boolean => (onAir(s.desk).panes.roblox ?? 0) > 0

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`

/** What the player is told with a new build: what to press for chat's first look at it. */
function newBuildToast(s: GameState, tier: Tier): { title: string; detail: string } {
  return {
    title: `New build: ${TIERS[tier]!.title}`,
    detail: streamed(s)
      ? "It's on stream. Play it for chat's first look."
      : "Alt+8 puts it on stream. Play it for chat's first look.",
  }
}

export function onBuildEvent(ev: GameEvent, s: GameState): void {
  switch (ev.type) {
    case 'build/window':
      if (s.clock.phase === 'live' && hidden(s))
        toast({ title: 'The Roblox window is here', detail: `${PROJECT}'s Baseplate. Alt+8 puts it on stream.` })
      return
    case 'build/tier':
      news = { tier: ev.tier, at: s.clock.sec, day: s.clock.day }
      chime(ev.tier)
      toast({ ...newBuildToast(s, ev.tier), tone: 'good' })
      return
    case 'build/playtest':
      last = null
      return
    case 'build/report':
      last = { found: ev.found, stamped: ev.stamped, back: ev.back, at: s.clock.sec, day: s.clock.day }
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

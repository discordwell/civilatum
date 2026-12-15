// What the build says outside the Roblox window's game: the last playtest's report as the sim filed it (shown in the
// window until the next playtest), and refusals and reports as private toasts when the window cannot be seen. One
// subscription, made when this module loads, as the terminals' is.
import type { BugId, FeatureId } from '../../../builds'
import { windowOf } from '../../../sim/systems/desk'
import type { GameEvent, GameState } from '../../../sim/types'
import { onEvents } from '../../store'
import { toast } from '../../toasts'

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

const hidden = (s: GameState): boolean => windowOf(s.desk, 'roblox')?.minimized ?? true

const plural = (n: number, one: string): string => `${n} ${one}${n === 1 ? '' : 's'}`

export function onBuildEvent(ev: GameEvent, s: GameState): void {
  switch (ev.type) {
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

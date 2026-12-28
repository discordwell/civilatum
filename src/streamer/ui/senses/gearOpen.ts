// The gear check, open or not, and the sense it opened on. The stream waits while it is open, so that Tab, Enter and the
// arrows of a browser are its own, and goes on when it closes, unless it was paused before.
import type { Action, GameState } from '../../sim/types'
import type { SenseKind } from './fakes'

let open: { sense: SenseKind; resume: boolean } | null = null

/** The sense it is open on, or null. */
export const gearOpen = (): SenseKind | null => open?.sense ?? null

export function openGear(s: GameState, sense: SenseKind = 'voice'): Action[] {
  open = { sense, resume: !s.clock.paused }
  return [{ type: 'clock/pause', paused: true }]
}

export function closeGear(): Action[] {
  const paused = !open?.resume
  open = null
  return [{ type: 'clock/pause', paused }]
}

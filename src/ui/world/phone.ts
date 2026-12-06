// (user, 2026-12-06) The way to Hungr from anywhere you are: the HUD's hunger readout, while you are hangry, opens the
// phone. The phone works where you stand, so at a laptop it stands you up first; the world (WorldView) opens the phone
// once it is drawn, which at a laptop is the moment you stand.
import { isSeat } from '../../sim/world'
import { sfx } from '../audio'
import { lookAt } from '../shell/keys'
import { act, getState } from '../store'

let wanted = false
const subs = new Set<() => void>()

/**
 * Open the phone where you stand: at a laptop, stand up first; on a trip a click started, stop where you are. Hands
 * busy (eating, a door, the stairs, sitting down) it buzzes and opens nothing.
 */
export function openPhone(): void {
  const s = getState()
  if (s.clock.phase !== 'day' || s.clock.paused) return
  if (s.player.busy) return sfx('deny')
  if (isSeat(s.player.view)) {
    lookAt('room')
    if (isSeat(getState().player.view)) return
  } else if (s.player.goTo) {
    // Stop where you are, as an arrow does (shell/keys stop): the phone shuts on the move.
    act({ type: 'player/walk', dir: 1 })
    act({ type: 'player/walk', dir: 0 })
  }
  sfx('open')
  wanted = true
  for (const f of subs) f()
}

/** True once, for the world to open the phone: a request is waiting. */
export function takePhone(): boolean {
  const w = wanted
  wanted = false
  return w
}

/** Called on each request, while the world is drawn. */
export function onPhone(f: () => void): () => void {
  subs.add(f)
  return () => {
    subs.delete(f)
  }
}

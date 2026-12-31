// The desk system: what is on the stream lives in the sim, so it is pure, saved and bot-playable. The rules are in
// layout.ts; this wraps them as a system and says when the stream cut to something else.
import type { Action, GameState, System } from '../../types'
import { emit } from '../../util'
import { dayOne } from '../../dayOne'
import { addPane as addTo, afterDesk, applyDeskAction, dayOneDesk, shownOn } from './layout'
import type { DeskAction, PaneId } from './types'

export { CUTS, beforeMail, PANE_KINDS, SOURCES, deskProblems, hasPane, isGamePane, kindOf, layoutOf, letterOpen, noSources, onAir, rowOf, shownOn } from './layout'

const isDesk = (a: Action): a is DeskAction => a.type.startsWith('desk/')

export const deskSystem: System = {
  id: 'desk',
  init(s) {
    s.desk = dayOneDesk()
  },
  onDayStart(s) {
    if (s.clock.day !== 2) return
    s.desk.air = []
    s.desk.faceFills = false
    s.desk.focus = 'chat' // until the first terminal opens (agents), which takes the keys
  },
  handle(s, a) {
    if (!isDesk(a)) return false
    if (dayOne(s) && (a.type === 'desk/layout' || a.type === 'desk/cut')) return true // one thing at a time on the first day
    if (s.clock.phase !== 'offline' && s.clock.phase !== 'live') return true
    const before = [...shownOn(s.desk)] // the action changes the list itself
    applyDeskAction(s.desk, a)
    const now = shownOn(s.desk)
    if (now.join() !== before.join()) {
      const fresh = now.filter((p) => !before.includes(p))
      emit(s, { type: 'desk/cut', came: fresh.find((p) => p === s.desk.focus) ?? fresh[0] ?? null })
    }
    return true
  },
}

/** Your face fills the stream, or goes back to its corner. */
export function fillFace(s: GameState, fill: boolean): void {
  if (s.desk.faceFills !== fill) applyDeskAction(s.desk, { type: 'desk/show', pane: 'facecam' })
}

/** The keys go to `pane`, whoever has them: day 1's lessons take them and give them back. */
export function giveKeys(s: GameState, pane: PaneId): void {
  if (s.desk.focus !== pane) applyDeskAction(s.desk, { type: 'desk/focus', pane })
}

/** The desk of the days after his game is out (sim/afterwards.ts). */
export const goesOnDesk = (s: GameState): void => afterDesk(s.desk)

/** A pane appears on the desk: the Roblox window with the first build, a terminal as it opens. The first terminal has the keys. */
export function addPane(s: GameState, pane: PaneId): void {
  addTo(s.desk, pane)
  if (pane === 'term:1') s.desk.focus = pane
}

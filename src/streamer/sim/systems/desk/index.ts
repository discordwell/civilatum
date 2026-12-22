// The desk system: the layout lives in the sim, so it is pure, saved and bot-playable (SPEC 8). The rules are in
// layout.ts; this wraps them as a system and says when the frame cut to something else.
import type { Action, GameState, System } from '../../types'
import { emit } from '../../util'
import { dayOne } from '../../dayOne'
import { addPane as addTo, applyDeskAction, dayOneDesk, defaultDesk, onAir, removePane as removeFrom, windowOf } from './layout'
import type { DeskAction, PaneId } from './types'

export { COLS, ROWS } from './types'
export { KINDS, PRESETS } from './tuning'
export { SOURCES, camCorner, deskProblems, firstFree, inFrame, kindOf, noSources, onAir, panesOf, rectPx, windowOf, zoneRect } from './layout'

/** The panes on air, as a key that changes exactly when the frame shows something else. */
const airKey = (s: GameState): string => {
  const panes = onAir(s.desk).panes
  return (Object.keys(panes) as PaneId[]).filter((p) => (panes[p] ?? 0) > 0).sort().join(',')
}

const isDesk = (a: Action): a is DeskAction => a.type.startsWith('desk/')

export const deskSystem: System = {
  id: 'desk',
  init(s) {
    s.desk = dayOneDesk()
  },
  onDayStart(s) {
    if (s.clock.day === 2) s.desk = defaultDesk()
  },
  handle(s, a) {
    if (!isDesk(a)) return false
    if (dayOne(s) && (a.type === 'desk/preset' || a.type === 'desk/frame')) return true // one layout, and it holds still
    if (s.clock.phase !== 'bench' && s.clock.phase !== 'live') return true
    const before = airKey(s)
    const refused = applyDeskAction(s.desk, a)
    if (refused) emit(s, { type: 'desk/refused', why: refused })
    else if (airKey(s) !== before) emit(s, { type: 'desk/cut' })
    return true
  },
}

/** His face fills the stream, or goes back to its corner. */
export function fillFace(s: GameState, fill: boolean): void {
  const w = windowOf(s.desk, 'facecam')
  const f = s.desk.frame
  if (!w) return
  const filled = !w.minimized && w.rect.c === f.c && w.rect.r === f.r && w.rect.w === f.w && w.rect.h === f.h
  if (filled !== fill) applyDeskAction(s.desk, { type: 'desk/show', pane: 'facecam' })
}

/** A pane appears on the desk: the Roblox window with the first build, a terminal when the harness opens one. */
export function addPane(s: GameState, pane: PaneId): void {
  addTo(s.desk, pane)
}

/** A pane leaves the desk: a terminal whose run ended. */
export function removePane(s: GameState, pane: PaneId): void {
  removeFrom(s.desk, pane)
}

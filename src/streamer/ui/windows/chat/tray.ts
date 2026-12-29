// The order of chat's tray on screen, and how Up and Down walk it. The cards are drawn in this order and the keys move
// through it, so the two cannot disagree (verify-hands-w3h-r1: Down moved the selection up).
import type { Ask, Rainbow } from '../../../sim/systems/chat/types'
import { openLine } from '../../../sim/systems/guests'
import { askedNow } from '../../../sim/systems/happening'
import type { Action, GameState } from '../../../sim/types'

/**
 * The open ask, unless a guest's line stands before it, and the rainbow name, top to bottom. The tray sits on the Say row and grows upward, so a card that
 * arrives goes on top: the cards already waiting hold still under the pointer (play-first10: a rainbow name arriving
 * under the asks lifted the replies 84 px between the aim and the click, which hit the name's card instead).
 * While those who have just come wait for a word the name does not stand beside them, and its time stands still.
 */
export function trayCards(s: GameState): (Ask | Rainbow)[] {
  const { ask, rainbow } = s.chat
  return [openLine(s) ? null : ask, askedNow(s) ? null : rainbow].filter((x) => x !== null).sort((a, b) => b.id - a.id)
}

/**
 * What Up (-1) or Down (+1) selects: the card drawn above or below the selected one, round from the end to the start.
 * With none selected, Down takes the top card and Up the bottom one.
 */
export function trayStep(s: GameState, dir: 1 | -1): Action | null {
  const ids = trayCards(s).map((x) => x.id)
  if (ids.length === 0) return null
  const { selected } = s.chat
  const at = selected === null ? -1 : ids.indexOf(selected)
  const id = at < 0 ? ids[dir > 0 ? 0 : ids.length - 1]! : ids[(at + dir + ids.length) % ids.length]!
  return { type: 'chat/select', id }
}

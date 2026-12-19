// The order of chat's tray on screen, and how Up and Down walk it. The cards are drawn in this order and the keys move
// through it, so the two cannot disagree (verify-hands-w3h-r1: the tray was drawn newest on top while Up and Down sent
// the sim's chat/cycle, which walks the asks oldest first and then the rainbow name, so Down moved the selection up).
import type { Ask, ChatState, Rainbow } from '../../../sim/systems/chat/types'
import type { Action } from '../../../sim/types'

/**
 * Every open ask and the rainbow name, top to bottom. The tray sits on the Say row and grows upward, so a card that
 * arrives goes on top: the cards already waiting hold still under the pointer (play-first10: a rainbow name arriving
 * under the asks lifted the replies 84 px between the aim and the click, which hit the name's card instead).
 */
export function trayCards(c: ChatState): (Ask | Rainbow)[] {
  return [...c.asks, ...(c.rainbow ? [c.rainbow] : [])].sort((a, b) => b.id - a.id)
}

/**
 * What Up (-1) or Down (+1) selects: the card drawn above or below the selected one, round from the end to the start.
 * With none selected, Down takes the top card and Up the bottom one. Asks a short chat leaves off screen count too:
 * selected, one comes to the front.
 */
export function trayStep(c: ChatState, dir: 1 | -1): Action | null {
  const ids = trayCards(c).map((x) => x.id)
  if (ids.length === 0) return null
  const at = c.selected === null ? -1 : ids.indexOf(c.selected)
  const id = at < 0 ? ids[dir > 0 ? 0 : ids.length - 1]! : ids[(at + dir + ids.length) % ids.length]!
  return { type: 'chat/select', id }
}

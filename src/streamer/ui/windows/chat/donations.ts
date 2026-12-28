// How large chat draws a donation, and which of the largest holds the top of the feed. At 17 lines a second a card is
// carried off within a second, so from $1,000 it stops at the top while the lines run on under it (chat.css).
import type { ChatAlert, ChatLine } from '../../../sim/systems/chat/types'

/** A donation grows with its sum: a line, from $200 a card, from $1,000 a card twice as high with the sum large. */
export const donationSize = (amount: number): 'line' | 'card' | 'big' =>
  amount < 200 ? 'line' : amount < 1000 ? 'card' : 'big'

/** Seconds of the stream a big donation holds the top, from the moment it arrives. */
export const HELD_SEC = 6
/** Then it stays drawn this long, to slide out: longer than the transition in chat.css. */
const SLIDE_SEC = 0.6

/** The big donations not done yet, in the order of their turns. */
export interface Held {
  at: number
  seen: number // the newest line looked at
  cards: { line: ChatAlert; left: number }[]
}

export const holdFrom = (log: readonly ChatLine[], now: number): Held => ({ at: now, seen: log[log.length - 1]?.id ?? 0, cards: [] })

const isBig = (l: ChatLine): l is ChatAlert =>
  l.kind === 'alert' && l.alert === 'donation' && donationSize(l.amount) === 'big'

/** The one that holds the top. */
export const onTop = (h: Held): ChatAlert | undefined => h.cards.find((c) => c.left > 0)?.line

/**
 * Bring `h` up to now. The biggest goes first and only its clock runs, twice as fast while another waits. Nothing moves
 * while the feed is `frozen` under the pointer.
 */
export function holdBig(h: Held, log: readonly ChatLine[], now: number, frozen: boolean): void {
  if (now < h.at) Object.assign(h, holdFrom([], now)) // another day
  const dt = now - h.at
  h.at = now
  if (frozen) return
  const turns = h.cards.filter((c) => c.left > 0)
  for (const c of h.cards) if (c === turns[0] || c.left <= 0) c.left -= c.left > 0 && turns.length > 1 ? 2 * dt : dt
  h.cards = h.cards.filter((c) => c.left > -SLIDE_SEC)
  for (const line of log) {
    if (line.id <= h.seen || !isBig(line)) continue
    const before = h.cards.findIndex((c) => c.left > 0 && c.line.amount < line.amount)
    h.cards.splice(before < 0 ? h.cards.length : before, 0, { line, left: HELD_SEC })
  }
  h.seen = log[log.length - 1]?.id ?? h.seen
}

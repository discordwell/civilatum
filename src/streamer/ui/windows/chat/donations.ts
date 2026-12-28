// How large chat draws a donation, and what holds the top of the feed. At 17 lines a second a line is carried off within
// a second, so a donation from $1,000 stops at the top while the lines run on under it (chat.css), and so does what
// somebody says because the player answered their letter.
import type { ChatLine } from '../../../sim/systems/chat/types'

/** A donation grows with its sum: a line, from $200 a card, from $1,000 a card twice as high with the sum large. */
export const donationSize = (amount: number): 'line' | 'card' | 'big' =>
  amount < 200 ? 'line' : amount < 1000 ? 'card' : 'big'

/** Seconds of the stream it holds the top, from the moment it arrives. */
export const HELD_SEC = 6
/** Then it stays drawn this long, to slide out: longer than the transition in chat.css. */
const SLIDE_SEC = 0.6

/** What is not done yet, in the order of its turns. */
export interface Held {
  at: number
  seen: number // the newest line looked at
  cards: { line: ChatLine; left: number }[]
}

export const holdFrom = (log: readonly ChatLine[], now: number): Held => ({ at: now, seen: log[log.length - 1]?.id ?? 0, cards: [] })

const isAnswer = (l: ChatLine): boolean => l.kind === 'msg' && l.paint === 'letter'
/** What decides whose turn it is, 0 for a line that holds nothing: a big donation's sum, and an answer before them all. */
const worth = (l: ChatLine): number => {
  if (isAnswer(l)) return Infinity
  return l.kind === 'alert' && l.alert === 'donation' && donationSize(l.amount) === 'big' ? l.amount : 0
}

/** Those whose turn it is: one donation, or the answers together, because one may be the other's punchline. */
function turnOf(h: Held): Held['cards'] {
  const up = h.cards.filter((c) => c.left > 0)
  return up.filter((c) => c === up[0] || (isAnswer(c.line) && isAnswer(up[0]!.line)))
}

/** What holds the top, in the order it stands there. */
export const onTop = (h: Held): ChatLine[] => turnOf(h).map((c) => c.line)

/**
 * Bring `h` up to now. The clock runs only for what is on top, twice as fast while something waits. Nothing moves while
 * the feed is `frozen` under the pointer.
 */
export function holdBig(h: Held, log: readonly ChatLine[], now: number, frozen: boolean): void {
  if (now < h.at) Object.assign(h, holdFrom([], now)) // another day
  const dt = now - h.at
  h.at = now
  if (frozen) return
  const top = turnOf(h)
  const waits = h.cards.some((c) => c.left > 0 && !top.includes(c))
  for (const c of h.cards) if (top.includes(c) || c.left <= 0) c.left -= c.left > 0 && waits ? 2 * dt : dt
  h.cards = h.cards.filter((c) => c.left > -SLIDE_SEC)
  for (const line of log) {
    if (line.id <= h.seen || worth(line) === 0) continue
    const before = h.cards.findIndex((c) => c.left > 0 && worth(c.line) < worth(line))
    h.cards.splice(before < 0 ? h.cards.length : before, 0, { line, left: HELD_SEC })
  }
  h.seen = log[log.length - 1]?.id ?? h.seen
}

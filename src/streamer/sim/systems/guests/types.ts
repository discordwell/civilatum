// The guest events (SPEC section 12): a meter that fills while the stream is live, faster the further the build is
// behind the pace that publishes by day 20 and the longer code has been off the stream; when it is full, the next
// guest on the roster emails; accepting starts the event: for 180 s that guest is on call and in chat, and their
// lines want answers. Chat draws their lines from the guests/line event; the call tile is drawn by the UI.
import type { GuestId } from '../../../content/mail'
import type { Via } from '../senses/types'

/** A guest's line waiting for an answer. A Say line sent to `guest:<id>` answers it, as speech or a reply does. */
export interface OpenLine {
  id: number
  line: string // its GuestLine id (content/mail.ts)
  guest: GuestId
  at: number // clock sec it opened
  until: number // clock sec its answer window closes
}

/** What he said to a guest; `quote` is what chat makes of it when he misheard them. */
export interface GuestReply {
  say: string
  quote: string | null
}

/** One guest event: one guest, one call tile. Never two at once. */
export interface Visit {
  guest: GuestId
  startedAt: number // clock sec
  endsAt: number // clock sec; each missed line brings it closer
  hello: boolean // the greeting has been said
  nextAt: number // clock sec the next line may open
  open: OpenLine | null
  answered: number
  missed: number
}

/** One stream's record, for the summary. */
export interface GuestsDay {
  meterOpen: number
  guests: GuestId[] // who came today, in order
  visitSec: number // seconds they were on call today
  lines: number
  answered: number
  missed: number
}

/** none: nothing asked. due: the meter is full and the email waits for a stretch of stream it fits. sent: in the inbox. */
export type InviteState = 'none' | 'due' | 'sent'

export interface GuestsState {
  meter: number // 0..100: the visible meter; full, the next guest writes
  told: number // the last quarter of the meter announced (0, 25, 50, 75, 100), so each is said once
  next: GuestId // whose email the meter brings
  invite: InviteState
  visit: Visit | null
  visits: number // events this run
  came: Record<GuestId, number> // events each guest has had this run
  asked: Record<GuestId, number> // emails each guest has sent this run
  said: Record<GuestId, number> // lines each guest has said this run: their next event goes on from there
  offSec: number // live seconds since code was last on stream
  bye: { at: number; guest: GuestId } | null // the call ended at this clock sec: the tile keeps the goodbye for byeSec
  today: GuestsDay
  yesterday: GuestsDay | null
}

export type GuestsAction = { type: 'guests/answer'; id: number; option: 0 | 1 | 2 } // a reply picked for a line

export type GuestsEvent =
  | { type: 'guests/meter'; meter: number; step: number; guest: GuestId } // the meter passed a quarter
  | { type: 'guests/invite'; guest: GuestId } // the inbox delivers the guest's email
  | { type: 'guests/arrive'; guest: GuestId; seconds: number; credit: number }
  | { type: 'guests/line'; id: number; line: string; guest: GuestId; text: string; setup?: string; until: number }
  // `reply`: the one of the line's three he said, unless he found his own words.
  | { type: 'guests/answered'; id: number; guest: GuestId; via: Via | 'reply'; reply: GuestReply | null }
  | { type: 'guests/missed'; id: number; guest: GuestId } // left on read: the call gets shorter
  | { type: 'guests/bye'; guest: GuestId; line: string; text: string } // as the call ends, before guests/leave
  | { type: 'guests/leave'; guest: GuestId; answered: number; missed: number }

export interface GuestsTypes {
  slice: GuestsState
  action: GuestsAction
  event: GuestsEvent
}

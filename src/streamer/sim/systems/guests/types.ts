// The guests (SPEC section 7, stream.md section 13): a buzz meter that code on stream at good interest fills, their
// email when it is full, and the visit: for 180 s Potoooooooo and trq212 are on call and in chat, and their lines want
// answers. Chat draws their lines from this slice and the guests/line event; the call tiles are drawn by the UI.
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

export interface Visit {
  startedAt: number // clock sec
  endsAt: number // clock sec; each missed line brings it closer
  next: number // index into GUEST_LINES of the next line
  nextAt: number // clock sec the next line may open
  open: OpenLine | null
  answered: number
  misread: number
  missed: number
}

/** One stream's record, for the summary. */
export interface GuestsDay {
  buzzOpen: number
  visitSec: number // seconds they were on call today
  lines: number
  answered: number
  misread: number
  missed: number
}

/** none: nothing asked. due: buzz is full and the email waits for a stretch of stream it fits. sent: in the inbox. */
export type InviteState = 'none' | 'due' | 'sent'

export interface GuestsState {
  buzz: number // 0..100 for the whole run: the visible meter
  told: number // the last quarter of buzz announced (0, 25, 50, 75, 100), so each is said once
  invite: InviteState
  asked: number // invites sent this run: the second one says "again"
  visit: Visit | null
  visits: number // this run; they come once
  bye: number | null // clock sec the call ended: the tiles keep their goodbyes for byeSec
  workers: number // extra agents allowed while they are on call
  agentMoments: number[] // ids of agent moments chat saw: reacting to one adds buzz
  tier: number // the tier last seen live, so a new one adds buzz once
  today: GuestsDay
  yesterday: GuestsDay | null
}

export type GuestsAction = { type: 'guests/answer'; id: number; option: 0 | 1 | 2 } // a reply picked for a line

export type GuestsEvent =
  | { type: 'guests/buzz'; buzz: number; step: number } // the meter passed a quarter: chat drops hints
  | { type: 'guests/invite'; again: boolean } // the inbox delivers the guests' email
  | { type: 'guests/arrive'; seconds: number }
  | { type: 'guests/line'; id: number; line: string; guest: GuestId; text: string; setup?: string; until: number }
  | { type: 'guests/answered'; id: number; guest: GuestId; right: boolean; via: Via | 'reply' }
  | { type: 'guests/missed'; id: number; guest: GuestId } // left on read: the call gets shorter
  | { type: 'guests/bye'; guest: GuestId; line: string; text: string } // as the call ends, before guests/leave
  | { type: 'guests/leave'; answered: number; missed: number }

export interface GuestsTypes {
  slice: GuestsState
  action: GuestsAction
  event: GuestsEvent
}

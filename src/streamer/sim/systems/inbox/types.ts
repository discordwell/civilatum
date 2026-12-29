// The inbox (stream.md section 12, SPEC section 7): mail arrives while live and overnight; reading one and choosing
// is an action, and the choice does what the mail says (content/mail.ts). A sponsor's string is a deal this system
// keeps until it pays or is pulled: an ad read, a source kept on stream, or a source kept off it.
import type { DealSource, MailKind } from '../../../content/mail'

/** The numbers a mail's placeholders show (content/mail.ts MAIL_VARS; {build} is the tier's build name). */
export interface MailVars {
  day: number
  tier: number
  viewers: number
  spentYesterday: number
  silentYesterday: number // the longest silence of the last stream that ended, in seconds
  silentBefore: number // the one The Counter wrote about before that
  inboxSec: number
  pay: number // the sum the mail pays this channel ({pay}): its written amount on the curve of the viewers (payAt)
}

/** unread, then read once opened; done once a choice was taken; lapsed when its clock ran out first. */
export type MailState = 'unread' | 'read' | 'done' | 'lapsed'

/** When a waiting mail lapses: a stream day and a clock second on it. */
export interface Due {
  day: number
  sec: number
}

export interface Mail {
  id: number
  def: string // its MailDef id (content/mail.ts)
  kind: MailKind
  day: number
  at: number // clock sec it arrived; -1 overnight
  state: MailState
  due: Due // every mail has one: the end of its stream day, or sooner by a clock of its own (dueOf)
  vars: MailVars // what its placeholders say, as the numbers were when it arrived
  chose: number | null // the index of the choice taken
  typed: number // characters of its reply mashed so far
  did?: { ids: string[]; more: number } // Claude's list of the day before: rows of content/allowed.ts, and how many it leaves out
}

interface DealBase {
  mail: number // the mail it came from
  def: string
  pays: number
}

/** Say the sponsor's line once on stream (index.ts readSec) by `due`; content is worth less while you do. */
export interface AdRead extends DealBase {
  kind: 'adRead'
  due: number
  reading: boolean
  progress: number // 0..1
  interestOnRead: number // a sketchy sponsor costs interest when the read starts
  mustLookHappy: boolean // it moves only smiling, and a smile that goes out while it is talked costs the pay
}

/** Keep `source` at `share` of the frame or more for `seconds`, starting by `startBy`. While it is off they stand still. */
export interface OnAirDeal extends DealBase {
  kind: 'onAir'
  source: DealSource
  share: number
  seconds: number
  betLevel: number
  startBy: number
  run: number // seconds so far
}

/** Keep `source` out of the frame until midnight. */
export interface OffAirDeal extends DealBase {
  kind: 'offAir'
  source: DealSource
  broken: boolean
}

export type Deal = AdRead | OnAirDeal | OffAirDeal

/** One stream's mail, for the summary. */
export interface InboxDay {
  arrived: number
  answered: number // a choice taken
  lapsed: number // let run out unanswered
  paid: number // dollars mail brought: payouts and deals done (credit not counted)
  credit: number // token credit claimed
  scammed: number // dollars lost to scams
  dealsDone: number
  dealsMissed: number
}

export interface InboxState {
  mail: Mail[] // oldest first; the oldest finished ones go past MAX_MAIL
  open: number | null // the mail in the reading pane
  deals: Deal[] // strings attached, today
  nextAt: number // clock sec the next mail of the random pool arrives
  sent: Record<string, number> // how often each mail was sent this run
  known?: string[] // those that came in the run before this one: they come after the others
  pulled: Record<string, number> // a sponsor whose deal was missed: the first day it writes again
  once: string[] // one-off triggers already fired this run (tier2, burn70, spent10k, inboxOnAir)
  onAirSec: number // seconds in a row the inbox has been on air
  burn: number[] // token spend in each of the last 60 seconds, for the spend alert
  burnAt: number // the whole second burn's last entry is for
  tier: number // the tier last seen, so a milestone mail goes once per tier
  dice: number // the inbox's own dice (mulberry32 state), so mail never moves the game's
  today: InboxDay
  yesterday: InboxDay | null
  // The channel's story, kept from the audience's fans and the clock's ends: the washed streamer's mail and the
  // sponsors who want Deadwatch off stream read it (index.ts deliverWashed, deadwatchIsTheWayBack).
  peakFans: number // the most fans the channel had at a stream's close (its start before the first)
  advancedOn: number // the day Streamr last filled him up (INBOX.advance), 0 for never
  deadRun: number // streams in a row that chat left (clock/end by 'dead'), since the last washed mail
  lastSilentSec: number // the longest silence of the last stream that ended: the counter's letter names it
  counted?: number // the longest one he has written about: he writes again when it is beaten
  answered: { at: number; from: string; text: string }[] // who will say something in chat over an answer, and when
}

export type InboxAction =
  | { type: 'inbox/open'; id: number } // into the reading pane; an unread mail is read
  | { type: 'inbox/type'; keys: number } // write some of the open mail's reply
  | { type: 'inbox/back'; to: number } // Backspace, Option+Backspace: the open mail's reply typed only up to `to`
  | { type: 'inbox/choose'; id: number; choice: number } // take a choice; a reply must be typed out first
  | { type: 'inbox/adRead'; mail?: number; aloud?: boolean } // begin the ad of `mail`, else what he can say; aloud: he says it

export type InboxEvent =
  | { type: 'inbox/arrived'; id: number; def: string; kind: MailKind; amount?: number }
  | { type: 'inbox/chose'; id: number; def: string; choice: number }
  | { type: 'inbox/refused'; id: number; why: 'unread' | 'untyped' | 'taken' | 'notLive' }
  | { type: 'inbox/lapsed'; id: number; def: string }
  | { type: 'inbox/scammed'; id: number; def: string; amount: number }
  | { type: 'inbox/adStart'; def: string; sketchy: boolean } // chat spams SCAM for a sketchy one
  | { type: 'inbox/adSaid'; def: string } // he says its line
  | { type: 'inbox/dealDone'; def: string; pays: number; paid: boolean } // paid false: talked without a smile
  | { type: 'inbox/dealMissed'; def: string }

export interface InboxTypes {
  slice: InboxState
  action: InboxAction
  event: InboxEvent
}

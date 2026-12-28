// Chat: the stream's simulated chat (stream.md sections 6, 7 and 14; SPEC sections 6 and 7). Lines about what is on
// stream in chat's mood, bursts of one token, asks aimed at the streamer, rainbow names to shout out, and the alerts
// for the money that comes in. Everything the chat window shows is here, so a bot reads chat the way a player does.
import type { AlertKind, AskOutcome, ShoutOutcome } from '../../../content/chat'

/**
 * How a viewer's message is painted: an @ mention, a rainbow name, a guest of the stream, an ask aimed at xQc, somebody
 * whose letter he answered.
 */
export type Paint = 'plain' | 'mention' | 'rainbow' | 'guest' | 'ask' | 'letter'

/** The badge before a name. */
export type Badge = 'sub' | 'og' | 'gifter' | 'vip' | 'mod'

/** A viewer's message. `hue` is the name's colour, an index into the view's palette of CHAT.hues. */
export interface ChatMessage {
  kind: 'msg'
  id: number
  at: number // clock sec
  from: string
  hue: number
  badge: Badge | null
  text: string
  paint: Paint
}

/** A sub, a gift, a donation, a raid: who, the row's words, and what they wrote with it. */
export interface ChatAlert {
  kind: 'alert'
  id: number
  at: number
  alert: AlertKind
  from: string
  text: string
  message: string // read aloud by text-to-speech; '' for none
  amount: number // dollars, 0 when the alert pays nothing itself (subs are the steady income)
}

/** The channel's own word: the stream started, a viewer left. */
export interface ChatNotice {
  kind: 'notice'
  id: number
  at: number
  text: string
}

export type ChatLine = ChatMessage | ChatAlert | ChatNotice

/** question: answered by talking or a reply key. demand: met by doing it. guest: a guest's line, like a question. */
export type AskKind = 'question' | 'demand' | 'guest'

/** What a demand wants: a source on half the stream, your face filling it, a bigger bet, or anything at all. */
export type Want = 'gacha' | 'deadwatch' | 'roblox' | 'terminal' | 'cam' | 'bet' | 'anything'

/** A message aimed at xQc with a clock on it (stream.md section 7). Its id is its line's id. */
export interface Ask {
  id: number
  kind: AskKind
  from: string
  hue: number
  text: string
  keywords: string[] // said aloud, any one answers it
  replies: string[] // what xQc can say, by key 1, 2, 3
  wrong: number | null // the reply that misreads the ask; null when none does
  wants: Want | null // a demand's
  betAt: number // the Gacha bet when it opened: a 'bet' demand wants more
  at: number
  until: number
  talk: number // seconds talked while aimed at it
  answer: number // interest for an answer at once; less as its clock runs down
  miss: number // interest for missing or misreading it
}

/** How a shout-out reached chat: a name heard, a name typed in a Say line, or talking while pointing at it. */
export type ShoutVia = 'speech' | 'typed' | 'talk'

/** A viewer with a rainbow name, waiting to be shouted out (stream.md section 7). Its id is its line's id. */
export interface Rainbow {
  id: number
  viewer: string // RAINBOW_VIEWERS id
  name: string // the handle as chat shows it
  say: string // how it is said
  text: string // what they wrote when they arrived
  at: number
  until: number
  talk: number // seconds talked while pointing at it
}

/** A burst under way: many chatters posting one of `tokens` within a few seconds. */
export interface Wave {
  tokens: readonly string[]
  repeat: readonly [number, number]
  left: number // lines still to post
  perSec: number
  owed: number
}

/** A line chat is about to post: people take a moment to react. */
export interface Echo {
  at: number
  text: string
  from: string | null // null: any chatter
  paint: Paint
}

/** One stream's chat, for the summary. */
export interface ChatDay {
  lines: number
  asks: number
  answered: number // questions and guests answered, demands met or talked out of
  misread: number
  missed: number
  rainbows: number
  shoutouts: number
  rainbowsMissed: number
}

export interface ChatState {
  log: ChatLine[] // the newest last, at most CHAT.logMax
  title: string // pinned at the top of chat
  asks: Ask[]
  rainbow: Rainbow | null
  selected: number | null // an ask's or the rainbow's id: keys and talk go to it
  pointed: number | null // the pointer rests on it: point and talk
  closed: { at: number; ok: boolean }[] // asks closed lately, for the share answered
  owed: number // lines owed to the feed
  waves: Wave[]
  echoes: Echo[]
  nextAsk: number // clock sec
  nextRainbow: number
  nextWave: number // the next burst chat starts on its own
  closing: boolean // chat has said goodnight
  subsNext: number // the day's subs money the next sub alert waits for
  subAlertAt: number
  brokeAt: number
  mood: number // chat's mood band when last seen
  tier: number // the build tier chat last saw
  guests: boolean // the guests were here last tick
  pendingDono: { amount: number; from: string } | null // a shout-out's donation, so its alert names the viewer
  asked: number // how many times chat has asked where he went in the silence under way (silence.ts); 0 while he talks
  rainbowsSeen: string[] // viewers met this run, oldest first, so a name does not come back soon
  asksSeen: string[] // asks used lately
  donosSeen: string[] // donations' messages sent lately, the newest first
  today: ChatDay
  yesterday: ChatDay | null
}

export type ChatAction =
  | { type: 'chat/select'; id: number | null } // a click on an ask or a rainbow name; null lets go
  | { type: 'chat/cycle'; dir: 1 | -1 } // Up and Down in chat: the next ask or rainbow name
  | { type: 'chat/point'; id: number | null } // the pointer rests on an ask or a rainbow name: point and talk
  | { type: 'chat/reply'; option: number; id?: number } // 1, 2 or 3 in chat: say that reply (to the selected ask)

export type ChatEvent =
  | { type: 'chat/ask'; id: number; kind: AskKind }
  | { type: 'chat/askClosed'; id: number; kind: AskKind; end: AskOutcome; points: number }
  | { type: 'chat/rainbow'; id: number; name: string }
  | { type: 'chat/shoutout'; id: number; name: string; outcome: ShoutOutcome; via: ShoutVia }
  | { type: 'chat/rainbowLeft'; id: number; name: string }
  | { type: 'chat/alert'; alert: AlertKind; from: string; amount: number }

export interface ChatTypes {
  slice: ChatState
  action: ChatAction
  event: ChatEvent
}

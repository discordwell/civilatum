// Chat: the stream's simulated chat (stream.md sections 6, 7 and 14; SPEC sections 6 and 7). Lines about what is on
// stream in chat's mood, bursts of one token, asks aimed at the streamer, rainbow names to shout out, and the alerts
// for the money that comes in. Everything the chat window shows is here, so a bot reads chat the way a player does.
import type { BugId } from '../../../builds'
import type { AnswerHow, Want } from '../../../content/asks'
import type { AlertKind, NewsKind, ShoutOutcome } from '../../../content/chat'
import type { Raider } from '../../../content/happenings/script'
import type { Calls } from './calls'

/**
 * How a viewer's message is painted: an @ mention, a rainbow name, a guest of the stream, an ask aimed at xQc, somebody
 * whose letter he answered, Claude himself, whoever answers him.
 */
export type Paint = 'plain' | 'mention' | 'rainbow' | 'guest' | 'ask' | 'letter' | 'claude' | 'scene'

/** The badge before a name. Claude's he has made himself. */
export type Badge = 'sub' | 'og' | 'gifter' | 'vip' | 'mod' | 'claude'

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
  re?: string // what he had just said to them: a viewer answers his answer
  look?: Raider // came over with that channel's viewers, and types as they do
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

/** One thing he can say to an ask, and what its asker makes of it. */
export interface Reply {
  how: AnswerHow
  say: string
  back: string
}

/**
 * A viewer wants something of him, with a clock on it (content/asks.ts): a question, or a demand, which is met by doing
 * it. Its id is its line's id.
 */
export interface Ask {
  id: number
  from: string
  hue: number
  text: string
  keys: string[] // said aloud, any one answers it
  replies: Reply[] // in the card's order, by key 1, 2, 3
  t?: number // which of them T gives while he plays
  quote: string // what chat repeats of the misheard one
  wants: Want | null // a demand's
  betAt: number // the Gacha bet when it opened: a 'bet' demand wants more
  at: number
  until: number
  stood: number // seconds its clock stood still because a game had both his hands
  talk: number // seconds talked while aimed at it
}

/** How an ask ended: he said something, he did what it wanted, or nobody said anything and it faded. */
export type AskEnd = 'answered' | 'met' | 'faded'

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
  re?: string // said whatever room there is: they answer what he told them
}

/** What owns chat for a while after it is over: the mouse's fall, a playtest's goal, or its result (stage.ts). */
export interface Hold {
  what: 'fall' | 'goal' | 'test' | 'bug'
  bug?: BugId // the one that is on the screen
  at: number
  until: number
  metres: number // of the fall
}

/** A donation nobody has been told of yet. */
export interface Dono {
  amount: number
  from: string | null // the viewer whose shout-out drew it; null: any chatter
  wrote?: string // what he wrote with it, if it is known already
}

/** Something today that chat will talk about tomorrow morning. */
export interface News {
  kind: NewsKind
  n: number // dollars won, metres fallen
  name: string // the guest, the new build
}

/**
 * The line he is saying, as far as chat has answered it (heard.ts). None of his words is kept: things he talked about
 * are numbers in content's HEARD.
 */
export interface Hearing {
  at: number // clock sec of its last words
  topics: number[]
  quoted: boolean
  taken: boolean // it named a viewer: the line was theirs
}

/** One stream's chat, for the summary. */
export interface ChatDay {
  lines: number
  asks: number
  answered: number // or done
  rainbows: number
  shoutouts: number
  rainbowsMissed: number
}

export interface ChatState {
  dice: { rng: number } // chat's words have their own dice, so text never moves the game's
  said: Record<string, number> // the second of the run each line was last said, by a hash of it (words.ts)
  lately: number[] // clock sec of the last few sentences
  stage: string | null // the moment that owns chat now (stage.ts)
  hold: Hold | null
  falls: number // the mouse's, in this playtest
  calls: Calls // the balls he calls at Gacha Gamblor
  faster: number // how often FASTER has been typed in this run
  donos: Dono[] // money whose alert waits its turn
  nextDono: number
  hearing: Hearing | null
  answeredAt: number // clock sec chat last answered something he said, and threw a word of his back
  toAsker?: number // until this second he answers somebody who asked
  tHow?: AnswerHow // the kind of answer T had at the last ask
  quotedAt: number
  news: News[] // today's, for tomorrow
  morning: News[] // yesterday's
  log: ChatLine[] // the newest last, at most CHAT.logMax
  title: string // pinned at the top of chat
  ask: Ask | null
  rainbow: Rainbow | null
  selected: number | null // an ask's or the rainbow's id: keys and talk go to it
  pointed: number | null // the pointer rests on it: point and talk
  closed: { at: number }[] // answered or done in the last minute
  air: { on: string; at: number } // what the stream shows, and since when
  slow: { from: number; until: number } | null // clock sec: slow mode, Claude's idea
  laughs: number // clock sec until which its faces laugh, whatever it thinks of the stream
  owed: number // lines owed to the feed
  waves: Wave[]
  echoes: Echo[]
  nextAsk: number // clock sec
  nextRainbow: number
  nextWave: number // the next burst chat starts on its own
  closing: boolean // chat has said goodnight
  subsNext: number // the day's subs money the next sub alert waits for
  subAlertAt: number // clock sec before which no other comes
  brokeAt: number
  mood: number // chat's mood band when last seen
  tier: number // the build tier chat last saw
  guests: boolean // the guests were here last tick
  pendingDono: { amount: number; from: string; wrote?: string } | null // a shout-out's donation, so its alert names the viewer
  asked: number // how many times chat has asked where he went in the silence under way (silence.ts); 0 while he talks
  rainbowsSeen: string[] // viewers met this run, oldest first, so a name does not come back soon
  asksSeen: string[] // the text of every ask of this run, in the order they came
  today: ChatDay
  yesterday: ChatDay | null
}

export type ChatAction =
  | { type: 'chat/select'; id: number | null } // a click on an ask or a rainbow name; null lets go
  | { type: 'chat/point'; id: number | null } // the pointer rests on an ask or a rainbow name: point and talk
  | { type: 'chat/reply'; option: number; id?: number } // 1, 2 or 3 in chat: say that reply to the ask

export type ChatEvent =
  | { type: 'chat/ask'; id: number }
  // `reply`: what he said, when it was one of the ask's own; the page has it said (ui/say.ts).
  | { type: 'chat/askClosed'; ask: Ask; end: AskEnd; reply: Reply | null }
  | { type: 'chat/rainbow'; id: number; name: string }
  | { type: 'chat/shoutout'; id: number; name: string; outcome: ShoutOutcome; via: ShoutVia }
  | { type: 'chat/rainbowLeft'; id: number; name: string }
  | { type: 'chat/alert'; alert: AlertKind; from: string; amount: number }
  // A viewer throws a word of his back at him: the line holds {said<id>}, and only the page knows the word (never saved).
  | { type: 'chat/quote'; id: number; word: string }

export interface ChatTypes {
  slice: ChatState
  action: ChatAction
  event: ChatEvent
}

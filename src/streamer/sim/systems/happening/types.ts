// An ordinary day has something of its own: once a day, from day 3 on, on a day without a guest. What is said is
// content/happenings; this is where it stands.
import type { Asked, HappeningId, Item } from '../../../content/happenings/script'

/** What he can answer to now. */
export interface OpenAsk extends Asked {
  id: number
  at: number // clock sec
  talk: number // seconds a microphone without words has heard him since
  until: number | null // it runs out at this second of the scene's `t`; null: when the script has come to where it closes
}

/** The one that is on. */
export interface Scene {
  kind: HappeningId
  id: number
  at: number // clock sec it began
  t: number // seconds it has played: it stands still while something bigger has chat
  queue: Item[] // what is still to come of it
  wait: number // seconds until the next of them
  mass: { lines: readonly string[]; left: number; every: number; by: 'r' | 'c'; last: string } | null // a crowd that types now
  massOwed: number
  ask: OpenAsk | null
  /** `alert`: nobody of it has said a word. `comes`: they are still coming in, and all of that is said. `here`: from the first BEAT on. */
  part: 'alert' | 'comes' | 'here'
  answer: string | null // what came of the question: a choice's id, `own`, `loud`, `none`
  spoke: boolean // he has said something to it, whatever they asked after that
  who: Record<string, string> // the names of those with a part in it: r1, c1, last
  said: number | null // the page keeps what of his words they repeat under this number
  told: string | null // what he said to it, until the next line in chat answers that and carries it
  look: string // what the stream shows of it
  lookAt: number // since this second of `t`
  says: { who: string; text: string; at: number } | null // somebody on the stream, in seconds of `t`
}

/** One that has been. */
export interface Been {
  kind: HappeningId
  day: number
  answer: string
  who: Record<string, string>
  said: number | null
}

export interface HappeningState {
  dice: { rng: number } // its own, so that it never moves the game's
  order: HappeningId[] // those that have not been, the next first
  on: Scene | null
  been: Been[]
  /** What he last misheard, and on which day: the clip is of something he said. */
  quote: { day: number; text: string } | null
  /** The day he last typed a line worth one. The page has the words (ui/windows/chat/heard.ts); this has only the day. */
  typed: number
  /** Today's comes in the first free breath after this clock second; null: none today, or it has been. */
  due: number | null
  /** What chat still has to say of the last one, and the clock second from which. */
  after: { from: number; queue: Item[]; wait: number; alone: boolean } | null // alone: they are at it, and the others look on
}

export type HappeningAction =
  /** He says one of the things there are to say: a click, 1 2 3 in chat, a bot. */
  | { type: 'happening/answer'; id: number; option: number }
  /** He has typed a line worth a clip tomorrow. */
  | { type: 'happening/typed' }

export type HappeningEvent =
  | { type: 'happening/on'; kind: HappeningId }
  /** `say`: what he said, when it was one of the ready ones and nobody has said it yet: the page has it said. */
  | { type: 'happening/answered'; kind: HappeningId; answer: string; from: string; asked: string; say: string | null }
  | { type: 'happening/look'; kind: HappeningId; look: string }
  | { type: 'happening/says'; kind: HappeningId; who: string }
  | { type: 'happening/off'; kind: HappeningId }

export interface HappeningTypes {
  slice: HappeningState
  action: HappeningAction
  event: HappeningEvent
}

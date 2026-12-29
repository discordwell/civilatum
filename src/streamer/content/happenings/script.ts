// What an ordinary day has of its own (sim/systems/happening): once a day somebody comes, or something happens, and chat has
// nothing else to talk about for most of a minute.
//
// How it is written:
// - A happening is a script and not a pool: who says what after whom. The joke is in the order, so nothing in it is drawn.
// - One joke each, and everything in it is that joke. Somebody who sees only chat knows afterwards what happened.
// - A line is short (45 letters), and somebody's. A crowd is a `wall`. Silence is written too (`hush`).
// - His answer is put in where it comes (`answers`), and what he does not answer is an answer.
// - {ch} and its like are the channel's. {said} is what he said himself (`repeats`), which only the page knows. {last} is who
//   spoke before, {r1} and {c1} are the first of them and of his own viewers who has a part to play: he keeps his name.
// - He can answer from the first second on: the script begins with `ask: 'opens'`. All before the first BEAT is their coming in:
//   whoever is answered in it is answered after the line that is being typed, and the rest of it is still said.
import type { CHANNELS } from '../login'
import type { StuffId } from '../stuff'

/** The channels of the first screen, whose viewers can come over. */
export type Raider = keyof typeof CHANNELS
export type HappeningId = Raider | 'restart' | 'door' | 'clip' | 'meeting'

/**
 * Who types a line: `r`, one of those who came; `c`, one of his own viewers; with a number the same one each time; `=`, whoever
 * spoke before. Anything else is somebody's name.
 */
export type Who = 'r' | 'c' | 'r1' | 'r2' | 'c1' | 'c2' | '=' | (string & {})

/** What fills most of the stream now, for what they say about it. */
export type Sees = 'gacha' | 'deadwatch' | 'roblox' | 'terminal' | 'else'

export type Item =
  /** A line in chat, after so many seconds; as long as it takes to read the one before, if it does not say. */
  | readonly [who: Who, text: string, gap?: number]
  /** Many of them at once: `n` lines of these, within `sec`. */
  | { readonly wall: readonly string[]; readonly n: number; readonly by?: 'r' | 'c'; readonly sec?: number }
  /** Nobody types. */
  | { readonly hush: number }
  /** Somebody who is on the stream says it there, and not in chat. */
  | { readonly on: string; readonly says: string; readonly gap?: number }
  /** What the stream shows of it changes. */
  | { readonly look: string }
  | { readonly seen: Partial<Record<Sees, readonly Item[]>> & { readonly else: readonly Item[] } }
  /** If he has bought that thing; and else. */
  | { readonly owns: StuffId; readonly then: readonly Item[]; readonly else?: readonly Item[] }
  /** It has turned out to be another story, for what chat says of it later. */
  | { readonly became: string }
  /** From here he can answer: for so many seconds, which run down before his eyes, or until the script has come to where it closes. */
  | { readonly ask: 'opens'; readonly sec?: number; readonly asked?: Asked }
  | { readonly ask: 'closes' }
  /** Between two exchanges. He speaks in the middle of one, and the rest of it is not said any more. */
  | { readonly beat: true }

/** One thing he can say to it. */
export interface Choice {
  readonly id: string
  readonly say: string
  /** Any of these words in what he says or types is this one; with a + between them, all of those in a row. */
  readonly hears?: string
}

/** What he is asked, or what there is to answer to. */
export interface Asked {
  /** Who asks, and what: over his head and on the card. */
  readonly from: string
  readonly text: string
  readonly choices: readonly Choice[]
  /** T in a game: `line` opens the line over his face with one of them ready in it, for words of his own; `now` says that one at once. */
  readonly t: 'line' | 'now'
  /** Which one T says. */
  readonly ready: string
  /** What T does, beside it: 'say hello'. */
  readonly does: string
  /** One sees on the stream what this is about: over his head stands only the T. */
  readonly seen?: true
  /** A face answers it too: a grin or a rage, by key or before the camera. */
  readonly faces?: { readonly grin: string; readonly rage: string }
  /** What comes of this one, where the show asks more than one thing: its `answers` hold for all that is not here. */
  readonly answers?: Answers
}

/** What of his own words they repeat: one word, however short; what he wishes for; or all he said. */
export type Repeats = 'word' | 'wish' | 'line'

/** By the choice's id; `own`, words of his own ({said} is what they repeat); `loud`, if he shouted them; `none`, if he said nothing. */
export type Answers = Readonly<Record<string, readonly Item[]>>

export const BEAT: Item = { beat: true }
export const OPENS: Item = { ask: 'opens' }

export interface Show {
  readonly script: readonly Item[]
  readonly asked: Asked
  /** What comes of it, put in where his answer falls. */
  readonly answers: Answers & { readonly own: readonly Item[]; readonly none: readonly Item[] }
  /** What of his own words they repeat, when it is not the odd one or a short line. */
  readonly repeats?: Repeats
  /** An hour later on the stream's clock. */
  readonly later: readonly Item[] | Readonly<Record<string, readonly Item[]>>
  /** The first thing chat talks about the next morning. */
  readonly morning: readonly Item[] | Readonly<Record<string, readonly Item[]>>
}

/** Another channel ends its stream and sends everybody over. */
export interface Raid extends Show {
  /** The channel's, as the first screen and the VTuber picker have it. */
  readonly name: string
  readonly names: readonly string[]
  /** What the one who sends them writes with it. */
  readonly word: string
  /** What holds them on this stream: whoever likes it stays. */
  readonly likes: readonly Sees[]
}

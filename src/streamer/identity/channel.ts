// The player's channel: the name chosen on the login (user, 2026-12-21: "I'd like you to choose your channel name at
// the beginning ... Your fans will mostly refer to you by that name"), the nicknames chat types for it, and the tokens
// the game's texts carry where the channel's name goes. Pure: no storage, no React. The simulation never reads the
// name: content keeps the tokens, the sim stores them as text, and a view fills them when it draws. Civilatum has no
// name and no login (user, 2026-12-21: "For civilatus your name isn't important").
import { NICK_MAX, graphemes } from '../../../nickname-server/rules.mjs'
import { SITE_NAME } from '../content/login'
import { CHANNEL_TOKENS } from './tokens'

/** The real channel's name. Under it, typed in any case, every line reads as it did before a name could be chosen. */
export const REAL_CHANNEL = 'xQc'

/** What an empty field logs in as, and every dev page: (user, 2026-12-21) "Empty name should be Claudeus Maximus". */
export const DEFAULT_CHANNEL = 'Claudeus Maximus'

/** A channel as the views read it: its name and what chat calls it besides. */
export interface Channel {
  name: string
  /** Two to six things chat types for the name; never the name itself. */
  nicks: readonly string[]
  /** Where the nicknames came from: the pure guess below, or the game's server. */
  from: 'local' | 'server'
}

const lower = (s: string): string => s.toLocaleLowerCase('en')
const upper = (s: string): string => s.toLocaleUpperCase('en')

/**
 * The name's words: split at anything not a letter or digit, at a lower-to-upper turn, and between letters and digits,
 * except where a digit stands for a letter after the first one ("S1mple", "n0thing"): that word stays whole.
 */
function words(name: string): string[] {
  return name
    .split(/[^\p{L}\p{N}]+/u)
    .flatMap((p) => (/^\p{L}\p{N}+\p{L}/u.test(p) ? [p] : p.split(/(?<=\p{L})(?=\p{N})|(?<=\p{N})(?=\p{L})/u)))
    .flatMap((p) => p.split(/(?<=\p{Ll})(?=\p{Lu})/u))
    .filter(Boolean)
}

/**
 * The words chat would say: those with letters, less one-letter crumbs and the x and X a gamer tag is wrapped in
 * (xX_..._Xx), unless nothing else is left.
 */
function coreWords(name: string): string[] {
  const lettered = words(name).filter((w) => /\p{L}/u.test(w))
  const kept = lettered.filter((w) => graphemes(w).length > 1 && !/^[xX]{1,2}$/.test(w))
  return kept.length > 0 ? kept : lettered
}

const cut = (s: string, n: number): string => graphemes(s).slice(0, n).join('')
const len = (s: string): number => graphemes(s).length

/**
 * What chat would type for `name` with no model to ask: two to four, at once, for any name. In order: its words run
 * together without the digits, underscores and gamer-tag x's ("DarkSlayer"), the capitals of a name of words ("DS"),
 * its longest, first and last words ("Slayer", "Dark") or the start of one long word ("Poki"), the start of a name with
 * no word in it ("123"), then the last letter held ("Zzz") and "big" before it ("big Z"): of the name, or of its
 * shortest shortening when the name is too long to carry them ("99999", "big 999" for twenty-five 9s); and "lil" for a
 * name that has only those two ("lil Poki"). Never the name itself in any case, never a cut of it at the length limit.
 */
export function localNicks(name: string): string[] {
  const core = coreWords(name)
  const joined = core.join('')
  const out: string[] = []
  if (len(joined) >= 2 && len(joined) <= NICK_MAX) out.push(joined)
  if (core.length >= 2) {
    const initials = core.map((w) => upper(graphemes(w)[0]!)).join('')
    if (len(initials) <= 4) out.push(initials)
    const said = core.filter((w) => len(w) >= 2) // a word said alone: no one-letter crumb
    out.push(...[...said].sort((a, b) => len(b) - len(a)).slice(0, 1), ...said.slice(0, 1), ...said.slice(-1))
  } else if (len(joined) >= 7) {
    out.push(cut(joined, 4)) // a long word's start, with three or more left off: "Poki", not "Ninj"
  } else if (len(joined) < 2 && len(name) >= 5) {
    out.push(cut(name, 3)) // no word to go on (digits, symbols, emoji): the start, as chat shortens a number
  }
  // Held and called big: the name, or for a name too long for "big" its shortest shortening.
  const base = (len(name) + 4 <= NICK_MAX ? name : ([...out].sort((a, b) => len(a) - len(b))[0] ?? cut(name, 3))).trim()
  const last = lower(graphemes(base).at(-1) ?? '')
  out.push(base + last + last, `big ${base}`)
  const seen = new Set([lower(name)])
  const kept: string[] = []
  const keep = (n: string): void => {
    const nick = cut(n, NICK_MAX).trim()
    if (nick === '' || seen.has(lower(nick)) || kept.length >= 4) return
    seen.add(lower(nick))
    kept.push(nick)
  }
  out.forEach(keep)
  if (kept.length < 3) keep(`lil ${base}`)
  return kept
}

/**
 * The name as a chat handle or a mail's local part: lowercase letters and digits of any script, with _ for anything
 * between them. "xQc" is "xqc", "Dark Slayer" is "dark_slayer"; a name of no letter or digit takes the site's
 * ("streamr" for Streamr.tv).
 */
export function channelTag(name: string): string {
  return handle(name) || handle(SITE_NAME.split('.')[0]!) || 'channel'
}

const handle = (s: string): string =>
  lower(s)
    .replace(/[^\p{L}\p{N}_]+/gu, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')

/**
 * The channel's emote prefix, as xqcL is xQc's love emote: the name's letters and digits in lowercase when they are
 * eight or fewer, else its longest word cut to eight, else its first character (an emoji name's emoji).
 */
export function emotePrefix(name: string): string {
  const plain = lower(name).replace(/[^\p{L}\p{N}]+/gu, '')
  if (plain !== '' && len(plain) <= 8) return plain
  const longest = [...coreWords(name)].sort((a, b) => len(b) - len(a))[0]
  return longest ? cut(lower(longest), 8) : (graphemes(name)[0] ?? 'stream')
}

/**
 * The tokens a text carries where the channel goes. {ch}, {Ch} and {CH} are what chat calls you, lowercased (as chat
 * types a name), as written and in capitals; {chtag} is the name as a handle; {chemote} the emote prefix.
 */
export const CHANNEL_TOKEN = new RegExp(`\\{(${[...CHANNEL_TOKENS].join('|')})\\}`, 'g')

/** Does this text carry the channel? */
export const hasChannel = (text: string): boolean => new RegExp(CHANNEL_TOKEN.source).test(text)

/** Which line of a run: the run's seed and the line's id, so a replay and a test see the same words. */
export interface LineKey {
  seed: number
  id: number
}

/** A line's own dice, the same for the same run and line every time. */
function lineHash(k: LineKey, salt: number): number {
  let h = Math.imul(k.seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(k.id + salt, 0xc2b2ae35)
  h ^= h >>> 16
  h = Math.imul(h, 0x7feb352d)
  h ^= h >>> 15
  return h >>> 0
}

/** One line in NICK_EVERY calls the channel by a nickname (a quarter: the brief asked for a fifth to a third). */
export const NICK_EVERY = 4

/**
 * What a line calls the channel: its name, or for one line in NICK_EVERY a nickname, chosen by the line's own dice.
 * A mention (`@`) is one word: a nickname with no space in it, or the name with its spaces closed up. Playing as the real channel, xQc in any case,
 * every line reads as it always has, so it never takes a nickname.
 */
export function calledBy(c: Channel, key: LineKey | undefined, mention: boolean): string {
  const name = mention ? c.name.replace(/\s+/gu, '') : c.name
  if (!key || lower(c.name) === lower(REAL_CHANNEL) || lineHash(key, 0) % NICK_EVERY !== 0) return name
  const nicks = mention ? c.nicks.filter((n) => !/\s/u.test(n)) : c.nicks
  return nicks.length === 0 ? name : nicks[lineHash(key, 1) % nicks.length]!
}

/**
 * Fill a text's channel tokens. A line with a key may call the channel by a nickname (calledBy); without one (mail, a
 * screen) it is the name. Other braces are left for the text's own fill, and run before this one: a name is never
 * read again for braces (the login refuses them anyway).
 */
export function fillChannel(text: string, c: Channel, key?: LineKey): string {
  if (!text.includes('{')) return text
  const said = calledBy(c, key, false)
  const mentioned = calledBy(c, key, true)
  return text.replace(CHANNEL_TOKEN, (_, t: string, at: number) => {
    const as = text[at - 1] === '@' ? mentioned : said
    switch (t) {
      case 'ch':
        return lower(as)
      case 'CH':
        return upper(as)
      case 'Ch':
        return as
      case 'chtag':
        return channelTag(c.name)
      default:
        return emotePrefix(c.name)
    }
  })
}

/** The letter on the channel's own avatar (the inbox's): its name's first, lowercased as the address is. */
export const channelInitial = (name: string): string => graphemes(lower(name))[0] ?? '?'

/** A channel with the nicknames guessed here. */
export const localChannel = (name: string): Channel => ({ name, nicks: localNicks(name), from: 'local' })

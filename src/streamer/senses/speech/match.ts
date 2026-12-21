// Pure matching for the speech sense: which on-screen name a transcript shouts out, and what the talk is about. No DOM,
// no timers: time comes in as an argument. Reshaped from the measured prototype (.drafts/streamer/spikes/webspeech/
// match.js); the numbers behind each rule are in .drafts/streamer/notes/spike-webspeech.md.
import { oneDeadwatch } from '../../deadwatch/name'
import type { SpokenName, TopicWords } from './types'

const LEET: Readonly<Record<string, string>> = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', 9: 'g' }
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine']
const TEENS = ['ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen',
  'nineteen']
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

/**
 * Words a streamer says around a shout-out. A name counts only with one of these within CUE_SPAN words: in the spike
 * this rule took false alarms on ordinary talk from 2 to 0 and lost no hits on the device.
 */
export const CUES: readonly string[] = [
  'shout', 'shoutout', 'thanks', 'thank', 'thx', 'welcome', 'appreciate', 'love', 'yo', 'hey', 'hi', 'hello', 'sup',
  // Chrome's engine writes "what's up" as 'Whatsapp' in interim results, and only puts it right in the final.
  'whats', 'whatsapp', 'gifted', 'gift', 'sub', 'subs', 'subbing', 'resub', 'follow', 'raid', 'mvp', 'goat', 'king',
  'queen', 'legend',
]
export const CUE_SPAN = 5
/** A name fires at most once per this long. */
export const SHOUTOUT_COOLDOWN_MS = 4000
/** The lowest name score that counts, but for rainbow names, whose bar is lower. */
export const MIN_NAME_SCORE = 0.75

const stripAccents = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '')

/** Transcript text to plain lower-case word tokens: "What's up, Ñoño!" -> ['whats', 'up', 'nono']. */
export function words(text: string): string[] {
  return stripAccents(oneDeadwatch(text).toLowerCase())
    .replace(/[^a-z0-9' ]+/g, ' ')
    .replace(/'/g, '')
    .split(' ')
    .filter(Boolean)
}

function sayNumber(n: number): string {
  if (n < 10) return ONES[n]
  if (n < 20) return TEENS[n - 10]
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? ' ' + ONES[n % 10] : '')
  return String(n)
    .split('')
    .map((d) => ONES[+d])
    .join(' ')
}

type Piece = { readonly word: string } | { readonly num: string }

/** A display name cut into words and numbers: decorations (xX_ _Xx), separators and camelCase undone, leet read. */
function pieces(display: string): Piece[] {
  const base = stripAccents(display).replace(/^[xX]{1,3}[_\-.]+|[_\-.]+[xX]{1,3}$/g, '')
  const parts = base
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
  const out: Piece[] = []
  for (const p of parts)
    for (const m of p.match(/[A-Za-z0-9]*[A-Za-z][A-Za-z0-9]*|[0-9]+/g) ?? []) {
      // Digits at either end are a number ('2Fast', 'slayer69'); digits between letters are leet ('n00b').
      const split = /^([0-9]*)(.*[A-Za-z])([0-9]*)$/.exec(m)
      if (!split) {
        out.push({ num: m })
        continue
      }
      const [, lead, mid, tail] = split
      if (lead) out.push({ num: lead })
      out.push({ word: mid.toLowerCase().replace(/[0-9]/g, (d) => LEET[d] ?? '') })
      if (tail) out.push({ num: tail })
    }
  return out
}

/**
 * Every way a name can be said, as spaced words. From the display name: 'n00bslayer69' gives 'noobslayer',
 * 'noobslayer sixty nine' and 'noobslayer 69'. Then the written spoken form and the aliases, as given.
 */
export function spokenForms(name: Pick<SpokenName, 'display' | 'say' | 'aliases'>): string[] {
  const ps = pieces(name.display)
  const join = (f: (p: Piece) => string | undefined) => ps.map(f).filter(Boolean).join(' ')
  const forms = new Set([
    join((p) => ('word' in p ? p.word : undefined)),
    join((p) => ('word' in p ? p.word : sayNumber(+p.num))),
    join((p) => ('word' in p ? p.word : p.num)),
    ...[name.say, ...(name.aliases ?? [])].map((a) => words(a).join(' ')),
  ])
  return [...forms].filter((f) => f.replace(/ /g, '').length >= 2)
}

/** A rough sound-alike key: the consonant skeleton after common English spelling rules. */
export function phonetic(s: string): string {
  let t = s.toLowerCase().replace(/[^a-z]/g, '')
  t = t.replace(/^kn|^gn|^pn|^wr/, (m) => m[1])
  t = t.replace(/ph/g, 'f').replace(/gh/g, 'g').replace(/ck/g, 'k').replace(/q/g, 'k').replace(/x/g, 'ks')
  t = t.replace(/c(?=[eiy])/g, 's').replace(/c/g, 'k').replace(/z/g, 's').replace(/sch/g, 'sk').replace(/sh/g, 'x')
  t = t.replace(/ch/g, 'x').replace(/th/g, 't').replace(/dg/g, 'j').replace(/wh/g, 'w').replace(/y/g, 'i')
  t = t.replace(/v/g, 'f')
  const first = t[0] ?? ''
  return (first + t.slice(1).replace(/[aeiouhw]/g, '')).replace(/(.)\1+/g, '$1')
}

function levenshtein(a: string, b: string): number {
  if (a === b) return 0
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const cur = [i]
    for (let j = 1; j <= b.length; j++)
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
    prev = cur
  }
  return prev[b.length]
}

const similarity = (a: string, b: string): number => 1 - levenshtein(a, b) / Math.max(a.length, b.length, 1)

/**
 * How much a heard letter string sounds like a name key, 0..1; 0 below the bar. Short keys must match nearly exactly,
 * unless the match is `generous` (a rainbow name), which lets a near miss through.
 */
export function nameScore(heard: string, key: string, generous = false): number {
  if (heard === key) return 1
  const spelled = similarity(heard, key)
  const pk = phonetic(key)
  const sounded = pk.length >= 2 ? similarity(phonetic(heard), pk) : 0
  // Sounding alike counts only for strings also spelled alike: consonant skeletons of long windows collide
  // ("so sleepy i need" and "sleepypanda" are both s-l-p-n-d).
  const score = spelled >= (generous ? 0.5 : 0.7) ? Math.max(spelled, sounded * 0.95) : spelled
  // Edits are cheap on short strings: "dave" and "gave" are 0.75 alike. Demand more of short keys.
  const need = generous
    ? key.length <= 4 ? 0.75 : key.length <= 6 ? 0.66 : 0.6
    : key.length <= 4 ? 0.99 : key.length <= 6 ? 0.85 : 0.75
  return score >= need ? score : 0
}

/** Words too common to stand for a rainbow name on their own. */
const FILLER = new Set(['the', 'and', 'for', 'with', 'you', 'not', 'but', 'its', 'mr', 'mrs', 'sir', 'big', 'lil',
  'little'])

/** A letter string to compare heard words with. */
export interface Key {
  readonly text: string
  /**
   * One word of a rainbow name ('waffle'). It matches a single heard word, by the strict bar, and never a cue word:
   * by the generous bar 'thank' was 'tank' and 'faster' was 'toaster' (bench, 20 rainbow names).
   */
  readonly word: boolean
}

/** A name made ready for matching: its spoken forms as letter strings. */
export interface NameKeys {
  readonly id: string
  readonly keys: readonly Key[]
  /** A rainbow name: its full forms match generously, its single words are keys too, and no cue word is needed. */
  readonly generous: boolean
}

export function nameKeys(names: readonly SpokenName[]): NameKeys[] {
  return names.map((n) => {
    const full = new Set(spokenForms(n).map((f) => f.replace(/ /g, '')))
    const keys: Key[] = [...full].map((text) => ({ text, word: false }))
    // (owner, 2026-12-14) "Shoutouts should be fairly generous about name recognition." Either word of a rainbow
    // name's written spoken form is enough; the digits in its handle are never said (SPEC 6).
    if (n.rainbow)
      for (const said of [n.say, ...(n.aliases ?? [])])
        for (const w of words(said))
          if (w.length >= 3 && !FILLER.has(w) && !/^[0-9]+$/.test(w) && !full.has(w)) keys.push({ text: w, word: true })
    return { id: n.id, keys, generous: !!n.rainbow }
  })
}

/** A name found in some words: the best window for it, and whether a cue word is near. */
export interface NameHit {
  readonly id: string
  readonly score: number
  /** The words heard as the name, as the recognizer wrote them. */
  readonly heard: string
  readonly cue: boolean
  /** A rainbow name, which fires without a cue word. */
  readonly generous: boolean
}

/**
 * Every name the words mention, best window per name, best first. Windows of 1 to 4 words are joined and compared with
 * each key, so 'glitch wizard', 'glitchwizard' and 'glitch wiz hard' can all match 'Gl1tchW1zard'.
 */
export function findNames(tokens: readonly string[], names: readonly NameKeys[]): NameHit[] {
  const best = new Map<string, { score: number; at: number; len: number; generous: boolean }>()
  for (let i = 0; i < tokens.length; i++)
    for (let len = 1; len <= 4 && i + len <= tokens.length; len++) {
      const window = tokens.slice(i, i + len)
      const heard = window.join('')
      if (heard.length < 3) continue
      for (const n of names)
        for (const { text: k, word } of n.keys) {
          if (word && len > 1) continue
          // A cue word is never part of a name heard loosely: 'bandit thank' is not 'biscuit tank'.
          if ((word || n.generous) && window.some((w) => CUES.includes(w))) continue
          // A window much longer or shorter than the key cannot be it.
          if (heard.length > k.length * 1.6 + 2 || heard.length < k.length * 0.6) continue
          const loose = n.generous && !word
          const score = nameScore(heard, k, loose)
          if (score === 0 || (score < MIN_NAME_SCORE && !loose)) continue
          const prev = best.get(n.id)
          if (!prev || score > prev.score) best.set(n.id, { score, at: i, len, generous: n.generous })
        }
    }
  const out: NameHit[] = []
  for (const [id, m] of best) {
    const before = tokens.slice(Math.max(0, m.at - CUE_SPAN), m.at)
    const near = [...before, ...tokens.slice(m.at + m.len, m.at + m.len + CUE_SPAN)]
    const cue = near.some((w) => CUES.includes(w))
    out.push({ id, score: m.score, heard: tokens.slice(m.at, m.at + m.len).join(' '), cue, generous: m.generous })
  }
  return out.sort((a, b) => b.score - a.score)
}

/** A shout-out the spotter accepted. */
export interface Spotted extends NameHit {
  readonly final: boolean
}

/**
 * The words a result's new hypothesis dropped from the front of its last one. Chrome's on-device engine sometimes
 * rewrites an interim from a later word on: "Yo sh" became "To captain" (the final read "Yo shout out to captain
 * crunchwrap ..."). A first word that only grows or shrinks ('rel', 'relo') or comes later in the new one dropped nothing,
 * and nor did one that starts with the same sound: that is the same word heard again ("Shout" became "Shadow" and then
 * "Shout out" again).
 */
export function droppedFront(before: readonly string[], now: readonly string[]): string[] {
  const [b, n] = [before[0], now[0]]
  if (b === undefined || n === undefined || b.startsWith(n) || n.startsWith(b) || now.includes(b)) return []
  if (phonetic(b)[0] === phonetic(n)[0]) return []
  const kept = before.indexOf(n)
  return before.slice(0, kept < 0 ? before.length : kept)
}

/**
 * Turns a stream of recognition results into shout-outs. Interim results repeat themselves as they grow, so a name
 * fires once per result (`slot`) and not again within SHOUTOUT_COOLDOWN_MS. A match counts with a cue word near, or
 * for a rainbow name; a match that does not count does not start the cooldown. Words the engine dropped from the front
 * of a result were still said, just before the rest: they stay in front of it for the cue rule until it settles.
 */
export function createSpotter(): {
  setNames(names: readonly SpokenName[]): void
  /** `front`: words said just before a new result began that it did not hear (another session heard them). */
  spot(slot: string, tokens: readonly string[], final: boolean, now: number, front?: readonly string[]): Spotted[]
} {
  let keys: NameKeys[] = []
  let fired = new Set<string>()
  const last = new Map<string, number>()
  /** Each unsettled result's last hypothesis, and the words dropped from its front so far. */
  let open = new Map<string, { tokens: readonly string[]; lead: readonly string[] }>()
  return {
    setNames(names) {
      keys = nameKeys(names)
    },
    spot(slot, tokens, final, now, front = []) {
      const was = open.get(slot)
      const lead = (was ? [...was.lead, ...droppedFront(was.tokens, tokens)] : front).slice(-CUE_SPAN)
      if (final) open.delete(slot)
      else {
        // A session that ends drops its unsettled results unsettled; forgetting them all now and then costs nothing.
        if (open.size > 200) open = new Map()
        open.set(slot, { tokens, lead })
      }
      const out: Spotted[] = []
      for (const m of findNames([...lead, ...tokens], keys)) {
        const key = `${slot}:${m.id}`
        const cooling = now - (last.get(m.id) ?? -Infinity) < SHOUTOUT_COOLDOWN_MS
        if (!(m.cue || m.generous) || fired.has(key) || cooling) continue
        // Slots only grow; forgetting them all now and then costs at most one repeat, after the cooldown.
        if (fired.size > 4000) fired = new Set()
        fired.add(key)
        last.set(m.id, now)
        out.push({ ...m, final })
      }
      return out
    },
  }
}

/** A phrase for the recognizer's contextual biasing, with its boost. */
export interface Phrase {
  readonly text: string
  readonly boost: number
}

/** The game's own proper nouns. */
export const GAME_PHRASES: readonly string[] = ['gacha', 'gamblor', 'deadwatch', 'claude', 'roblox']
/**
 * Boosts, measured in Chrome 158 (.drafts/streamer/notes/fix-speech-r1.md). Boosted 3, a phrase of several words made
 * the engine hold its interim results at that phrase's first word until the line settled, and the shout-out came with
 * the final, about 2 s late: "yo shout out to" stayed "Yo shao" ('shao long bao bao'), and "what's up Taco Tuesday"
 * stayed "What's up taco". At 2 it went away in 8 runs of three recordings, but not for every voice: with another
 * (verify-speech-r2) "Yo sh" still stalled 1.1 to 1.5 s and was then rewritten from a later word, without the cue,
 * which the spotter now keeps (droppedFront). A single word has no first word to stop at, and at 3 it still turns a
 * near miss into a short name ('date' into 'dave'), which 2 did not.
 */
const WORD_BOOST = 3
const SEVERAL_WORDS_BOOST = 2
const GAME_BOOST = 2

/**
 * What to bias the recognizer toward: every spoken form of each name on screen, except names that are everyday words,
 * and the game's proper nouns. With these the spike heard 39 of 40 shout-outs; without, 33.
 */
export function phrasesFor(names: readonly SpokenName[]): Phrase[] {
  const out = new Map<string, number>()
  for (const n of names)
    if (!n.ordinaryWord) for (const f of spokenForms(n)) out.set(f, f.includes(' ') ? SEVERAL_WORDS_BOOST : WORD_BOOST)
  for (const w of GAME_PHRASES) if (!out.has(w)) out.set(w, GAME_BOOST)
  return [...out].map(([text, boost]) => ({ text, boost }))
}

/** The topics of the spike, which the game replaces with its own words through setTopics. */
export const DEFAULT_TOPICS: TopicWords = {
  gacha: {
    strong: ['gacha', 'gamblor', 'jackpot', 'slots', 'slot'],
    weak: ['spin', 'spins', 'spinning', 'pull', 'pulls', 'banner', 'legendary', 'rare', 'odds', 'gamble', 'gambling',
      'roll', 'coins', 'bet', 'win', 'lose'],
  },
  vibecoding: {
    strong: ['claude', 'prompt', 'prompting', 'roblox', 'codex', 'coding', 'code'],
    weak: ['agent', 'agents', 'bug', 'bugs', 'build', 'script', 'terminal', 'deploy', 'harness', 'swarm', 'model',
      'tokens', 'compile', 'game', 'feature'],
  },
  deadwatch: {
    strong: ['deadwatch', 'headshot', 'sniper'],
    weak: ['shoot', 'shot', 'aim', 'gun', 'reload', 'enemy', 'enemies', 'kill', 'kills', 'frag', 'spawn', 'map', 'ammo',
      'peek'],
  },
  chat: {
    strong: ['chat', 'donation', 'raid', 'gifted'],
    weak: ['subs', 'sub', 'viewers', 'mods', 'emote', 'follow', 'followers', 'stream', 'donate', 'guys'],
  },
}

/** A crude English stem, so 'pulled', 'pulls' and 'pulling' all meet 'pull'. */
export const stem = (w: string): string =>
  w.length > 3 ? w.replace(/(ing|ed|s)$/, '').replace(/e$/, '').replace(/(.)\1$/, '$1') : w

/** Each topic's score for some words: a strong word counts 2, a weak one 1. */
export function topicScores(tokens: readonly string[], topics: TopicWords): Record<string, number> {
  const stems = tokens.map(stem)
  const out: Record<string, number> = {}
  for (const [topic, { strong, weak }] of Object.entries(topics)) {
    const s = new Set(strong.map(stem))
    const w = new Set(weak.map(stem))
    out[topic] = stems.reduce((n, x) => n + (s.has(x) ? 2 : w.has(x) ? 1 : 0), 0)
  }
  return out
}

/** The topic of some words, or null: the best topic needs 2 points and a clear lead over the next. */
export function topicOf(tokens: readonly string[], topics: TopicWords): string | null {
  const ranked = Object.entries(topicScores(tokens, topics)).sort((a, b) => b[1] - a[1])
  const [first, second] = ranked
  if (!first) return null
  return first[1] >= 2 && first[1] > (second?.[1] ?? 0) ? first[0] : null
}

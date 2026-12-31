// Plays a script (content/happenings): who types what, one after another, at the pace somebody reads it.
import type { HappeningId, Item, Sees, Who } from '../../../content/happenings/script'
import { RAIDS, isRaider } from '../../../content/happenings'
import { afterwards } from '../../afterwards'
import { pick } from '../../rng'
import type { GameState } from '../../types'
import { clamp, emit } from '../../util'
import { SOURCES } from '../desk'
import { chatter, fill, say } from '../chat'
import { ofMaking } from '../chat/needs'
import { owns } from '../stuff'
import { HAPPENING } from './tuning'
import type { Scene } from './types'

const T = HAPPENING

/** Who is in it, and the word of his they repeat. */
export interface Cast {
  kind: HappeningId
  who: Record<string, string>
  said: number | null
}

const newcomers = (kind: HappeningId): readonly string[] => (isRaider(kind) ? RAIDS[kind].names : [])

/** The name behind a part of the script. Those with a number keep theirs. */
function nameOf(s: GameState, c: Cast, who: Who): string {
  const { dice } = s.happening
  if (who === '=') return c.who.last ?? chatter(s)
  const part = /^([rc])(\d?)$/.exec(who)
  if (!part) return who
  const kept = part[2] ? c.who[who] : undefined
  if (kept) return kept
  const taken = Object.values(c.who)
  const free = newcomers(c.kind).filter((n) => !taken.includes(n))
  const name = part[1] === 'r' && free.length > 0 ? pick(dice, free) : chatter(s)
  if (part[2]) c.who[who] = name
  return name
}

/** A line as they type it: names of those with a part, and his word, which only the page knows (ui/windows/chat/heard.ts). */
export function worded(s: GameState, c: Cast, text: string): string {
  for (const [, part] of text.matchAll(/\{([rc]\d)\}/g)) nameOf(s, c, part!)
  const { said } = c
  const his = said === null ? { said: 'that', SAID: 'THAT' } : { said: `{said${said}}`, SAID: `{SAID${said}}` }
  return fill(s, text, { ...c.who, ...his, clip: '{clip}', CLIP: '{CLIP}' })
}

export function types(s: GameState, c: Cast, who: Who, text: string, told: string | null = null): void {
  if (afterwards(s) && ofMaking(text)) return
  const from = nameOf(s, c, who)
  const line = say(s, worded(s, c, text), from, 'plain', told ?? undefined)
  if (isRaider(c.kind) && (newcomers(c.kind).includes(from) || /^r\d?$/.test(who) || from === RAIDS[c.kind].name)) line.look = c.kind
  c.who.last = from
}

const main = (s: GameState): Sees => {
  const { share } = s.audience
  const most = SOURCES.reduce((a, b) => (share[b] > share[a] ? b : a))
  if (most === 'terminal' && afterwards(s)) return 'else' // nobody types there any more
  return most === 'gacha' || most === 'deadwatch' || most === 'roblox' || most === 'terminal' ? most : 'else'
}
export const sees = main

/** The first line after he has spoken carries what he said, a crowd's too. */
function answers(s: GameState, scene: Scene, who: Who, text: string): void {
  types(s, scene, who, text, scene.told)
  scene.told = null
}

/** Seconds a line needs before the next: longer for a longer one. */
const reading = (text: string): number => clamp(T.gap.least + text.length * T.gap.letter, 0, T.gap.most)

/** The next of the script, now. Returns the seconds until the one after it. */
export function next(s: GameState, scene: Scene): number {
  const item = scene.queue.shift()
  if (!item) return 0
  if ('seen' in item) {
    scene.queue.unshift(...(item.seen[main(s)] ?? item.seen.else))
    return 0
  }
  if ('owns' in item) {
    scene.queue.unshift(...(owns(s, item.owns) ? item.then : (item.else ?? [])))
    return 0
  }
  if ('became' in item) {
    scene.answer = item.became
    return 0
  }
  if ('hush' in item) return item.hush
  if ('look' in item) {
    scene.look = item.look
    scene.lookAt = scene.t
    emit(s, { type: 'happening/look', kind: scene.kind, look: item.look })
    return 0
  }
  if ('beat' in item) scene.part = 'here'
  if ('beat' in item || 'ask' in item) return 0
  if (scene.part === 'alert') scene.part = 'comes'
  if ('on' in item) {
    const text = worded(s, scene, item.says)
    scene.says = { who: item.on, text, at: scene.t }
    emit(s, { type: 'happening/says', kind: scene.kind, who: item.on })
    return pace(scene, reading(text) * 1.5)
  }
  if ('wall' in item) {
    const sec = item.sec ?? T.wallSec
    scene.mass = { lines: item.wall, left: item.n, every: sec / item.n, by: item.by ?? 'r', last: '' }
    return sec + T.breathSec
  }
  const [who, text] = item
  answers(s, scene, who, text)
  return pace(scene, reading(text))
}

/** The next line may say itself how long after this one it comes. */
function pace({ queue }: Scene, sec: number): number {
  const [n] = queue
  const own = n && (Array.isArray(n) ? (n as readonly [string, string, number?])[2] : 'on' in n ? n.gap : undefined)
  return own ?? sec
}

/** A crowd types, one after another. */
export function crowd(s: GameState, scene: Scene, dt: number): void {
  const m = scene.mass
  if (!m) return
  scene.massOwed += dt / m.every
  for (; scene.massOwed >= 1 && m.left > 0; scene.massOwed--, m.left--) {
    const other = m.lines.filter((x) => x !== m.last)
    m.last = pick(s.happening.dice, other.length > 0 ? other : m.lines)
    answers(s, scene, m.by, m.last)
  }
  if (m.left <= 0) scene.mass = null
}

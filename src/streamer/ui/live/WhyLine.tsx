// The line under the interest needle: why interest is falling, or held at day 1's floor, and what to press
// (play-first10: a keys player typing a prompt with Gacha Gamblor idle on stream lost 10-40 interest each time, and
// nothing said why). The reason is the audience system's (sim/systems/audience/why.ts); this only words it, with keys
// the router takes. It holds a few seconds and waits for a new reason to last before it changes, so it never flickers.
import { useRef } from 'react'
import { WHY_TEXT } from '../../content/screens'
import { interestWhy } from '../../sim/systems/audience/why'
import type { Why } from '../../sim/systems/audience/why'
import type { PaneId, Source } from '../../sim/systems/desk/types'
import { handsOnGame } from '../../sim/systems/senses'
import type { GameState } from '../../sim/types'
import { airKeys } from '../desk/AirHint'
import { altCap } from '../KeyCap'
import { BUILDS, PANE_KEY } from '../panes'

const fill = (t: string, v: Record<string, string | number>): string =>
  t.replace(/\{(\w+)\}/g, (a, k: string) => String(v[k] ?? a))

export interface WhySaid {
  words: string
  keys: string[]
  fix: string
}

const PANE: Partial<Record<Source, PaneId>> = { gacha: 'gacha', overlock: 'overlock', roblox: 'roblox', terminal: 'term:1' }

const nameOf = (s: GameState, src: Source): string =>
  src === 'gacha' ? 'Gacha Gamblor' : src === 'overlock' ? 'Overlock' : src === 'roblox' ? BUILDS[s.build.tier]! : 'Code'

/**
 * The reason in words, with the keys that act on it. A playtest the hands drive is the game's own ask (it stamps
 * features), and it ends by itself: a key that takes the hands to another window waits for it, whatever the reason
 * (verify-day1-w3h-r2: "Code would hold chat better [Alt 4 Alt ↵]" all through the first drive; following it ends the
 * drive. land-day1-w3h: since a build's first look is worth watching (AUDIENCE.gameLook) the code is no longer better
 * on the first drive, and "Questions go unanswered [Alt 1]" came instead). Keys the game takes, T and =, stay.
 */
export function whySaid(s: GameState, w: Why): WhySaid {
  const said = sayWhy(s, w)
  const away = said.keys.some((k) => k.startsWith(altCap('')))
  return away && handsOnGame(s) === 'roblox' ? { ...said, keys: [], fix: WHY_TEXT.fix.drive } : said
}

function sayWhy(s: GameState, w: Why): WhySaid {
  const T = WHY_TEXT
  const F = T.fix
  const mic = s.senses.config.mic !== 'off'
  const camera = s.senses.config.camera
  // Alt+Enter puts the terminal that has the keys on stream, or fills the stream with it, when the router says so.
  const enter = w.hands === 'terminal' && airKeys(s).some((k) => k.key === '↵')
  // Alt+Enter fills the stream with the code when it is already in a half, else puts it on (AirHint airKeys).
  const code = s.audience.share.terminal > 0 ? F.fill : F.code
  // A game that stops while the keys type: Gacha Gamblor spun by hand, Overlock played by hand. Claude Auto-Spin and
  // the autopilot play on (verify-day1-w3h-r1: "Gacha Gamblor idle while you type" over a ball a second).
  const i = s.audience.inputs
  const stops = (w.main === 'gacha' && !i.gacha.auto) || (w.main === 'overlock' && !i.overlock.autopilot)
  // Typing with such a game on stream: the machine stops and nobody talks, whichever of the two the audience feels
  // first; measured, the code on stream loses least (content/screens.ts WHY_TEXT). Whatever the reason the audience
  // names first, unanswered questions or a face (= types in a terminal) included: the typing is what changed
  // (verify-day1-w3h-r2: "Questions go unanswered" for 6-7 s before the typist's line).
  if (enter && stops && !w.broke)
    return { words: fill(T.typing, { game: nameOf(s, w.main) }), keys: [altCap('↵')], fix: code }
  switch (w.kind) {
    case 'idle':
      if (w.broke) return { words: T.broke, keys: [altCap(PANE_KEY.overlock)], fix: F.free }
      if (w.hands === 'game')
        return w.source === 'gacha'
          ? { words: fill(T.idle, { game: nameOf(s, 'gacha') }), keys: ['Space'], fix: F.spin }
          : { words: fill(T.idle, { game: nameOf(s, w.source) }), keys: [], fix: F.shoot }
      return { words: fill(T.idleAway, { game: nameOf(s, w.source) }), keys: [altCap(PANE_KEY[PANE[w.source]!])], fix: F.play }
    case 'empty':
      return { words: T.empty, keys: [altCap(PANE_KEY.gacha)], fix: F.gacha }
    case 'quiet':
      if (mic) return { words: w.hands === 'terminal' ? T.typingQuiet : T.quiet, keys: [], fix: F.speak }
      // The keys type in a terminal, so T is a letter there: a Say line from chat is the talk in reach.
      if (w.hands === 'terminal') return { words: T.typingQuiet, keys: [altCap(PANE_KEY.chat)], fix: F.say }
      if (w.hands === 'game') return { words: T.quiet, keys: ['T'], fix: F.callout }
      return { words: T.quiet, keys: [altCap(PANE_KEY.chat)], fix: F.say }
    case 'bored':
      return camera ? { words: T.bored, keys: [], fix: F.bigFace } : { words: T.bored, keys: ['='], fix: F.grin }
    case 'better': {
      if (w.source === 'terminal' && enter)
        return { words: fill(T.better, { best: nameOf(s, w.source) }), keys: [altCap('↵')], fix: s.audience.share.terminal > 0 ? F.fill : F.show }
      const keys =
        w.source === 'terminal' ? [altCap(PANE_KEY['term:1']), altCap('↵')] : [altCap(PANE_KEY[PANE[w.source] ?? 'gacha'])]
      return { words: fill(T.better, { best: nameOf(s, w.source) }), keys, fix: F.show }
    }
    case 'asks':
      return { words: T.asks, keys: [altCap(PANE_KEY.chat)], fix: F.answer }
  }
}

/** A line holds at least this long, and a new reason (or none) must last this long before it replaces it. */
export const WHY_HOLD_SEC = 4
export const WHY_SETTLE_SEC = 1.5

interface Held {
  said: WhySaid | null
  key: string
  since: number
  next: { key: string; since: number } | null
}

const keyOf = (w: WhySaid | null): string => (w ? `${w.words}|${w.keys.join()}|${w.fix}` : '')

/**
 * What the line shows at stream second `now`, given what it showed: a new reason, or none, shows only once it has
 * lasted WHY_SETTLE_SEC, a line after nothing too (verify-day1-w3h-r2: a line shown at once came back 0.1 s after it
 * went), and a line holds at least WHY_HOLD_SEC. Pure, for the test.
 */
export function holdWhy(prev: Held | null, said: WhySaid | null, now: number): Held {
  const key = keyOf(said)
  const p: Held = !prev || now < prev.since ? { said: null, key: '', since: now, next: null } : prev
  if (key === p.key) return { ...p, said, next: null }
  const next = p.next?.key === key ? p.next : { key, since: now }
  const held = p.said === null || now - p.since >= WHY_HOLD_SEC
  if (held && now - next.since >= WHY_SETTLE_SEC) return { said, key, since: now, next: null }
  return { ...p, next }
}

/** One step of the line: the audience's reason (held up while a line is up), worded, then held. */
export function stepWhy(prev: Held | null, s: GameState): Held {
  const w = interestWhy(s, !!prev?.said)
  return holdWhy(prev, w ? whySaid(s, w) : null, s.clock.sec)
}

/** The line to show now, held: null while there is nothing to say. */
export function useWhy(s: GameState): WhySaid | null {
  const held = useRef<Held | null>(null)
  held.current = stepWhy(held.current, s)
  return s.clock.phase === 'live' ? held.current.said : null
}

/** The line under the needle: why, then the keys and what they do. */
export function WhyLine({ said }: { said: WhySaid }) {
  return (
    <span className="sm-why" data-why role="status">
      <span className="w">{said.words}</span>
      {said.keys.map((k) => (
        <kbd key={k} className="sm-key">
          {k}
        </kbd>
      ))}
      <span className="f">{said.fix}</span>
    </span>
  )
}

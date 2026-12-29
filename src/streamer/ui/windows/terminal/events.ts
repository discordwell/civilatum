// What the terminals say that is not a line of a log: a moment in one flashes big across it for a few seconds, so the
// funny part reads from across the desk; a finished feature is held up for everybody to see; a refused key shows
// under its prompt; notices go to the private toasts. One subscription, made when this module loads.
import type { FeatureId } from '../../../builds'
import { termOf } from '../../../sim/systems/agents'
import type { LineKind, Terminal } from '../../../sim/systems/agents/types'
import { NOBODY_LOOKS } from '../../../content/coding'
import type { MomentKind } from '../../../content/coding'
import { complete } from '../../../sim/systems/build'
import type { GameEvent, GameState } from '../../../sim/types'
import { onEvents } from '../../store'
import { toast } from '../../toasts'
import { DONE_SEC } from './view'

export type Tone = 'good' | 'bad' | 'wait'

/** A moment flashed over a terminal: a big headline, and the line that made it, as the log printed it. */
/** When something was said: the clock goes through every second of it once a day. */
interface Said {
  at: number // clock sec
  day: number
}

export interface Flash extends Said {
  id: number
  head: string
  line: string | null
  tone: Tone
}

/** So many letters of what Claude says stand on his card at once. */
const PART = 46
/** Sentence by sentence, or a few short ones together. */
export function partsOf(text: string): string[] {
  const parts: string[] = []
  for (const x of text.split(/(?<=[.!?]) /)) {
    const last = parts.at(-1)
    if (last && last.length + 1 + x.length <= PART) parts[parts.length - 1] = `${last} ${x}`
    else parts.push(x)
  }
  return parts
}

/** A flash holds this long (clock seconds: a paused stream holds it too), and longer for what is quoted in several parts; a refusal under the prompt, this long. */
const FLASH_SEC = 3.6
const PART_SEC = 2.1
export const flashSec = (f: Flash): number => Math.max(FLASH_SEC, f.line ? partsOf(f.line).length * PART_SEC : 0)
export const REFUSAL_SEC = 2.5

/** The moments a terminal flashes, each with the kind of line it quotes. The rest are chat's and the top bar's. */
const BIG: Partial<Record<MomentKind, { head: string; tone: Tone; quote?: LineKind }>> = {
  steer: { head: 'STEERED', tone: 'good', quote: 'reply' },
  explosion: { head: 'BOOM', tone: 'bad', quote: 'warn' },
  // A stall's own words stay on the bar over the log's foot for as long as it lasts: the flash is only the headline.
  broke: { head: '$0.00', tone: 'bad' },
  mergeConflict: { head: 'MERGE CONFLICT', tone: 'bad', quote: 'warn' },
  slam: { head: 'FROM THE TOP', tone: 'bad', quote: 'error' },
  pause: { head: 'PAUSE IT', tone: 'wait' },
}

/** A feature that has just been finished, in the terminal that finished it. */
export interface Finished extends Said {
  feature: FeatureId
}

const flashes = new Map<number, Flash>()
const finished = new Map<number, Finished>()
const refusals = new Map<number, Said & { why: string }>()
let nextId = 1

const now = (s: GameState): Said => ({ at: s.clock.sec, day: s.clock.day })
/** Regression (2026-12-29): only the second was compared, and a merge conflict of day 5 stood on the card again on days 6 and 7, at 9:23. */
const fresh = (s: GameState, { at, day }: Said, sec: number): boolean => day === s.clock.day && s.clock.sec >= at && s.clock.sec - at < sec

export function flashOf(s: GameState, term: number): Flash | null {
  const f = flashes.get(term)
  return f && fresh(s, f, flashSec(f)) ? f : null
}

export function finishedIn(s: GameState, term: number): Finished | null {
  const f = finished.get(term)
  return f && fresh(s, f, DONE_SEC) ? f : null
}

export function refusalOf(s: GameState, term: number): string | null {
  const r = refusals.get(term)
  return r && fresh(s, r, REFUSAL_SEC) ? r.why : null
}

/** The newest line of a kind, for a flash to quote. */
const lastOf = (t: Terminal, kind: LineKind): string | null =>
  [...t.lines].reverse().find((l) => l.kind === kind)?.text ?? null

export function onAgentsEvent(ev: GameEvent, s: GameState): void {
  switch (ev.type) {
    case 'agents/moment': {
      const big = BIG[ev.kind]
      const t = ev.term === null ? undefined : termOf(s, ev.term)
      if (!big || !t) return
      const line = big.quote ? lastOf(t, big.quote) : null
      flashes.set(t.id, { id: nextId++, head: big.head, line, tone: big.tone, ...now(s) })
      return
    }
    case 'build/landed': {
      // Points land only on a feature that still needs some, so this is the once that finishes it.
      if (!complete(s, ev.feature)) return
      // His who finished it, though he is on the next thing already: another one's card celebrated it (a newcomer, 2026-12-29).
      if (ev.term !== undefined) finished.set(ev.term, { feature: ev.feature, ...now(s) })
      return
    }
    case 'guests/leave':
      if (!s.agents.fast) for (const t of s.agents.terminals) if (t.job) flashes.set(t.id, { id: nextId++, head: `${ev.guest.toUpperCase()} LEFT`, line: NOBODY_LOOKS[(t.id - 1) % NOBODY_LOOKS.length]!, tone: 'wait', ...now(s) })
      return
    case 'agents/refused':
      if (ev.term !== null) refusals.set(ev.term, { why: ev.why, ...now(s) })
      else toast({ title: ev.why, tone: 'wait' })
      return
    case 'agents/notice':
      if (ev.text) toast({ title: ev.text })
      return
  }
}

let installed = false

/** Listen once, for the whole page. */
export function installAgentsEvents(): void {
  if (installed) return
  installed = true
  onEvents(onAgentsEvent)
}

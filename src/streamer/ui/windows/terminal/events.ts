// What the agents say that is not a line of a log: a moment in a terminal flashes big across it for a few seconds, so
// the funny part reads from across the desk (harness.md 10, 11 and 13); a refused key shows under its prompt; notices
// and the receipts of a terminal nobody can see go to the private toasts. One subscription, made when this module
// loads: no window is always open to hold it, since any of them can be minimized.
import { windowOf } from '../../../sim/systems/desk'
import type { PaneId } from '../../../sim/systems/desk/types'
import { termOf } from '../../../sim/systems/agents'
import type { LineKind, Terminal } from '../../../sim/systems/agents/types'
import type { MomentKind } from '../../../content/coding'
import type { GameEvent, GameState } from '../../../sim/types'
import { onEvents } from '../../store'
import { toast } from '../../toasts'

export type Tone = 'good' | 'bad' | 'wait' | 'hype'

/** A moment flashed over a terminal: a big headline, and the line that made it, as the log printed it. */
export interface Flash {
  id: number
  head: string
  line: string | null
  tone: Tone
  at: number // clock sec
}

/** A flash holds this long (clock seconds: a paused stream holds it too); a refusal under the prompt, this long. */
export const FLASH_SEC = 3.6
export const REFUSAL_SEC = 2.5

/** The moments a terminal flashes, each with the kind of line it quotes. The rest are chat's and the top bar's. */
const BIG: Partial<Record<MomentKind, { head: string; tone: Tone; quote?: LineKind }>> = {
  steer: { head: 'STEERED', tone: 'good', quote: 'reply' },
  judge: { head: 'SENT BACK', tone: 'wait', quote: 'banner' },
  explosion: { head: 'BOOM', tone: 'bad', quote: 'warn' },
  sideQuest: { head: 'SIDE QUEST', tone: 'hype', quote: 'warn' },
  firstSwarm: { head: 'SWARM ×3', tone: 'hype' },
  firstConductor: { head: 'ON ITS OWN', tone: 'hype' },
  // A stall's own words stay on the bar over the log's foot for as long as it lasts: the flash is only the headline.
  broke: { head: '$0.00', tone: 'bad' },
  agentCap: { head: 'NO FREE AGENTS', tone: 'wait' },
  mergeConflict: { head: 'MERGE CONFLICT', tone: 'bad', quote: 'warn' },
  slam: { head: 'FROM THE TOP', tone: 'bad', quote: 'error' },
  pause: { head: 'PAUSE IT', tone: 'wait' },
}

const flashes = new Map<number, Flash>()
const refusals = new Map<number, { why: string; at: number }>()
let nextId = 1

const fresh = (s: GameState, at: number, sec: number): boolean => s.clock.sec >= at && s.clock.sec - at < sec

export function flashOf(s: GameState, term: number): Flash | null {
  const f = flashes.get(term)
  return f && fresh(s, f.at, FLASH_SEC) ? f : null
}

export function refusalOf(s: GameState, term: number): string | null {
  const r = refusals.get(term)
  return r && fresh(s, r.at, REFUSAL_SEC) ? r.why : null
}

/** The newest line of a kind, for a flash to quote. */
const lastOf = (t: Terminal, kind: LineKind): string | null =>
  [...t.lines].reverse().find((l) => l.kind === kind)?.text ?? null

/** A terminal the player cannot see: its window is minimized (or it has none). */
const hidden = (s: GameState, term: number): boolean => windowOf(s.desk, `term:${term}` as PaneId)?.minimized ?? true

/** The receipt's own words, split for a toast: "COOK IT done 62 s · Police Cruiser +141 (86%)" and the rest. */
function receiptToast(text: string): { title: string; detail: string } {
  const parts = text.split(' · ')
  return { title: parts.slice(0, 2).join(' · '), detail: parts.slice(2).join(' · ') }
}

export function onAgentsEvent(ev: GameEvent, s: GameState): void {
  switch (ev.type) {
    case 'agents/moment': {
      const big = BIG[ev.kind]
      const t = ev.term === null ? undefined : termOf(s, ev.term)
      if (!big || !t) return
      const line = big.quote ? lastOf(t, big.quote) : null
      flashes.set(t.id, { id: nextId++, head: big.head, line, tone: big.tone, at: s.clock.sec })
      return
    }
    case 'agents/refused':
      if (ev.term !== null && !hidden(s, ev.term)) refusals.set(ev.term, { why: ev.why, at: s.clock.sec })
      else toast({ title: ev.why, tone: 'wait' })
      return
    case 'agents/notice':
      if (ev.text) toast({ title: ev.text })
      return
    case 'agents/receipt':
      if (hidden(s, ev.term)) toast({ ...receiptToast(ev.text), tone: 'good' })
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

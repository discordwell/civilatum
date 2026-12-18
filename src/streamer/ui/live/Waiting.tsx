// Terminals that wait on the player, on the top bar with their keys while they wait (play-first10: an ALLOW? sat in a
// tab behind another for minutes, and a terminal's question went unseen). Most urgent first: a permission prompt stops
// its job, a wrong turn lands when its seconds run out, an idle terminal's question waits for a prompt.
import { WAIT_TEXT } from '../../content/screens'
import { AGENTS, showingTurn } from '../../sim/systems/agents'
import type { PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { KeyCap, keyCap } from '../KeyCap'
import { paneTitle } from '../panes'
import { act } from '../store'
import { termState } from '../windows/terminal/view'

export type WaitWhy = 'ask' | 'steer' | 'question'

export interface Waiting {
  pane: PaneId
  why: WaitWhy
  left: number | null // a wrong turn's seconds to steer it
}

const RANK: Record<WaitWhy, number> = { ask: 0, steer: 1, question: 2 }

/** The terminals waiting on the player while live, most urgent first, then by number. */
export function waitingTerminals(s: GameState): Waiting[] {
  if (s.clock.phase !== 'live') return []
  const out: Waiting[] = []
  for (const t of s.agents.terminals) {
    const pane: PaneId = `term:${t.id}`
    const st = termState(s, t)
    if (st === 'ask') out.push({ pane, why: 'ask', left: null })
    else if (st === 'steer') out.push({ pane, why: 'steer', left: Math.ceil(showingTurn(t.job)!.left) })
    // Idle, it asked its question (jobs.ts idle) and nobody has started the next prompt.
    else if (st === 'idle' && !t.auto && t.idleSec >= AGENTS.idleAskSec && t.prompt.at === 0 && t.lines.at(-1)?.kind === 'ask')
      out.push({ pane, why: 'question', left: null })
  }
  return out.sort((a, b) => RANK[a.why] - RANK[b.why])
}

export const waitWords = (w: Waiting): string =>
  w.why === 'steer' ? WAIT_TEXT.steer.replace('{left}', String(w.left)) : WAIT_TEXT[w.why]

/**
 * The most urgent with its words and its key, the rest counted, each named in the count's title: at 1280x720 with a full
 * strip the bar has room for no more (build-day1-w3h: a second chip with its key ran over the build meter).
 */
export function WaitingChips({ s }: { s: GameState }) {
  const [first, ...rest] = waitingTerminals(s)
  if (!first) return null
  const title = (w: Waiting): string =>
    `${WAIT_TEXT.title.replace('{name}', paneTitle(w.pane, s).title).replace('{key}', keyCap(w.pane))} ${waitWords(w)}`
  return (
    <nav className="sm-waits" aria-label="Terminals waiting" data-cell="waits">
      <button
        className={`sm-wait ${first.why}`}
        data-wait={first.why}
        title={title(first)}
        onClick={() => act({ type: 'desk/focus', pane: first.pane })}
      >
        <KeyCap pane={first.pane} />
        <span>{waitWords(first)}</span>
      </button>
      {rest.length > 0 && (
        <span className="sm-wait more" title={rest.map(title).join('\n')}>
          +{rest.length}
        </span>
      )}
    </nav>
  )
}

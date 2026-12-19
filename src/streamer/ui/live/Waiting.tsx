// Terminals that wait on the player, on the top bar with their keys while they wait (play-first10: an ALLOW? sat in a
// tab behind another for minutes, and a terminal's question went unseen). Most urgent first: a permission prompt stops
// its job, a wrong turn lands when its seconds run out, an idle terminal's question waits for a prompt.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { RefObject } from 'react'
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

/** One word for the chip on a bar that has room for little more than its key. */
export const waitWord = (w: Waiting): string => WAIT_TEXT.short[w.why]

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * How much of the chip the bar has room for: its key and words, its key and a word, or nothing. Never its key alone
 * (verify-day1-w3h-r3: a bare "Alt 4" on day 1's bar at 1440x900 said nothing of what waited); the terminal's own
 * window says it then.
 */
type Room = 'words' | 'short' | 'none'
const SMALLER: Record<Room, Room> = { words: 'short', short: 'none', none: 'none' }
const LARGER: Record<Room, Room> = { none: 'short', short: 'words', words: 'words' }
/** The px the bar's gap keeps once the chip grows: a pixel's rounding either way. */
const SLACK = 2

/**
 * What the chip takes from the bar besides its own width when it shows: its margin, and the bar's gap between two
 * cells, which a hidden chip does not take. fix-screens-w3i-r2: counted as 8 px where they are 14 (6 + 8), on a bar
 * whose gap held 9 to 14 px more than the chip the chip came back, cut the meter's name, went, and came back again in
 * the same frame, until React stopped the page (error #185, verify-screens-w3i-r2 on the playtest fixture; band.mjs).
 */
const besides = (el: HTMLElement, bar: HTMLElement): number =>
  (parseFloat(getComputedStyle(el).marginRight) || 0) + (parseFloat(getComputedStyle(bar).columnGap) || 0)

/**
 * The build meter has given way: its name is cut, or its bar is narrower than its full width (the bar goes first when
 * the stage is a stamp count, which never shortens: project.css). Layout widths, which the 1280 scale leaves alone.
 */
const squeezed = (stage: HTMLElement, meter: HTMLElement): boolean =>
  stage.scrollWidth > stage.clientWidth || meter.offsetWidth < (parseFloat(getComputedStyle(meter).maxWidth) || 0)

/**
 * The chip gives way before the build meter: while the meter is squeezed at all, its name by a single pixel too
 * (verify-day1-w3h-r1: "Basepl…" beside "Wrong turn 8s", 58 px of name in 57), the words go to one word, then the
 * chip goes. Each comes back once the bar's gap holds the difference, so the two never take turns
 * (build-day1-w3h: the chip with its words ran the build meter's ✓10/15 and 86% out of its cell). The one word is
 * there for day 1's bar, whose gap held a key but not "Allow? 1 or 2" (verify-day1-w3h-r1: a bare "Alt 4").
 */
function useRoom(nav: RefObject<HTMLElement>): Room {
  const [room, setRoom] = useState<Room>('words')
  const wide = useRef<Record<Room, number>>({ words: 0, short: 0, none: 0 })
  useBeforePaint(() => {
    const el = nav.current
    const bar = el?.parentElement
    const stage = bar?.querySelector<HTMLElement>('.sm-build .sm-bar-stage')
    const meter = bar?.querySelector<HTMLElement>('.sm-build .sm-build-bar')
    const gap = bar?.querySelector<HTMLElement>('.sm-bar-gap')
    if (!el || !bar || !stage || !meter || !gap) return
    wide.current[room] = room === 'none' ? 0 : el.offsetWidth
    if (squeezed(stage, meter)) {
      if (room !== 'none') setRoom(SMALLER[room])
      return
    }
    const up = LARGER[room]
    // Never measured (the bar has been short of room since the chip came): a guess as wide as a key's chip and a word.
    const need = (wide.current[up] || 90) - wide.current[room] + (room === 'none' ? besides(el, bar) : 0) + SLACK
    if (up !== room && gap.offsetWidth > need) setRoom(up)
  })
  return room
}

/** The most urgent with its key and words, the rest counted, each named in the count's title. */
export function WaitingChips({ s }: { s: GameState }) {
  const nav = useRef<HTMLElement>(null)
  const room = useRoom(nav)
  const [first, ...rest] = waitingTerminals(s)
  if (!first) return null
  const title = (w: Waiting): string =>
    `${WAIT_TEXT.title.replace('{name}', paneTitle(w.pane, s).title).replace('{key}', keyCap(w.pane))} ${waitWords(w)}`
  // With no room the chip stays in the page, unseen, to measure the bar by.
  if (room === 'none') return <nav className="sm-waits" hidden ref={nav} />
  return (
    <nav className="sm-waits" aria-label="Terminals waiting" data-cell="waits" ref={nav}>
      <button
        className={`sm-wait ${first.why}`}
        data-wait={first.why}
        title={title(first)}
        onClick={() => act({ type: 'desk/focus', pane: first.pane })}
      >
        <KeyCap pane={first.pane} />
        {room === 'words' && <span data-words>{waitWords(first)}</span>}
        {room === 'short' && <span data-words="short">{waitWord(first)}</span>}
      </button>
      {rest.length > 0 && (
        <span className="sm-wait more" title={rest.map(title).join('\n')}>
          +{rest.length}
        </span>
      )}
    </nav>
  )
}

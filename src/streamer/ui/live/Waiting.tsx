// Terminals that wait on the player, on the top bar with their keys while they wait (play-first10: an ALLOW? sat in a
// tab behind another for minutes, and a terminal's question went unseen). Most urgent first: a permission prompt stops
// its job, a wrong turn lands when its seconds run out, an idle terminal's question waits for a prompt. After them,
// chat's ask and rainbow name while chat's tray is out of sight.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, Ref, RefObject } from 'react'
import { WAIT_TEXT } from '../../content/screens'
import { AGENTS, showingTurn } from '../../sim/systems/agents'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { DeskState, PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { faceBox, meets } from '../desk/geometry'
import { KeyCap, altCap, keyCap } from '../KeyCap'
import { paneTitle } from '../panes'
import { act, getState } from '../store'
import { shoutOut } from '../windows/chat/shout'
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

/** One word for the chip on a bar that has room for little more than its key; a wrong turn keeps its seconds. */
export const waitWord = (w: Waiting): string => WAIT_TEXT.short[w.why].replace('{left}', String(w.left))

/**
 * Whether chat's tray is out of sight: chat minimized, another tab up in its window, or a window over the tray (its
 * bottom two rows), the facecam included, which is drawn over every window. Then what waits in it goes on the bar.
 */
export function chatTrayHidden(d: DeskState): boolean {
  const w = windowOf(d, 'chat')
  if (!w) return false
  if (w.minimized || w.active !== 'chat') return true
  const r = w.rect
  const tray = rectPx({ c: r.c, r: r.r + Math.max(0, r.h - 2), w: r.w, h: Math.min(2, r.h) })
  return d.windows.some((o) => {
    if (o === w || o.minimized) return false
    const face = o.tabs[0] === 'facecam'
    if (!face && o.z <= w.z) return false
    const b = (face && faceBox(d)) || rectPx(o.rect)
    return meets(b, tray)
  })
}

/** What waits in chat while its tray is out of sight (chatTrayHidden): an ask, and a rainbow name to shout out. */
export function chatWaits(s: GameState): { ask: boolean; rainbow: string | null } | null {
  if (s.clock.phase !== 'live' || !chatTrayHidden(s.desk)) return null
  const c = s.chat
  if (c.asks.length === 0 && !c.rainbow) return null
  return { ask: c.asks.length > 0, rainbow: c.rainbow?.name ?? null }
}

/** Anything on the bar's waiting chips: a terminal, or chat's tray out of sight. */
export const anyWaits = (s: GameState): boolean => waitingTerminals(s).length > 0 || chatWaits(s) !== null

/** Before paint in the page; a server render (the tests) has no layout, and no warning. */
const useBeforePaint = typeof window === 'undefined' ? useEffect : useLayoutEffect

/**
 * How much room the bar gives the chips: each with its key and words, each with its key and a word, or its key and a
 * word with the minimized strip and the layouts stepped aside for them. Never a key alone (verify-day1-w3h-r3: a bare
 * "Alt 4" on day 1's bar said nothing of what waited), and never nothing (play3: on a full bar an Allow and a wrong
 * turn's seconds went from the bar). The strip's windows and the layouts keep their keys meanwhile.
 */
export type Room = 'words' | 'short' | 'tight'
const SMALLER: Record<Room, Room> = { words: 'short', short: 'tight', tight: 'tight' }
const LARGER: Record<Room, Room> = { tight: 'short', short: 'words', words: 'words' }
/** The px the bar's gap keeps once the chips grow: a pixel's rounding either way. */
const SLACK = 2

/**
 * What the parts that step aside for the chips take from the bar while they show: their widths and the bar's gap
 * after each. fix-screens-w3i-r2: a width counted short let the chip come back and go in the same frame until React
 * stopped the page (error #185, verify-screens-w3i-r2), so each room's whole take is measured as drawn.
 */
function yielding(bar: HTMLElement): number {
  const gap = parseFloat(getComputedStyle(bar).columnGap) || 0
  let px = 0
  for (const el of bar.querySelectorAll<HTMLElement>('[data-cell="strip"], [data-cell="presets"]')) px += el.offsetWidth + gap
  return px
}

/**
 * The build meter has given way: its name is cut, or its bar is narrower than its full width (the bar goes first when
 * the stage is a stamp count, which never shortens: project.css). Layout widths, which the 1280 scale leaves alone.
 */
const squeezed = (stage: HTMLElement, meter: HTMLElement): boolean =>
  stage.scrollWidth > stage.clientWidth || meter.offsetWidth < (parseFloat(getComputedStyle(meter).maxWidth) || 0)

/**
 * The chips give way before the build meter: while the meter is squeezed at all, its name by a single pixel too
 * (verify-day1-w3h-r1: "Basepl…" beside "Wrong turn 8s", 58 px of name in 57), the words go to one word, then the strip
 * and the layouts step aside. Each comes back once the bar's gap holds the difference, measured as drawn the last time
 * the bar had it, so the two never take turns (build-day1-w3h: the chip with its words ran the build meter's ✓10/15
 * and 86% out of its cell). TopBar holds it: the chips, the strip and the layouts read it.
 */
export function useRoom(nav: RefObject<HTMLElement>): Room {
  const [room, setRoom] = useState<Room>('words')
  const taken = useRef<Record<Room, number>>({ words: 0, short: 0, tight: 0 })
  useBeforePaint(() => {
    const el = nav.current
    const bar = el?.parentElement
    const stage = bar?.querySelector<HTMLElement>('.sm-build .sm-bar-stage')
    const meter = bar?.querySelector<HTMLElement>('.sm-build .sm-build-bar')
    const gap = bar?.querySelector<HTMLElement>('.sm-bar-gap')
    if (!el || !bar || !stage || !meter || !gap) return
    taken.current[room] = el.offsetWidth + (room === 'tight' ? 0 : yielding(bar))
    if (squeezed(stage, meter)) {
      if (room !== 'tight') setRoom(SMALLER[room])
      return
    }
    const up = LARGER[room]
    if (up === room) return
    // Never measured (the bar has been short of room since the chips came): a guess as wide as a key's chip and a word.
    const need = (taken.current[up] || taken.current[room] + 90) - taken.current[room] + SLACK
    if (gap.offsetWidth > need) setRoom(up)
  })
  return room
}

/** One chip: its key, then its words or one word. */
function Chip(p: { kind: string; cap: ReactNode; words: string; word: string; room: Room; title: string; go: () => void }) {
  return (
    <button className={`sm-wait ${p.kind}`} data-wait={p.kind} title={p.title} onClick={p.go}>
      {p.cap}
      {p.room === 'words' ? <span data-words>{p.words}</span> : <span data-words="short">{p.word}</span>}
    </button>
  )
}

/**
 * The most urgent terminal with its key and words, the rest counted, each named in the count's title; then chat's ask
 * and rainbow name while its tray is out of sight, each with its own key.
 */
export function WaitingChips({ s, room = 'words', nav }: { s: GameState; room?: Room; nav?: Ref<HTMLElement> }) {
  const [first, ...rest] = waitingTerminals(s)
  const chat = chatWaits(s)
  if (!first && !chat) return null
  const title = (w: Waiting): string =>
    `${WAIT_TEXT.title.replace('{name}', paneTitle(w.pane, s).title).replace('{key}', keyCap(w.pane))} ${waitWords(w)}`
  return (
    <nav className="sm-waits" aria-label="Waiting on you" data-cell="waits" data-room={room} ref={nav}>
      {first && (
        <Chip
          kind={first.why}
          cap={<KeyCap pane={first.pane} />}
          words={waitWords(first)}
          word={waitWord(first)}
          room={room}
          title={title(first)}
          go={() => act({ type: 'desk/focus', pane: first.pane })}
        />
      )}
      {rest.length > 0 && (
        <span className="sm-wait more" title={rest.map(title).join('\n')}>
          +{rest.length}
        </span>
      )}
      {chat?.ask && (
        <Chip
          kind="chat"
          cap={<KeyCap pane="chat" />}
          words={WAIT_TEXT.chatAsk}
          word={WAIT_TEXT.chatAskShort}
          room={room}
          title={WAIT_TEXT.chatAskTitle.replace('{key}', keyCap('chat'))}
          go={() => act({ type: 'desk/focus', pane: 'chat' })}
        />
      )}
      {chat?.rainbow && (
        <Chip
          kind="rainbow"
          cap={<kbd className="sm-key">{altCap('S')}</kbd>}
          words={WAIT_TEXT.rainbow.replace('{name}', chat.rainbow)}
          word={WAIT_TEXT.rainbowShort}
          room={room}
          title={WAIT_TEXT.rainbowTitle.replace('{name}', chat.rainbow).replace('{key}', altCap('S'))}
          go={() => {
            for (const a of shoutOut(getState()) ?? []) act(a)
          }}
        />
      )}
    </nav>
  )
}

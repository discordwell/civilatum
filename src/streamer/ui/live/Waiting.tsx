// Terminals that wait on the player, on the top bar with their keys while they wait (play-first10: an ALLOW? sat in a
// tab behind another for minutes, and a terminal's question went unseen). Most urgent first: a permission prompt stops
// its job, a wrong turn lands when its seconds run out, an idle terminal's question waits for a prompt. After them,
// chat's ask and rainbow name while chat's tray is out of sight.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { Ref, RefObject } from 'react'
import { WAIT_TEXT } from '../../content/screens'
import { AGENTS, showingTurn } from '../../sim/systems/agents'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { DeskState, PaneId } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { faceBox, meets } from '../desk/geometry'
import { altCap, keyCap } from '../KeyCap'
import { PANE_KEY, paneTitle } from '../panes'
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
 * How much room the bar gives the chips, from most to least: each with its key and words; with its key and one word;
 * with one Alt before all their keys; then the minimized strip steps aside for them; then the layouts too
 * (verify-desk-w3k-r1: with every waiting terminal on the bar, the layouts went whenever anything waited at 1440, a
 * common control lost for a few pixels). Never a key alone (verify-day1-w3h-r3: a bare "Alt 4" on day 1's bar said
 * nothing of what waited), and never nothing (play3: on a full bar an Allow and a wrong turn's seconds went from the
 * bar). The strip's windows and the layouts keep their keys meanwhile.
 */
const ROOMS = ['words', 'short', 'keys', 'nostrip', 'tight'] as const
export type Room = (typeof ROOMS)[number]
const step = (room: Room, by: 1 | -1): Room => ROOMS[Math.max(0, Math.min(ROOMS.length - 1, ROOMS.indexOf(room) + by))]!
/**
 * How the chips are drawn in a room: with their words, one word, or one word with one Alt before all the keys. A lone
 * chip keeps its own Alt: one Alt before it would only add a cap.
 */
type Look = 'words' | 'short' | 'keys'
const lookOf = (room: Room, chips = 2): Look => (room === 'words' ? 'words' : room === 'short' || chips < 2 ? 'short' : 'keys')
/** The minimized strip steps aside first, then the layouts. */
export const showsStrip = (room: Room): boolean => ROOMS.indexOf(room) < ROOMS.indexOf('nostrip')
export const showsPresets = (room: Room): boolean => room !== 'tight'
/** The px the bar's gap keeps once the chips grow: a pixel's rounding either way. */
const SLACK = 2

/**
 * What a part that steps aside for the chips takes from the bar while it shows: its width and the bar's gap after it,
 * or 0 when it is not drawn. fix-screens-w3i-r2: a width counted short let the chip come back and go in the same frame
 * until React stopped the page (error #185, verify-screens-w3i-r2), so each part's take is measured as drawn.
 */
function takes(bar: HTMLElement, cell: 'strip' | 'presets'): number | null {
  const el = bar.querySelector<HTMLElement>(`[data-cell="${cell}"]`)
  return el ? el.offsetWidth + (parseFloat(getComputedStyle(bar).columnGap) || 0) : null
}

/**
 * The build meter has given way: its name is cut, or its bar is narrower than its full width (the bar goes first when
 * the stage is a stamp count, which never shortens: project.css). Layout widths, which the 1280 scale leaves alone.
 */
const squeezed = (stage: HTMLElement, meter: HTMLElement): boolean =>
  stage.scrollWidth > stage.clientWidth || meter.offsetWidth < (parseFloat(getComputedStyle(meter).maxWidth) || 0)

/**
 * The chips give way before the build meter: while the meter is squeezed at all, its name by a single pixel too
 * (verify-day1-w3h-r1: "Basepl…" beside "Wrong turn 8s", 58 px of name in 57), the bar goes one room down. It goes
 * back up once the bar's gap holds the difference: the chips as last drawn in that room's look, and the strip and the
 * layouts as last drawn, so the two never take turns (build-day1-w3h: the chip with its words ran the build meter's
 * ✓10/15 and 86% out of its cell). TopBar holds it: the chips, the strip and the layouts read it.
 */
export function useRoom(nav: RefObject<HTMLElement>): Room {
  const [room, setRoom] = useState<Room>('words')
  const chips = useRef<Partial<Record<Look, number>>>({})
  const parts = useRef({ strip: 0, presets: 0 })
  useBeforePaint(() => {
    const el = nav.current
    const bar = el?.parentElement
    const stage = bar?.querySelector<HTMLElement>('.sm-build .sm-bar-stage')
    const meter = bar?.querySelector<HTMLElement>('.sm-build .sm-build-bar')
    const gap = bar?.querySelector<HTMLElement>('.sm-bar-gap')
    if (!el || !bar || !stage || !meter || !gap) return
    chips.current[lookOf(room)] = el.offsetWidth
    if (showsStrip(room)) parts.current.strip = takes(bar, 'strip') ?? 0
    if (showsPresets(room)) parts.current.presets = takes(bar, 'presets') ?? 0
    if (squeezed(stage, meter)) {
      if (room !== 'tight') setRoom(step(room, 1))
      return
    }
    const up = step(room, -1)
    if (up === room) return
    // Chips never drawn in that look (the bar has been short of room since they came): a guess as wide as a word each.
    const take = (r: Room): number =>
      (chips.current[lookOf(r)] ?? el.offsetWidth + 90) +
      (showsStrip(r) ? parts.current.strip : 0) +
      (showsPresets(r) ? parts.current.presets : 0)
    if (gap.offsetWidth > take(up) - take(room) + SLACK) setRoom(up)
  })
  return room
}

/** A key on a chip: what its cap shows after Alt, what it says on hover, where it goes. */
interface Key {
  cap: string | number
  title: string
  go: () => void
}

/**
 * One chip: its key (without the Alt where one Alt leads the chips), then its words or one word. Terminals waiting the
 * same way share one: each key its own button, then the word once.
 */
function Chip({ kind, keys, words, word, look }: { kind: string; keys: Key[]; words: string; word: string; look: Look }) {
  const cap = (k: Key) => <kbd className="sm-key">{look === 'keys' ? k.cap : altCap(k.cap)}</kbd>
  const said = look === 'words' ? <span data-words>{words}</span> : <span data-words="short">{word}</span>
  const [one] = keys
  if (keys.length === 1 && one)
    return (
      <button className={`sm-wait ${kind}`} data-wait={kind} title={one.title} onClick={one.go}>
        {cap(one)}
        {said}
      </button>
    )
  return (
    <span className={`sm-wait ${kind}`} data-wait={kind}>
      {keys.map((k) => (
        <button key={k.cap} className="sm-wait-key" title={k.title} onClick={k.go}>
          {cap(k)}
        </button>
      ))}
      {said}
    </span>
  )
}

/**
 * The terminals' chips: one each, but in the keys look those waiting the same way with no seconds of their own (an
 * Allow, a question) share one (verify-desk-w3k-r1: three terminals asking, chat's ask and a rainbow name, and gifted
 * credit beside the money squeezed the build meter on the fullest bar). A wrong turn keeps its own chip and seconds.
 */
function chipsOf(terms: Waiting[], look: Look): Waiting[][] {
  if (look !== 'keys') return terms.map((w) => [w])
  const out: Waiting[][] = []
  for (const w of terms) {
    const same = w.why === 'steer' ? undefined : out.find((g) => g[0]!.why === w.why)
    if (same) same.push(w)
    else out.push([w])
  }
  return out
}

/**
 * Every terminal waiting, most urgent first, each with its key and its words or one word; then chat's ask and rainbow
 * name while its tray is out of sight, each with its own key. None waits behind a count (verify-desk-w3k-r1: claude 1 and
 * 3's wrong turns read "+2" beside claude 2's Allow, their keys and seconds only in the count's hover title).
 */
export function WaitingChips({ s, room = 'words', nav }: { s: GameState; room?: Room; nav?: Ref<HTMLElement> }) {
  const terms = waitingTerminals(s)
  const chat = chatWaits(s)
  if (terms.length === 0 && !chat) return null
  const look = lookOf(room, terms.length + Number(!!chat?.ask) + Number(!!chat?.rainbow))
  const keyOf = (w: Waiting): Key => ({
    cap: PANE_KEY[w.pane],
    title: `${WAIT_TEXT.title.replace('{name}', paneTitle(w.pane, s).title).replace('{key}', keyCap(w.pane))} ${waitWords(w)}`,
    go: () => act({ type: 'desk/focus', pane: w.pane }),
  })
  return (
    <nav className="sm-waits" aria-label="Waiting on you" data-cell="waits" data-room={room} data-look={look} ref={nav}>
      {look === 'keys' && <kbd className="sm-key sm-wait-alt">{altCap('').trim()}</kbd>}
      {chipsOf(terms, look).map((g) => (
        <Chip key={g[0]!.pane} kind={g[0]!.why} keys={g.map(keyOf)} words={waitWords(g[0]!)} word={waitWord(g[0]!)} look={look} />
      ))}
      {chat?.ask && (
        <Chip
          kind="chat"
          keys={[{ cap: PANE_KEY.chat, title: WAIT_TEXT.chatAskTitle.replace('{key}', keyCap('chat')), go: () => act({ type: 'desk/focus', pane: 'chat' }) }]}
          words={WAIT_TEXT.chatAsk}
          word={WAIT_TEXT.chatAskShort}
          look={look}
        />
      )}
      {chat?.rainbow && (
        <Chip
          kind="rainbow"
          keys={[
            {
              cap: 'S',
              title: WAIT_TEXT.rainbowTitle.replace('{name}', chat.rainbow).replace('{key}', altCap('S')),
              go: () => {
                for (const a of shoutOut(getState()) ?? []) act(a)
              },
            },
          ]}
          words={WAIT_TEXT.rainbow.replace('{name}', chat.rainbow)}
          word={WAIT_TEXT.rainbowShort}
          look={look}
        />
      )}
    </nav>
  )
}

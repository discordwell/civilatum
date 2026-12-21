// Day 1's one lesson, in place: the two key moves that put a game on stream and then code beside it. While nothing is
// on air it sits in the empty frame under "This is streaming." (Frame.tsx draws it there); after that, in a free part
// of the desk beside the frame, where no window is (play-w3d: beside the frame it lay over the terminal's log and hid
// the agent's output). Each line ticks as the player does it and stays ticked; when both are done, or the player
// closes it, it goes for good. Keys, not words: a new player learns by pressing (look.md 6).
import { useEffect, useSyncExternalStore } from 'react'
import { COLS, ROWS, onAir, rectPx } from '../../sim/systems/desk'
import type { Rect } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { isDevSession } from '../url'
import { frameIsEmpty } from './geometry'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

export interface HintLine {
  keys: string[]
  words: string
  done: boolean
}

/** The lesson's lines and whether what is on air now shows each done. */
export function hintLines(s: GameState): HintLine[] {
  const share = onAir(s.desk).share
  const game = share.gacha + share.deadwatch + share.roblox > 0
  return [
    { keys: [`${ALT}2`], words: 'Gacha on stream', done: game },
    { keys: [`${ALT}4`, `${ALT}←`], words: 'Code beside it', done: game && share.terminal > 0 },
  ]
}

/**
 * The empty frame holds the lesson under its words when it is tall enough that they all stay clear of the facecam in
 * its corner (seven rows or more); a shorter empty frame leaves the lesson to free cells beside it.
 */
export const hintInFrame = (s: GameState): boolean => frameIsEmpty(onAir(s.desk)) && s.desk.frame.h >= 7

/** The card: two cells wide, one cell tall. */
const WIDTH = 228
const HEIGHT = 86
export const HINT_SIZE = { width: WIDTH, height: HEIGHT }

const overlaps = (a: Rect, b: Rect): boolean =>
  a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h

/**
 * Where the floating card goes once something is on air: two free cells side by side outside the frame, where no
 * window is, the ones nearest the frame (then nearest a third of the way down), so it covers nothing the player uses.
 * `side` says when the cells touch the frame, for the notch that points at it. Null when the desk has no such cells:
 * the card waits rather than lie over a window.
 */
export function hintSpot(s: GameState): { x: number; y: number; side: 'right' | 'left' | null } | null {
  const d = s.desk
  const F = d.frame
  const shown = d.windows.filter((w) => !w.minimized)
  let best: { at: Rect; score: number } | null = null
  for (let r = 0; r < ROWS; r++)
    for (let c = 0; c + 2 <= COLS; c++) {
      const at = { c, r, w: 2, h: 1 }
      if (overlaps(at, F) || shown.some((w) => overlaps(at, w.rect))) continue
      const gap = c >= F.c + F.w ? c - (F.c + F.w) : F.c - (c + 2)
      const score = gap * 100 + Math.abs(r - Math.round(F.r + F.h * 0.3))
      if (!best || score < best.score) best = { at, score }
    }
  if (!best) return null
  const b = rectPx(best.at)
  const { c } = best.at
  const side = c === F.c + F.w ? 'right' : c + 2 === F.c ? 'left' : null
  return { x: b.x, y: b.y + Math.round((b.height - HEIGHT) / 2), side }
}

// ---------- once per player, and ticks that stay ----------

const SEEN_KEY = 'streamer/hint/onStream'
/** A dev page never writes the player's preferences (url.ts): there the hint is gone only until a reload. */
let seenHere = false
/** Lines the player has done this stream: a tick stays even if the game later leaves the frame (play-w3d). */
const ticked = [false, false]
const listeners = new Set<() => void>()

function seen(): boolean {
  if (seenHere) return true
  try {
    return !isDevSession() && globalThis.localStorage?.getItem(SEEN_KEY) === '1'
  } catch {
    return false
  }
}

function markSeen(): void {
  seenHere = true
  for (const l of listeners) l()
  if (isDevSession()) return
  try {
    globalThis.localStorage?.setItem(SEEN_KEY, '1')
  } catch {
    // Blocked storage: the hint may come back on another visit's day 1, which is harmless.
  }
}

const subscribe = (l: () => void): (() => void) => {
  listeners.add(l)
  return () => void listeners.delete(l)
}

/** How long the finished lesson stays up with both ticks, so the player sees it worked. */
const DONE_MS = 2600

/**
 * How long the card floats beside the frame, in stream seconds, once something is on air: then it goes for the day
 * (play3: it floated in the gap between the windows all day for a player who never put code beside a game). It comes
 * back on a later run's day 1 until the lesson is done or closed.
 */
export const FLOAT_SEC = 60
let floating: { day: number; seed: number; from: number } | null = null

/** The floating card's time is up: it has floated FLOAT_SEC this stream. */
function floatedOut(s: GameState): boolean {
  if (!floating || floating.day !== s.clock.day || floating.seed !== s.seed) floating = { day: s.clock.day, seed: s.seed, from: s.clock.sec }
  return s.clock.sec - floating.from > FLOAT_SEC
}

/**
 * The lesson's card. `inFrame`: drawn by the empty frame under its words, in the flow; otherwise it floats at
 * hintSpot(). Exactly one of the two draws it (hintInFrame).
 */
export function KeysHint({ s, inFrame = false }: { s: GameState; inFrame?: boolean }) {
  const gone = useSyncExternalStore(subscribe, seen, seen)
  const lines = hintLines(s).map((l, i) => ({ ...l, done: (ticked[i] ||= l.done) }))
  const done = lines.every((l) => l.done)
  const shows = !gone && s.clock.day === 1 && s.clock.phase === 'live'
  useEffect(() => {
    if (!done || !shows) return
    const t = window.setTimeout(markSeen, DONE_MS)
    return () => window.clearTimeout(t)
  }, [done, shows])
  if (!shows) return null
  if (inFrame !== hintInFrame(s)) return null
  const at = inFrame ? null : hintSpot(s)
  if (!inFrame && (!at || floatedOut(s))) return null
  return (
    <aside
      className={`sm-hint${at?.side ? ` ${at.side}` : ''}${inFrame ? ' in-frame' : ''}${done ? ' done' : ''}`}
      style={at ? { left: at.x, top: at.y, width: WIDTH } : { width: WIDTH }}
      aria-label="Keys for the stream"
      data-hint
    >
      {lines.map((l) => (
        <div key={l.words} className={`sm-hint-line${l.done ? ' ok' : ''}`}>
          <span className="keys">
            {l.keys.map((k) => (
              <kbd key={k} className="sm-key game">
                {k}
              </kbd>
            ))}
          </span>
          <span className="w">{l.words}</span>
          <i className="tick" aria-hidden="true" />
        </div>
      ))}
      <button className="sm-hint-x" aria-label="Close" onClick={markSeen}>
        ×
      </button>
    </aside>
  )
}

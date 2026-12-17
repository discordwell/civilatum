// Day 1's one lesson, in place: beside the stream frame, the two key moves that put a game on stream and then code
// beside it. Each line ticks as the player does it; when both are done, or the player closes it, it goes for good.
// Keys, not words: a new player learns by pressing (look.md 6), and the words stay inside look.md's budget.
import { useEffect, useState } from 'react'
import { onAir, rectPx } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { isDevSession } from '../url'
import { BAR_PX, meets } from './geometry'
import type { Box } from './geometry'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

export interface HintLine {
  keys: string[]
  words: string
  done: boolean
}

/** The lesson's lines and whether the player has done each yet, read from what is on air. */
export function hintLines(s: GameState): HintLine[] {
  const share = onAir(s.desk).share
  const game = share.gacha + share.overlock + share.roblox > 0
  return [
    { keys: [`${ALT}2`], words: 'Gacha on stream', done: game },
    { keys: [`${ALT}4`, `${ALT}←`], words: 'Code beside it', done: game && share.terminal > 0 },
  ]
}

/** The hint's card, and how far it may reach from the frame. */
const WIDTH = 232
const HEIGHT = 86
export const HINT_SIZE = { width: WIDTH, height: HEIGHT }
const GAP = 14

/**
 * Where the card goes: beside the frame on the side with room, a third of the way down, or at the frame's top or
 * bottom when that would cover an open inbox or a window's title bar. An inbox's mail is read and picked row by row
 * (verify-events-w3c-r2: the card sat over its second row), and a title bar names the window and its key, which the
 * card's own lines point at (verify-polish-w3e-r1: dodging the inbox, the card sat on the terminal's bar). No part of
 * an inbox's list is spare: day 1's list reaches its eighth row while its mail is about to lapse (verify-polish-w3e-r2:
 * at the frame's bottom the card hid that row). So when every height meets the open inbox, the card waits for it to
 * close. Null when the card has nowhere to go: neither side has room, or an open inbox fills every height.
 */
export function hintSpot(s: GameState): { x: number; y: number; side: 'right' | 'left' } | null {
  const f = rectPx(s.desk.frame)
  const desk = rectPx({ c: 0, r: 0, w: 12, h: 8 })
  const side =
    desk.x + desk.width - (f.x + f.width) >= WIDTH + GAP + 8 ? 'right' : f.x - desk.x >= WIDTH + GAP + 8 ? 'left' : null
  if (!side) return null
  const x = side === 'right' ? f.x + f.width + GAP : f.x - GAP - WIDTH
  const shown = s.desk.windows.filter((w) => !w.minimized)
  const bars = shown.map((w) => ({ ...rectPx(w.rect), height: BAR_PX }))
  const inbox = shown.find((w) => w.active === 'inbox')
  const mail = inbox ? [rectPx(inbox.rect)] : []
  const clear = (y: number, of: Box[]): boolean => !of.some((b) => meets({ x, y, width: WIDTH, height: HEIGHT }, b))
  const third = Math.round(f.y + Math.min(f.height * 0.3, f.height - HEIGHT - 16))
  const heights = [third, f.y + 16, f.y + f.height - HEIGHT - 16]
  const y = heights.find((y) => clear(y, [...bars, ...mail])) ?? (inbox ? null : heights[0]!)
  return y === null ? null : { x, y, side }
}

// ---------- once per player ----------

const SEEN_KEY = 'streamer/hint/onStream'
/** A dev page never writes the player's preferences (url.ts): there the hint is gone only until a reload. */
let seenHere = false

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
  if (isDevSession()) return
  try {
    globalThis.localStorage?.setItem(SEEN_KEY, '1')
  } catch {
    // Blocked storage: the hint may come back on another visit's day 1, which is harmless.
  }
}

/** How long the finished lesson stays up with both ticks, so the player sees it worked. */
const DONE_MS = 2600

export function KeysHint({ s }: { s: GameState }) {
  const [gone, setGone] = useState(seen)
  const lines = hintLines(s)
  const done = lines.every((l) => l.done)
  useEffect(() => {
    if (!done || gone) return
    const t = window.setTimeout(() => {
      markSeen()
      setGone(true)
    }, DONE_MS)
    return () => window.clearTimeout(t)
  }, [done, gone])
  if (gone || s.clock.day !== 1 || s.clock.phase !== 'live') return null
  const at = hintSpot(s)
  if (!at) return null
  return (
    <aside
      className={`sm-hint ${at.side}${done ? ' done' : ''}`}
      style={{ left: at.x, top: at.y, width: WIDTH }}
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
      <button
        className="sm-hint-x"
        aria-label="Close"
        onClick={() => {
          markSeen()
          setGone(true)
        }}
      >
        ×
      </button>
    </aside>
  )
}

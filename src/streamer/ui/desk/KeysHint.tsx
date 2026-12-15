// Day 1's one lesson, in place: beside the stream frame, the two key moves that put a game on stream and then code
// beside it. Each line ticks as the player does it; when both are done, or the player closes it, it goes for good.
// Keys, not words: a new player learns by pressing (look.md 6), and the words stay inside look.md's budget.
import { useEffect, useState } from 'react'
import { onAir, rectPx } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { isDevSession } from '../url'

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
const GAP = 14

/** Where the card goes: beside the frame on the side with room, a third of the way down; null when neither has. */
export function hintSpot(s: GameState): { x: number; y: number; side: 'right' | 'left' } | null {
  const f = rectPx(s.desk.frame)
  const desk = rectPx({ c: 0, r: 0, w: 12, h: 8 })
  const y = Math.round(f.y + Math.min(f.height * 0.3, f.height - HEIGHT - 16))
  if (desk.x + desk.width - (f.x + f.width) >= WIDTH + GAP + 8) return { x: f.x + f.width + GAP, y, side: 'right' }
  if (f.x - desk.x >= WIDTH + GAP + 8) return { x: f.x - GAP - WIDTH, y, side: 'left' }
  return null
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

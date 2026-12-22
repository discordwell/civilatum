// When a slide moves while she talks about it. Nothing on a slide starts with the line: a bar goes up on her word
// "here", a column lights up when she says what it is. The words are matched as they come out, so a changed line still
// works, and once a line is said everything on the slide is where it ends up.
import { useEffect, useState } from 'react'
import type { CallScript, SlideName } from '../../script'
import type { CallView } from '../../useCall'

/** The slide moves a little before the word it moves on. */
const EARLY_CHARS = 5

/** Whether she has got to these words. True once the line is said, whether it has them or not. */
export function reached(c: Pick<CallView, 'talking' | 'said' | 'line'>, words: RegExp): boolean {
  if (!c.talking) return true
  const at = c.line.text.search(words)
  return at >= 0 && [...c.said].length >= at - EARLY_CHARS
}

/** "roughly like this", "now you're here", "get here", "up here", "this is you, today" */
const HERE = /\b(here|this)\b/

/** What is on the slide now, for whatever draws it and for the people who look at it. */
export interface DeckState {
  slide: SlideName
  at: number | null
  /** The chart: how many of its bars are up, and whether the line's own bar was up before the line. */
  up: number
  wasUp: boolean
  /** She has said the word the line's bar, slice or row waits for. */
  here: boolean
  /** The slide is on its way out, under the next one: everything on it is where it ended up. */
  past?: boolean
}

export function deckOf(script: CallScript, c: CallView): DeckState | null {
  const { slide } = c.line
  if (!slide) return null
  // While she answers a question the slide stays as her last line left it.
  const at = c.answering === null ? c.line.at : script.lines.at(-1)!.at
  const said = c.stage === 'lines' ? script.lines.slice(0, c.index) : script.lines
  const before = Math.max(0, ...said.map((l) => (l.slide === 'chart' && l.at !== null ? l.at + 1 : 0)))
  // A line without the word (Harriet's, or "Any questions?") leaves the slide as it is.
  const here = slide !== 'chart' || c.answering !== null || !HERE.test(c.line.text) || reached(c, HERE)
  const up = at !== null && here ? Math.max(before, at + 1) : before
  return { slide, at, up, wasUp: at !== null && at < before, here }
}

/** How long something on the slide takes to move: her eyes are on it for that long. */
const MOVE_MS: Record<SlideName, number> = {
  title: 900,
  chart: 1150,
  pie: 700,
  goals: 500,
  next: 1500,
  results: 1300,
  thanks: 1400,
}

/** Whether the slide is moving right now. */
export function useMoving(deck: DeckState | null, c: CallView): boolean {
  const [moved, setMoved] = useState('')
  // The next slide, bar, slice or row is a new move; so is the word that starts one.
  const key = deck ? `${deck.slide} ${deck.at} ${deck.here} ${c.line.text.length}` : ''
  const waits = deck !== null && !deck.here
  useEffect(() => {
    if (!key || waits) return
    const timer = window.setTimeout(() => setMoved(key), MOVE_MS[deck!.slide])
    return () => window.clearTimeout(timer)
  }, [key, waits])
  return deck !== null && (c.held || (!waits && moved !== key))
}

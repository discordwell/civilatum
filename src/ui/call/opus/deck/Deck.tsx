// HR's slides as they reach you: the file, one slide at a time, each with a transition nobody chose, and her mouse on it.
// (user, 2026-12-22) "I genuinely think that forcing the player to see some PowerPoint presentation about how much they
// suck is genuinely kind of hilarious."
import { useEffect, useRef, useState } from 'react'
import type { CallScript, SlideName } from '../../script'
import type { CallView } from '../../useCall'
import { ChartSlide, PLOT, topOf } from './Chart'
import { GoalsSlide, ResultsSlide } from './Goals'
import { NextSlide, ThanksSlide, TitleSlide } from './Pages'
import { PieSlide } from './Pie'
import { Paints } from './Template'
import type { DeckState } from './cues'
import './deck.css'

/** How long a slide's arrival takes at most (deck.css): the one before it stays under it for that long. */
const ARRIVE_MS = 900

export function Deck({ script, c, deck, moving }: { script: CallScript; c: CallView; deck: DeckState; moving: boolean }) {
  // The slide before this one, as it was last drawn, stays under the new one while that arrives.
  const drawn = <OneSlide script={script} c={c} deck={deck} />
  const last = useRef<{ slide: SlideName; node: JSX.Element }>({ slide: deck.slide, node: drawn })
  const [under, setUnder] = useState<JSX.Element | null>(null)
  const changed = last.current.slide !== deck.slide
  const below = changed ? last.current.node : under
  useEffect(() => {
    if (last.current.slide !== deck.slide) {
      setUnder(last.current.node)
      const timer = window.setTimeout(() => setUnder(null), ARRIVE_MS)
      last.current = { slide: deck.slide, node: drawn }
      return () => window.clearTimeout(timer)
    }
  }, [deck.slide])
  useEffect(() => {
    last.current = { slide: deck.slide, node: drawn }
  })
  // The chart comes back near the end of her first meeting: it arrives the same way again.
  const visit = script.lines.slice(0, c.index + 1).filter((l, i, all) => l.slide !== all[i - 1]?.slide).length
  return (
    <div className="dk">
      <Paints />
      {below && <div className="dk-under">{below}</div>}
      <div key={visit} className={`dk-arrive dk-arrive-${deck.slide}`}>
        {drawn}
      </div>
      <Pointer script={script} deck={deck} away={c.held || (deck.slide === 'chart' && script.bars[deck.at ?? -1]?.tone === 'today')} still={!moving} />
    </div>
  )
}

const PAGE: Record<SlideName, number> = { title: 1, chart: 2, pie: 3, goals: 4, next: 5, results: 3, thanks: 1 }

function OneSlide({ script, c, deck }: { script: CallScript; c: CallView; deck: DeckState }) {
  const n = PAGE[deck.slide]
  switch (deck.slide) {
    case 'title':
      return <TitleSlide script={script} n={n} />
    case 'chart':
      return <ChartSlide script={script} deck={deck} n={n} holdMs={c.line.hold ?? 0} />
    case 'pie':
      return <PieSlide script={script} deck={deck} n={n} />
    case 'goals':
      return <GoalsSlide script={script} deck={deck} c={c} n={n} />
    case 'results':
      return <ResultsSlide script={script} c={c} n={n} />
    case 'next':
      return <NextSlide script={script} n={n} />
    case 'thanks':
      return <ThanksSlide />
  }
}

/** Her mouse. It goes to what she is talking about, and wanders when she is not. */
function Pointer({ script, deck, away, still }: { script: CallScript; deck: DeckState; away: boolean; still: boolean }) {
  const [x, y] = spotOf(script, deck)
  return (
    <svg className={`dk-pointer ${away ? 'dk-away' : ''} ${still ? 'dk-still' : ''}`} style={{ transform: `translate(${x}px, ${y}px)` }} viewBox="0 0 32 46" aria-hidden="true">
      <path d="M3 3 V35 L11 28 L17 42 L24 39 L18 25 L29 25 Z" fill="#fff" stroke="#14172b" strokeWidth="3" strokeLinejoin="round" />
    </svg>
  )
}
function spotOf(script: CallScript, { slide, at }: DeckState): [x: number, y: number] {
  switch (slide) {
    case 'chart': {
      const bar = script.bars[at ?? 0]
      return bar ? [PLOT.x[at ?? 0]! + PLOT.w * 0.62, Math.min(PLOT.floor - 40, topOf(bar.level) + 46)] : [700, 300]
    }
    case 'pie':
      return at === 0 ? [300, 424] : [930, 200 + 74 * ((at ?? 1) - 1)]
    case 'goals':
      return at === null ? [720, 548] : [792, 262]
    case 'results':
      return [470, 566]
    case 'next':
      return [900, 520]
    case 'title':
      return [474, 400]
    case 'thanks':
      return [660, 340]
  }
}

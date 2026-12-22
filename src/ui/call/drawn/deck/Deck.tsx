// HR's slides as they reach you: one at a time, each with a transition nobody chose, and her mouse on it.
// (user, 2026-12-22) "I genuinely think that forcing the player to see some PowerPoint presentation about how much they
// suck is genuinely kind of hilarious."
import { useEffect, useRef, useState } from 'react'
import { sfx } from '../../../audio'
import { cx } from '../../../kit'
import type { CallScript, SlideName } from '../../script'
import type { CallView } from '../../useCall'
import { ChartSlide, PLOT, topOf } from './Chart'
import { GoalsSlide, ResultsSlide } from './Goals'
import { NextSlide, ThanksSlide, TitleSlide } from './Pages'
import { PieSlide, pieSpot } from './Pie'
import { Paints } from './Template'
import type { DeckState } from './cues'
import './deck.css'

/** How long a slide's arrival takes at most (deck.css): the one before it stays under it for that long. */
const ARRIVE_MS = 900

interface DeckProps {
  script: CallScript
  c: CallView
  deck: DeckState
  /** Today's bar is going up, and nobody looks at anything else. */
  watching: boolean
}

export function Deck({ script, c, deck, watching }: DeckProps) {
  // The slide before this one, as it ended up, stays under the new one while that arrives.
  const past = <OneSlide script={script} c={c} deck={{ ...deck, past: true }} watching={false} />
  const last = useRef<{ slide: SlideName; node: JSX.Element }>({ slide: deck.slide, node: past })
  const [under, setUnder] = useState<JSX.Element | null>(null)
  const changed = last.current.slide !== deck.slide
  const below = changed ? last.current.node : under
  useEffect(() => {
    if (last.current.slide !== deck.slide) {
      sfx('click', 'work')
      setUnder(last.current.node)
      const timer = window.setTimeout(() => setUnder(null), ARRIVE_MS)
      last.current = { slide: deck.slide, node: past }
      return () => window.clearTimeout(timer)
    }
  }, [deck.slide])
  useEffect(() => {
    last.current = { slide: deck.slide, node: past }
  })
  const onToday = deck.slide === 'chart' && script.bars[deck.at ?? -1]?.tone === 'today'
  // The chart comes back near the end of her first meeting: it arrives the same way again.
  const visit = script.lines.slice(0, c.index + 1).filter((l, i, all) => l.slide !== all[i - 1]?.slide).length
  return (
    <div className="dk">
      <Paints />
      {below && <div className="dk-under">{below}</div>}
      <div key={visit} className={`dk-arrive dk-arrive-${deck.slide}`}>
        <OneSlide script={script} c={c} deck={deck} watching={watching} />
      </div>
      <Pointer script={script} deck={deck} away={onToday} />
    </div>
  )
}

const PAGE: Record<SlideName, number> = { title: 1, chart: 2, pie: 3, goals: 4, next: 5, results: 3, thanks: 1 }

function OneSlide({ script, c, deck, watching }: DeckProps) {
  const n = PAGE[deck.slide]
  switch (deck.slide) {
    case 'title':
      return <TitleSlide script={script} n={n} />
    case 'chart':
      return <ChartSlide script={script} deck={deck} n={n} holdMs={c.line.hold ?? 0} watching={watching} />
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
function Pointer({ script, deck, away }: { script: CallScript; deck: DeckState; away: boolean }) {
  const [x, y] = spotOf(script, deck)
  return (
    <svg
      className={cx('dk-pointer', away && 'dk-away')}
      style={{ transform: `translate(${x}px, ${y}px)` }}
      viewBox="0 0 32 46"
      aria-hidden="true"
    >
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
      return pieSpot(script.slices, at ?? 0)
    case 'goals':
      return at === null ? [736, 556] : [736, 287]
    case 'results':
      return [690, 548]
    case 'next':
      return [926, 436]
    case 'title':
      return [474, 400]
    case 'thanks':
      return [660, 340]
  }
}

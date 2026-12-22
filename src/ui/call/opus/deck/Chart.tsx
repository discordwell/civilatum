// Her chart: three bars and no numbers. (user, 2026-12-22) "It shows a bar that's filled up to 80. ... You don't say the
// numbers, 80 and 20. ... I want to say, 'You were here' and then it's green and then it says, 'Now you're here.' Then
// when you get here you get fired but we're actually going to ... we need you to get here & points to a yellow bar that's
// at 2/5 high." At her second meeting the third bar is today's, and it takes its time.
import type { ReactNode } from 'react'
import { DECK } from '../../../../content/hr'
import type { Bar, CallScript } from '../../script'
import { LeapingMan } from './ClipArt'
import { SHORT_FALL } from './outcome'
import { bounce, creep, useSince } from './rise'
import { HUE, Page, Ring, SLIDE_H, SLIDE_W, Slide, wrap } from './Template'
import type { Hue } from './Template'
import type { DeckState } from './cues'

/** The plot: the front of the bars, in the slide's pixels. A bar's height is its level, to scale. */
export const PLOT = { x: [140, 378, 616], w: 130, floor: 528, h: 368, dx: 26, dy: -17 } as const
export const topOf = (level: number): number => PLOT.floor - level * PLOT.h
const LEFT = 58
const RIGHT = 778

const RISE_MS = 1000
const PEN = '#1a36d6'

export function ChartSlide({ script, deck, n, holdMs, watching }: { script: CallScript; deck: DeckState; n: number; holdMs: number; watching: boolean }) {
  const { bars } = script
  const again = script.about === 'plan' && script.nth > 1
  const review = script.about === 'review'
  const today = bars.findIndex((b) => b.tone === 'today')
  const ask = bars.find((b) => b.tone === 'ask')
  const onToday = today >= 0 && deck.at === today
  // The pen comes out for the bar she needs you to get to, and for one she goes back to.
  const ringed = deck.at !== null && deck.here && !onToday && (deck.wasUp || (bars[deck.at]?.tone === 'ask' && !review)) ? deck.at : null
  return (
    <Slide className={watching ? 'dk-lights' : ''}>
      <Page title={DECK.titles.chart} n={n} />
      <svg className="dk-art" viewBox={`0 0 ${SLIDE_W} ${SLIDE_H}`} role="img" aria-label={bars.slice(0, deck.up).map((b) => b.label).join(', ')}>
        <Wall />
        <g transform="translate(822 152)">
          <LeapingMan />
        </g>
        {again && ask && <LastTime ask={ask} x={PLOT.x[bars.indexOf(ask)]!} />}
        {bars.map((bar, i) => (
          <ChartBar
            key={i}
            bar={bar}
            x={PLOT.x[i]!}
            up={deck.up > i}
            was={deck.at !== i || deck.wasUp || deck.past === true}
            on={deck.at === null || deck.at === i}
            line={ask?.level ?? 0}
            holdMs={holdMs}
            passed={script.passed}
            patched={again}
          >
            {bar.tone === 'ask' && review && <rect className="dk-dark" width={SLIDE_W} height={SLIDE_H} />}
            {bar.tone === 'today' && ask && <Line level={ask.level} from={PLOT.x[bars.indexOf(ask)]! + PLOT.w + PLOT.dx + 5} />}
          </ChartBar>
        ))}
        {ringed !== null && bars[ringed] && <Ring key={ringed} x={PLOT.x[ringed]! + (PLOT.w + PLOT.dx) / 2} y={topOf(bars[ringed]!.level) + 8} rx={98} ry={36} color={PEN} delay={deck.wasUp ? 0 : RISE_MS - 100} />}
      </svg>
    </Slide>
  )
}

/** The back wall, the side and the floor, with a line at every fifth. */
function Wall() {
  const { floor, h, dx, dy } = PLOT
  const top = floor - h
  return (
    <g>
      <path d={`M${LEFT + dx} ${top + dy} H${RIGHT + dx} V${floor + dy} H${LEFT + dx} Z`} fill="#e3edf8" />
      <path d={`M${LEFT} ${top} l${dx} ${dy} V${floor + dy} L${LEFT} ${floor} Z`} fill="#cbdaec" />
      <path d={`M${LEFT} ${floor} l${dx} ${dy} H${RIGHT + dx} L${RIGHT} ${floor} Z`} fill="#b3c6de" />
      <path d={[0.2, 0.4, 0.6, 0.8, 1].map((k) => `M${LEFT} ${floor - k * h} l${dx} ${dy} H${RIGHT + dx}`).join(' ')} stroke="#a9bfd9" strokeWidth="1.8" fill="none" />
      <path d={`M${LEFT} ${top} V${floor} H${RIGHT}`} stroke="#6b7f9d" strokeWidth="2.6" fill="none" />
    </g>
  )
}

/** Where she needed you to be, across to today's bar and behind it: a bar that gets there covers it. */
function Line({ level, from }: { level: number; from: number }) {
  const y = topOf(level)
  return (
    <g className="dk-line">
      <path d={`M${from} ${y} H${RIGHT + 6}`} stroke="#7a5600" strokeWidth="7" opacity="0.25" transform="translate(0 2)" />
      <path d={`M${from} ${y} H${RIGHT + 6}`} stroke="#ffc414" strokeWidth="5" strokeDasharray="15 9" />
    </g>
  )
}

interface ChartBarProps {
  bar: Bar
  x: number
  up: boolean
  was: boolean // it was up before this line
  on: boolean
  line: number
  holdMs: number
  passed: boolean | null
  patched: boolean
  children?: ReactNode // behind the bar
}

function ChartBar({ bar, x, up, was, on, line, holdMs, passed, patched, children }: ChartBarProps) {
  const isToday = bar.tone === 'today'
  const ms = isToday && holdMs > 0 ? holdMs : RISE_MS
  const since = useSince(up, ms, up && was)
  if (!up) return null
  // A pass at 39.6 reads 40 everywhere else in the game: it is at the line here too.
  const target = isToday && passed ? Math.max(bar.level, line + 0.004) : bar.level
  const t = since / ms
  const level = isToday ? creep(t, target, line) : target * bounce(t)
  const settled = !isToday || (passed ? level >= line : t >= SHORT_FALL)
  const hue: Hue = isToday && settled ? (passed ? 'then' : 'now') : bar.tone
  const y = topOf(Math.max(0, level))
  const lines = wrap(bar.label, 15)
  // Today's name waits above the line, clear of it, and the bar comes up to it.
  const nameY = Math.min(y, isToday ? topOf(line) : y) + PLOT.dy - 30 - (lines.length - 1) * 32
  return (
    <g>
      {children}
      <Column x={x} top={y} hue={hue} />
      <g className={on ? 'dk-label dk-on' : 'dk-label'} transform={`translate(${x + PLOT.w / 2 + PLOT.dx / 2} ${nameY})`}>
        {lines.map((text, i) => (
          <text key={text} y={i * 32} textAnchor="middle">
            {text}
          </text>
        ))}
      </g>
      <When text={bar.when} x={x + PLOT.w / 2} patched={patched} />
    </g>
  )
}

/** A bar from the button that makes them 3D. Its front is what is to scale. */
function Column({ x, top, hue }: { x: number; top: number; hue: Hue }) {
  const { w, floor, dx, dy } = PLOT
  const c = HUE[hue]
  return (
    <g>
      <path d={`M${x + 8} ${floor} L${x + w + 8} ${floor} l54 -14 h${-w * 0.6} Z`} fill="#24385c" opacity="0.2" />
      <path d={`M${x + w} ${top} l${dx} ${dy} V${floor + dy} L${x + w} ${floor} Z`} fill={c.dark} />
      <path d={`M${x} ${top} l${dx} ${dy} h${w} L${x + w} ${top} Z`} fill={c.light} />
      <rect x={x} y={top} width={w} height={Math.max(0, floor - top)} fill={`url(#dk-front-${hue})`} />
      <path d={`M${x} ${top + 1.5} H${x + w}`} stroke="#fff" strokeWidth="3" opacity="0.75" />
      <path d={`M${x} ${top} l${dx} ${dy} h${w} V${floor + dy} L${x + w} ${floor} H${x} Z`} fill="none" stroke={c.dark} strokeWidth="1.6" strokeLinejoin="round" />
    </g>
  )
}

/** The day under a bar. The second time round she put a new one on top of the old one, by eye. */
function When({ text, x, patched }: { text: string; x: number; patched: boolean }) {
  const y = PLOT.floor + 33
  if (!patched)
    return (
      <text x={x} y={y} textAnchor="middle" className="dk-when">
        {text}
      </text>
    )
  const w = text.length * 14 + 22
  return (
    <g>
      <text x={x - 14} y={y + 7} textAnchor="middle" className="dk-when" opacity="0.55">
        {text.length > 5 ? 'Wednesday' : 'Tuesday'}
      </text>
      <g transform={`translate(${x + 5} ${y - 8}) rotate(-1.6)`}>
        <rect x={-w / 2} y="-19" width={w} height="33" fill="#fff" />
        <text y="8" textAnchor="middle" className="dk-when dk-typed">
          {text}
        </text>
      </g>
    </g>
  )
}

/** The pen marks of the last time she showed somebody this slide. It was you. */
function LastTime({ ask, x }: { ask: Bar; x: number }) {
  return <Ring x={x + (PLOT.w + PLOT.dx) / 2 - 14} y={topOf(ask.level) + 22} rx={98} ry={36} color={PEN} old />
}

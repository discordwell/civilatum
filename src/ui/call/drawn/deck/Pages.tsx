// The slides that are mostly a picture: the first, the next steps, and the only one there is the third time.
import { DECK } from '../../../../content/hr'
import { JOB_TUNING } from '../../../../sim/systems/job'
import { cap } from '../../../../content/words'
import type { CallScript } from '../../script'
import { Handshake, ShoePrint } from './ClipArt'
import { Footer, Globe, INK, Page, SLIDE_H, SLIDE_W, Slide } from './Template'

/** Letters from the button with the slanted A on it: `deep` copies behind, then the gradient, then the shine. */
interface WordArtProps {
  text: string
  size: number
  d: string // the curve it stands on
  id: string
  deep?: number
  colors: readonly [string, string, string]
  side: string
}
function WordArt({ text, size, d, id, deep = 9, colors, side }: WordArtProps) {
  const word = (key: string, props: Record<string, string | number | undefined>) => (
    <text key={key} className="dk-wordart" fontSize={size} textAnchor="middle" {...props}>
      <textPath href={`#${id}`} startOffset="50%">
        {text}
      </textPath>
    </text>
  )
  return (
    <g>
      <path id={id} d={d} fill="none" />
      <linearGradient id={`${id}-ink`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0.1" stopColor={colors[0]} />
        <stop offset="0.52" stopColor={colors[1]} />
        <stop offset="0.9" stopColor={colors[2]} />
      </linearGradient>
      <g opacity="0.28" transform="translate(16 20)">
        {word('shadow', { fill: '#04113a' })}
      </g>
      {Array.from({ length: deep }, (_, i) => deep - i).map((i) => (
        <g key={i} transform={`translate(${i * 0.9} ${i})`}>
          {word(String(i), { fill: side, stroke: side, strokeWidth: 3 })}
        </g>
      ))}
      {word('line', { fill: '#fff', stroke: '#fff', strokeWidth: 7, strokeLinejoin: 'round' })}
      {word('top', { fill: `url(#${id}-ink)` })}
    </g>
  )
}

/** A box the template left for something. Nobody has clicked it. */
interface PlaceholderProps {
  x: number
  y: number
  w: number
  h: number
  text: string
  className?: string
}
function Placeholder({ x, y, w, h, text, className = '' }: PlaceholderProps) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill="#fff" fillOpacity="0.16" stroke="#fff" strokeWidth="2.4" strokeDasharray="8 6" />
      {[0, 0.5, 1].map((kx) => [0, 1].map((ky) => <rect key={`${kx},${ky}`} x={x + w * kx - 6} y={y + h * ky - 6} width="12" height="12" fill="#fff" stroke="#1557b0" strokeWidth="2" />))}
      <text x={x + w / 2} y={y + h / 2 + 13} textAnchor="middle" className={`dk-holder ${className}`}>
        {text}
      </text>
    </g>
  )
}

export function TitleSlide({ script, n }: { script: CallScript; n: number }) {
  const again = script.nth > 1
  return (
    <Slide>
      <svg className="dk-art" viewBox={`0 0 ${SLIDE_W} ${SLIDE_H}`} role="img" aria-label={`${DECK.titles.title}. ${DECK.subtitle}. ${DECK.employee}`}>
        <linearGradient id="dk-cover" x1="0" y1="0" x2="0.7" y2="1">
          <stop offset="0" stopColor="#08184c" />
          <stop offset="0.5" stopColor="#1557b0" />
          <stop offset="1" stopColor="#2fc3c1" />
        </linearGradient>
        <rect width={SLIDE_W} height={SLIDE_H} fill="url(#dk-cover)" />
        <Globe x={760} y={420} r={310} color="#bff3ff" opacity={0.2} />
        <path d={`M0 0 H${SLIDE_W} V210 C700 130 380 330 0 262 Z`} fill="url(#dk-gloss)" opacity="0.5" />
        <circle cx="170" cy="70" r="190" fill="url(#dk-flare)" />
        <path d={`M0 500 C300 420 640 620 ${SLIDE_W} 470 V516 C640 650 300 456 0 548 Z`} fill="url(#dk-swoosh)" />
        <path d={`M0 540 C300 452 640 650 ${SLIDE_W} 512 V526 C640 664 300 466 0 556 Z`} fill="#fff" opacity="0.55" />
        <g transform="translate(520 226) scale(1.1)">
          <Handshake />
        </g>
        <WordArt id="dk-wa-title" text={DECK.titles.title} size={112} d="M34 196 C300 92 740 92 1014 196" colors={['#fff7c2', '#ffc31f', '#ff6a00']} side="#7a1f00" />
        <text x="60" y="268" className="dk-subtitle">
          {DECK.subtitle}
        </text>
        <Placeholder x={60} y={312} w={400} h={74} text={DECK.employee} />
        <Placeholder x={60} y={412} w={again ? 250 : 190} h={54} text={again ? '[NEW DATE]' : '[DATE]'} className="dk-holder-sm" />
        <Footer n={n} dark />
      </svg>
    </Slide>
  )
}

const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

/** Today and each day until she looks again, as she would count them: the last is the day itself. */
function stepsTo(day: string): string[] {
  const at = WEEK.indexOf(day)
  const { reviewDays } = JOB_TUNING.plan
  if (at < 0) return []
  return Array.from({ length: reviewDays }, (_, i) => (i === 0 ? 'Today' : WEEK[(at - reviewDays + i + 7) % 7]!))
}

/** Where each day's shoes go, on the way to the page. */
const STEPS: readonly (readonly [x: number, y: number, turn: number])[] = [
  [98, 422, 30],
  [262, 262, 58],
  [424, 418, 64],
]
/** The dotted lines between them, and the last one, to the page. */
const HOPS = ['M112 330 C120 270 150 232 186 224', 'M344 256 C392 268 418 296 424 336', 'M486 374 C500 352 516 340 540 334']

export function NextSlide({ script, n }: { script: CallScript; n: number }) {
  const { review } = script
  if (!review) return null
  const again = script.nth > 1
  const steps = stepsTo(review.day).slice(0, STEPS.length)
  return (
    <Slide>
      <Page title={DECK.titles.next} n={n} />
      <svg className="dk-art" viewBox={`0 0 ${SLIDE_W} ${SLIDE_H}`} role="img" aria-label={`${review.day} at ${review.time}`}>
        {/* the steps, from a chart for learning to dance */}
        <marker id="dk-hop" viewBox="0 0 12 12" refX="7" refY="6" markerWidth="7" markerHeight="7" orient="auto">
          <path d="M1 1 L11 6 L1 11 Z" fill="#1557b0" />
        </marker>
        {steps.map((day, i) => {
          const [x, y, turn] = STEPS[i]!
          return (
            <g key={day}>
              <g className="dk-step" style={{ animationDelay: `${i * 0.26 + 0.3}s` }}>
                <g transform={`translate(${x} ${y}) rotate(${turn}) scale(1.22)`} fill="#23407c">
                  <g transform="translate(-25 14)">
                    <ShoePrint side={-1} />
                  </g>
                  <g transform="translate(25 -16)" fill="#d92b20">
                    <ShoePrint side={1} />
                  </g>
                </g>
                <text x={x} y={y + 112} textAnchor="middle" className="dk-when">
                  {day}
                </text>
              </g>
              <path className="dk-step" style={{ animationDelay: `${i * 0.26 + 0.42}s` }} d={HOPS[i]} fill="none" stroke="#1557b0" strokeWidth="4.5" strokeDasharray="2 11" strokeLinecap="round" markerEnd="url(#dk-hop)" />
            </g>
          )
        })}
        <g transform="translate(576 152)">
          <CalendarPage day={review.day} time={review.time} patched={again} />
        </g>
      </svg>
    </Slide>
  )
}

/** A page of a wall calendar, 420 x 400. The month is the template's. */
function CalendarPage({ day, time, patched }: { day: string; time: string; patched: boolean }) {
  return (
    <g className="dk-calendar">
      <rect x="12" y="16" width="424" height="396" fill="#04113a" opacity="0.22" />
      <path d="M10 14 H426 V404 H10 Z" fill="#dfe6ef" stroke={INK} strokeWidth="3" />
      <path d="M0 0 H424 V390 L372 396 L0 396 Z" fill="#fff" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M0 0 H424 V88 H0 Z" fill="#d92b20" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M2 2 H422 V40 H2 Z" fill="url(#dk-gloss)" />
      <text x="212" y="58" textAnchor="middle" className="dk-month">
        MONTH YYYY
      </text>
      {[52, 132, 212, 292, 372].map((x) => (
        <g key={x}>
          <circle cx={x} cy="12" r="8" fill="#04113a" />
          <path d={`M${x} 12 C${x - 13} -4 ${x - 13} -28 ${x} -28 C${x + 12} -28 ${x + 11} -8 ${x + 4} 8`} fill="none" stroke="#7d8798" strokeWidth="6" strokeLinecap="round" />
          <path d={`M${x - 2} 10 C${x - 11} -6 ${x - 11} -25 ${x} -26`} fill="none" stroke="#e8edf4" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      {patched && (
        <g transform="translate(212 196) rotate(-2)">
          <rect x="-188" y="-70" width="376" height="106" fill="#fffbe0" stroke="#c9bf8a" strokeWidth="1.6" />
        </g>
      )}
      <text x="212" y="216" textAnchor="middle" className="dk-day" style={{ fontSize: day.length > 8 ? 76 : day.length > 6 ? 84 : 100 }}>
        {cap(day)}
      </text>
      <text x="212" y="322" textAnchor="middle" className="dk-time">
        at {time}
      </text>
      <path d="M372 396 L378 350 L424 390 Z" fill="#c3cfdd" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
    </g>
  )
}

/** (user, 2026-12-22) "If somehow you get on a third one, they just fire you." */
export function ThanksSlide() {
  return (
    <Slide>
      <svg className="dk-art" viewBox={`0 0 ${SLIDE_W} ${SLIDE_H}`} role="img" aria-label={`${DECK.titles.thanks}, ${DECK.employee}`}>
        <Sunset />
        <WordArt id="dk-wa-thanks" text={DECK.titles.thanks} size={76} deep={7} d="M30 196 C300 84 750 84 1018 196" colors={['#ffffff', '#ffe9a8', '#ff9d2e']} side="#5b1743" />
        <Ribbon text={DECK.employee} />
        <Footer n={1} dark />
      </svg>
    </Slide>
  )
}

function Ribbon({ text }: { text: string }) {
  return (
    <g transform="translate(524 292)">
      <path d="M-330 -14 L-236 -14 V52 H-330 L-298 19 Z M330 -14 L236 -14 V52 H330 L298 19 Z" fill="#9a1420" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M-262 -36 H262 V32 H-262 Z" fill="#d92b20" stroke={INK} strokeWidth="4" strokeLinejoin="round" />
      <path d="M-260 -34 H260 V-8 H-260 Z" fill="url(#dk-gloss)" />
      <path d="M-262 32 L-236 52 V32 Z M262 32 L236 52 V32 Z" fill="#5f0a12" stroke={INK} strokeWidth="3.4" strokeLinejoin="round" />
      <text y="14" textAnchor="middle" className="dk-ribbon">
        {text}
      </text>
    </g>
  )
}

/** A picture called Sunset. One deck chair, nobody in it. */
function Sunset() {
  const sea = 430
  return (
    <g>
      <linearGradient id="dk-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#3a1c66" />
        <stop offset="0.45" stopColor="#c8386b" />
        <stop offset="0.8" stopColor="#ff8a3c" />
        <stop offset="1" stopColor="#ffd46b" />
      </linearGradient>
      <linearGradient id="dk-sea" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#f0894a" />
        <stop offset="0.3" stopColor="#96386d" />
        <stop offset="1" stopColor="#2a1653" />
      </linearGradient>
      <rect width={SLIDE_W} height={sea} fill="url(#dk-sky)" />
      <circle cx="524" cy={sea - 6} r="200" fill="#ffd97a" opacity="0.24" />
      <circle cx="524" cy={sea - 6} r="112" fill="#fff0b0" />
      <g fill="#fff" opacity="0.16">
        <path d="M40 330 C120 304 190 322 250 316 C300 330 180 344 120 342 C80 346 30 344 40 330 Z M740 352 C820 330 910 346 1000 338 C1030 352 900 366 840 364 C790 368 730 366 740 352 Z" />
      </g>
      <rect y={sea} width={SLIDE_W} height={SLIDE_H - sea} fill="url(#dk-sea)" />
      <g fill="#ffe9a0" className="dk-glitter">
        {GLITTER.map(([w, y]) => (
          <rect key={y} x={524 - w / 2} y={sea + y} width={w} height="6" rx="3" opacity={0.85 - y / 220} />
        ))}
      </g>
      <g fill="none" stroke="#3a1c40" strokeWidth="5" strokeLinecap="round">
        <path d="M92 304 q15 -16 28 0 q14 -16 29 -2 M150 352 q11 -12 21 0 q11 -12 22 -1 M900 262 q15 -16 28 0 q14 -16 29 -2" />
      </g>
      <path d={`M0 ${SLIDE_H} V566 C160 520 330 560 520 556 C740 552 900 520 ${SLIDE_W} 548 V${SLIDE_H} Z`} fill="#1a0d30" />
      {/* the chair, turned to the sun */}
      <g transform="translate(760 440)" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="#120824" strokeWidth="8" fill="none">
          <path d="M168 -98 L40 110 M34 0 L166 108" />
        </g>
        <path d="M132 -84 C116 -4 74 66 0 14 L34 0 C100 48 148 -24 168 -98 Z" fill="#f7d9a8" stroke="#120824" strokeWidth="4" />
        <path d="M124 -52 C108 6 74 50 26 26 L58 12 C104 32 142 -14 158 -66 Z" fill="#d8335f" />
        <path d="M108 -12 C94 18 74 36 50 34 L82 20 C104 20 126 4 140 -24 Z" fill="#f7d9a8" />
        <g stroke="#1a0d30" strokeWidth="10" fill="none">
          <path d="M132 -84 L4 124 M0 14 L132 122" />
        </g>
        <path d="M132 -84 L168 -98 M0 14 L34 0" stroke="#1a0d30" strokeWidth="9" />
      </g>
    </g>
  )
}
const GLITTER: readonly (readonly [w: number, y: number])[] = [
  [230, 8], [170, 22], [196, 38], [120, 54], [150, 70], [76, 88], [104, 104],
]

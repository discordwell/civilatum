// What it was, by how much, with no numbers. (user, 2026-12-22) "then it goes to a pie chart. ... They need to see sort of
// the major factors so the pie chart is showing their relative importance." The slice she is on comes out of the pie; the
// rest go pale. The biggest has its name on it, the others beside it.
import { DECK } from '../../../../content/hr'
import type { CallScript } from '../../script'
import { PieSlice } from './ClipArt'
import { Page, SLIDE_H, SLIDE_W, Slide } from './Template'
import type { DeckState } from './cues'

const PIE = { x: 366, y: 316, rx: 262, ry: 186, deep: 46, out: 50 } as const
/** The middle of the biggest slice: on the left and a little to the front, so the others are on the labels' side. */
const FIRST_MID = 246
const LABEL_X = 712
const LABEL_GAP = 74

interface Paint { main: string; dark: string; pale: string; paleDark: string }
/** The worst is red, as you are on the chart. */
const PAINT: readonly Paint[] = [
  { main: '#e0352a', dark: '#96170f', pale: '#e7bdba', paleDark: '#c99b97' },
  { main: '#f39a1e', dark: '#a86007', pale: '#efd9b8', paleDark: '#cfb68f' },
  { main: '#3b82d6', dark: '#1c4f91', pale: '#bfd3ea', paleDark: '#99b2cf' },
]
const OTHER: Paint = { main: '#8d9bb0', dark: '#5a6880', pale: '#d3dae4', paleDark: '#b1bbc9' }

interface Wedge { i: number; from: number; to: number; mid: number; paint: Paint; label: string; share: number }

const rad = (deg: number): number => (deg * Math.PI) / 180
/** A point of the pie, `k` of the way out, at an angle clockwise from the top. */
const at = (deg: number, k = 1): [x: number, y: number] => [PIE.x + Math.sin(rad(deg)) * PIE.rx * k, PIE.y - Math.cos(rad(deg)) * PIE.ry * k]
const xy = ([x, y]: [number, number], down = 0): string => `${x.toFixed(1)} ${(y + down).toFixed(1)}`

function wedgesOf(slices: CallScript['slices']): Wedge[] {
  let from = FIRST_MID - (slices[0]?.share ?? 0) * 180
  return slices.map((s, i) => {
    const to = from + s.share * 360
    const w = { i, from, to, mid: (from + to) / 2, paint: s.other ? OTHER : PAINT[i % PAINT.length]!, label: s.label, share: s.share }
    from = to
    return w
  })
}

export function PieSlide({ script, deck, n }: { script: CallScript; deck: DeckState; n: number }) {
  const wedges = wedgesOf(script.slices)
  const picked = deck.at
  const whole = wedges.length === 1
  const shift = (w: Wedge) => (picked !== w.i || whole ? undefined : { transform: `translate(${outOf(w).map((v) => `${v.toFixed(1)}px`).join(', ')})` })
  const lit = (w: Wedge): boolean => picked === null || picked === w.i
  const back = [...wedges].sort((a, b) => Math.cos(rad(b.mid)) - Math.cos(rad(a.mid)))
  const beside = wedges.slice(1)
  const rows = rowsOf(beside)
  return (
    <Slide>
      <Page title={DECK.titles.pie} n={n} />
      <svg className="dk-art dk-pie" viewBox={`0 0 ${SLIDE_W} ${SLIDE_H}`} role="img" aria-label={wedges.map((w) => w.label).join(', ')}>
        <ellipse cx={PIE.x + 10} cy={PIE.y + PIE.deep + 16} rx={PIE.rx + 12} ry={PIE.ry + 6} fill="#24385c" opacity="0.16" />
        {/* every side before every top: a slice further back never stands in front of one that is nearer */}
        {back.map((w) => (
          <g key={w.i} className="dk-wedge" style={shift(w)}>
            {sidesOf(w).map((d) => (
              <path key={d} className="dk-hue" d={d} fill={lit(w) ? w.paint.dark : w.paint.paleDark} stroke={lit(w) ? w.paint.dark : w.paint.paleDark} strokeWidth="1.5" strokeLinejoin="round" />
            ))}
          </g>
        ))}
        {wedges.map((w) => (
          <g key={w.i} className="dk-wedge" style={shift(w)}>
            <path className="dk-hue" d={topOf(w)} fill={lit(w) ? w.paint.main : w.paint.pale} stroke="#fff" strokeWidth="3.5" strokeLinejoin="round" />
            <path d={topOf(w)} fill="url(#dk-pie-gloss)" opacity={lit(w) ? 1 : 0.4} />
          </g>
        ))}
        <radialGradient id="dk-pie-gloss" gradientUnits="userSpaceOnUse" cx={PIE.x - 90} cy={PIE.y - 110} r="330">
          <stop offset="0" stopColor="#fff" stopOpacity="0.42" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.08" />
          <stop offset="1" stopColor="#000" stopOpacity="0.1" />
        </radialGradient>

        {wedges[0] && (
          <g className="dk-wedge" style={shift(wedges[0])}>
            <text
              className={`dk-onslice ${lit(wedges[0]) ? '' : 'dk-pale'}`}
              stroke={lit(wedges[0]) ? wedges[0].paint.dark : wedges[0].paint.paleDark}
              textAnchor="middle"
              x={nameAt(wedges[0])[0]}
              y={nameAt(wedges[0])[1] + 14}
            >
              {wedges[0].label}
            </text>
          </g>
        )}
        {beside.map((w, k) => {
          const on = picked === w.i
          const [dx, dy] = on ? outOf(w) : [0, 0]
          const [ex, ey] = [at(tagAt(w), 0.9)[0] + dx, at(tagAt(w), 0.9)[1] + dy]
          const y = rows[k]!
          return (
            <g key={w.i} className={`dk-name ${on ? 'dk-on' : lit(w) ? '' : 'dk-pale'}`}>
              <g key={String(on)} className="dk-leader">
                <path d={`M${ex.toFixed(1)} ${ey.toFixed(1)} L${LABEL_X - (on ? 24 : 44)} ${y} H${LABEL_X - 12}`} />
                <circle cx={ex} cy={ey} r="5" />
              </g>
              <text x={LABEL_X} y={y + 11}>
                {w.label}
              </text>
            </g>
          )
        })}
        <g transform="translate(822 432) scale(0.98)">
          <PieSlice />
        </g>
      </svg>
    </Slide>
  )
}

/** The middle of the biggest slice's name: further in on a wide slice, where there is room on both sides of it. */
const nameAt = (w: Wedge): [x: number, y: number] => at(w.mid, w.share > 0.999 ? 0 : w.share > 0.45 ? 0.49 : 0.58)

/** Where on a slice her mouse goes: under its name, or on it. */
export function pieSpot(slices: CallScript['slices'], i: number): [x: number, y: number] {
  const w = wedgesOf(slices)[i]
  if (!w) return [PIE.x, PIE.y]
  const [x, y] = i === 0 ? nameAt(w) : at(w.mid, 0.74)
  return i === 0 ? [x + 20, y + 40] : [x - 10, y + 4]
}

/** How far a slice comes out of the pie, and which way. */
const outOf = (w: Wedge): [dx: number, dy: number] => [Math.sin(rad(w.mid)) * PIE.out, -Math.cos(rad(w.mid)) * PIE.out * (PIE.ry / PIE.rx)]

/** Where on its rim a slice's name is tied to it: as near three o'clock, where the names are, as the slice goes. */
const tagAt = (w: Wedge): number => {
  const pad = (w.to - w.from) * 0.2
  return Math.min(w.to - pad, Math.max(w.from + pad, 360 + 90))
}

/** Where each name goes: level with its slice, and never on the one above. */
function rowsOf(wedges: Wedge[]): number[] {
  const rows: number[] = []
  for (const w of wedges) rows.push(Math.max(at(tagAt(w))[1], (rows.at(-1) ?? 172 - LABEL_GAP) + LABEL_GAP))
  const over = (rows.at(-1) ?? 0) - 396
  return over > 0 ? rows.map((y, i) => Math.max(172 + i * LABEL_GAP, y - over)) : rows
}

/** The arc from one angle to another; more than half the way round in two steps. */
function arc(from: number, to: number, down = 0): string {
  const mid = (from + to) / 2
  const go = (deg: number) => `A${PIE.rx} ${PIE.ry} 0 0 1 ${xy(at(deg), down)}`
  return `${go(mid)} ${go(to)}`
}
function topOf(w: Wedge): string {
  if (w.share > 0.999) return `M${xy(at(w.from))} ${arc(w.from, w.to)} Z`
  return `M${xy([PIE.x, PIE.y])} L${xy(at(w.from))} ${arc(w.from, w.to)} Z`
}
/** What of it is under its top: the outline of the slice, pulled down by the pie's depth. */
function sidesOf(w: Wedge): string[] {
  const d = PIE.deep
  const face = (deg: number) => `M${xy([PIE.x, PIE.y])} L${xy(at(deg))} L${xy(at(deg), d)} L${xy([PIE.x, PIE.y], d)} Z`
  const rim = (a: number, b: number) => `M${xy(at(a))} ${arc(a, b)} L${xy(at(b), d)} A${PIE.rx} ${PIE.ry} 0 0 0 ${xy(at((a + b) / 2), d)} A${PIE.rx} ${PIE.ry} 0 0 0 ${xy(at(a), d)} Z`
  // Only the front of the rim is seen: from three o'clock round to nine.
  const parts: string[] = w.share > 0.999 ? [] : [face(w.from), face(w.to)]
  for (const turn of [0, 360]) {
    const a = Math.max(w.from, 90 + turn)
    const b = Math.min(w.to, 270 + turn)
    if (b > a) parts.push(rim(a, b))
  }
  return parts
}

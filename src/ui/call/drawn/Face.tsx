// The parts every face on a call shares: an eye that looks, blinks and narrows, and a mouth that speaks.
import type { CSSProperties } from 'react'
import type { Viseme } from './acting'

export const shift = (x: number, y: number): CSSProperties => ({ transform: `translate(${x}px, ${y}px)` })

interface EyeProps {
  x: number
  y: number
  /** 1 for the eye on the viewer's right, whose lashes flick right; -1 for the other. */
  side: 1 | -1
  iris: string
  skin: string
  lash: string
  /** Where it looks, in the drawing's units. */
  look: readonly [number, number]
  /** How far the lid is down: 0 wide open, 1 shut. */
  lid: number
  clip: string // the id of the eye's opening, unique on the page
  flick?: boolean
}

export function Eye({ x, y, side, iris, skin, lash, look, lid, clip, flick = false }: EyeProps) {
  const drop = -17.5 + lid * 29
  return (
    <g transform={`translate(${x} ${y}) scale(${side} 1)`}>
      <clipPath id={clip}>
        <path d={ALMOND} />
      </clipPath>
      <g className="oc-blink">
        <g clipPath={`url(#${clip})`}>
          <rect x="-28" y="-20" width="56" height="40" fill="#fffaf1" />
          <g className="oc-ease" style={shift(look[0] * side, look[1])}>
            <circle r="12.5" fill={iris} />
            <circle r="6.4" fill="#17131c" />
            <circle cx={-4 * side} cy="-4.5" r="3" fill="#fff" />
          </g>
          <rect x="-28" y="-20" width="56" height="12" fill="#4a3040" opacity="0.16" />
          {/* the upper lid, a curtain with a lash line along its hem */}
          <g className="oc-ease" style={shift(0, drop)}>
            <path d="M-30 -30 H30 V12 Q0 -6 -30 14 Z" fill={skin} />
            <path d="M-30 14 Q0 -6 30 12" stroke={lash} strokeWidth="4.5" fill="none" />
          </g>
        </g>
        <path d="M-24 3 C-15 -15 11 -18 25 -3" stroke={lash} strokeWidth="4.6" fill="none" strokeLinecap="round" />
        {flick && <path d="M20 -8 L31 -14 M24 -3 L34 -6" stroke={lash} strokeWidth="3.4" strokeLinecap="round" />}
      </g>
      <path d="M-20 11 C-8 18 12 17 22 6" stroke={lash} strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.4" />
    </g>
  )
}
const ALMOND = 'M-24 3 C-15 -15 11 -18 25 -3 C16 15 -8 19 -24 3 Z'

interface MouthShape {
  w: number // half its width
  open: number
  lip: number // how full the lips are
  teeth: boolean
}
const MOUTHS: Record<Viseme, MouthShape> = {
  rest: { w: 24, open: 0, lip: 6, teeth: false },
  shut: { w: 21, open: 0, lip: 4.4, teeth: false },
  small: { w: 18, open: 9, lip: 5.6, teeth: true },
  wide: { w: 25, open: 14, lip: 5.4, teeth: true },
  open: { w: 21, open: 29, lip: 5.8, teeth: true },
  round: { w: 11.5, open: 23, lip: 7, teeth: false },
  bite: { w: 20, open: 8, lip: 5, teeth: true },
}

/** A mouth with its middle at (0, 0). `smile` lifts the corners, in the drawing's units; a negative one drops them. */
export function Mouth({ viseme, lips, dark, smile = 0 }: { viseme: Viseme; lips: string; dark: string; smile?: number }) {
  const { w, open: o, lip: t, teeth } = MOUTHS[viseme]
  const c = -smile
  const top = -o * 0.28
  const inner = `M${-w} ${c} C${-w * 0.5} ${top} ${w * 0.5} ${top} ${w} ${c} C${w * 0.72} ${o} ${-w * 0.72} ${o} ${-w} ${c} Z`
  const outer =
    `M${-w - 4} ${c} C${-w * 0.6} ${top - t * 1.1} ${-w * 0.25} ${top - t * 1.7} 0 ${top - t * 0.8} ` +
    `C${w * 0.25} ${top - t * 1.7} ${w * 0.6} ${top - t * 1.1} ${w + 4} ${c} C${w * 0.8} ${o + t * 1.7} ${-w * 0.8} ${o + t * 1.7} ${-w - 4} ${c} Z`
  return (
    <g>
      <path d={outer} fill={lips} />
      {o === 0 ? (
        <path d={`M${-w - 3} ${c} C${-w * 0.4} 2.5 ${w * 0.4} 2.5 ${w + 3} ${c}`} stroke={dark} strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <>
          <path d={inner} fill={dark} />
          {o > 20 && viseme === 'open' && <ellipse cx="0" cy={o * 0.62} rx={w * 0.5} ry={o * 0.16} fill="#d8706c" />}
          {teeth && <path d={`M${-w * 0.74} ${c * 0.5 + top * 0.35} C${-w * 0.4} ${top * 0.8} ${w * 0.4} ${top * 0.8} ${w * 0.74} ${c * 0.5 + top * 0.35} L${w * 0.62} ${Math.min(o * 0.45, 5)} H${-w * 0.62} Z`} fill="#fffaf0" />}
        </>
      )}
    </g>
  )
}

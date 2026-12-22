// The template HR's slides are made on: a gradient, a gloss line, a swoosh, and a box for a logo nobody put in. Made in
// 2009 by somebody who has left. Every slide is SLIDE_W x SLIDE_H, and its drawings use those pixels.
import type { ReactNode } from 'react'
import { memo } from 'react'

export const SLIDE_W = 1048
export const SLIDE_H = 630
/** Where the header's band ends and the slide begins. */
export const HEAD_H = 104

export const INK = '#1b1d33'
/** Red is you, yellow is what they need, green is good: on the chart, the goals and how it went. */
export const HUE = {
  then: { light: '#a5e07c', main: '#3da63c', dark: '#1d7427' },
  now: { light: '#ff9478', main: '#d92b20', dark: '#93130f' },
  ask: { light: '#fff09a', main: '#f8c10c', dark: '#bd8500' },
  today: { light: '#e3e9f2', main: '#93a3ba', dark: '#5f7089' },
} as const
export type Hue = keyof typeof HUE

/** The paint the drawings share. One set for the page: every slide uses it by name. */
export const Paints = memo(function Paints() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {(Object.keys(HUE) as Hue[]).map((k) => (
          <g key={k}>
            <linearGradient id={`dk-front-${k}`}>
              <stop offset="0" stopColor={HUE[k].main} />
              <stop offset="0.24" stopColor={HUE[k].light} />
              <stop offset="0.52" stopColor={HUE[k].main} />
              <stop offset="1" stopColor={HUE[k].dark} />
            </linearGradient>
          </g>
        ))}
        <linearGradient id="dk-head" x1="0" y1="0" x2="1" y2="0.25">
          <stop offset="0" stopColor="#0a1f5c" />
          <stop offset="0.5" stopColor="#1557b0" />
          <stop offset="1" stopColor="#23b3b8" />
        </linearGradient>
        <linearGradient id="dk-paper" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.55" stopColor="#f3f8fd" />
          <stop offset="1" stopColor="#c6dcf1" />
        </linearGradient>
        <linearGradient id="dk-gloss" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#fff" stopOpacity="0.06" />
        </linearGradient>
        <linearGradient id="dk-swoosh">
          <stop offset="0" stopColor="#ff7a00" />
          <stop offset="0.6" stopColor="#ffb52e" />
          <stop offset="1" stopColor="#ffe08a" />
        </linearGradient>
        <radialGradient id="dk-flare" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
          <stop offset="0.18" stopColor="#dffcff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#9af0ff" stopOpacity="0" />
        </radialGradient>
      </defs>
    </svg>
  )
})

/** A slide with a header: everything but the title slide and the last one. */
export const Page = memo(function Page({ title, n }: { title: string; n: number }) {
  return (
    <svg className="dk-art" viewBox={`0 0 ${SLIDE_W} ${SLIDE_H}`} aria-hidden="true">
      <rect width={SLIDE_W} height={SLIDE_H} fill="url(#dk-paper)" />
      <Globe x={966} y={560} r={210} />
      <path d={`M0 0 H${SLIDE_W} V70 C760 128 400 40 0 104 Z`} fill="url(#dk-head)" />
      <path d={`M0 0 H${SLIDE_W} V22 C700 62 380 20 0 50 Z`} fill="url(#dk-gloss)" />
      <circle cx="836" cy="34" r="90" fill="url(#dk-flare)" />
      <g fill="#fff">
        <circle cx="746" cy="58" r="9" opacity="0.22" />
        <circle cx="712" cy="66" r="4" opacity="0.34" />
        <circle cx="902" cy="20" r="14" opacity="0.14" />
      </g>
      <path d={`M0 104 C400 40 760 128 ${SLIDE_W} 70 V80 C760 142 400 54 0 122 Z`} fill="url(#dk-swoosh)" />
      <path d={`M0 118 C400 54 760 140 ${SLIDE_W} 84 V87 C760 146 400 62 0 128 Z`} fill="#1557b0" opacity="0.5" />
      <Title text={title} />
      <Footer n={n} />
    </svg>
  )
})

function Title({ text }: { text: string }) {
  return (
    <g className="dk-title">
      <text x="37" y="65" fill="#04113a" opacity="0.55">
        {text}
      </text>
      <text x="34" y="62" fill="#fff">
        {text}
      </text>
    </g>
  )
}

export function Footer({ n, dark = false }: { n: number; dark?: boolean }) {
  return (
    <g>
      <rect x="26" y="592" width="216" height="28" fill="none" stroke={dark ? '#fff' : '#6c86a8'} strokeWidth="1.6" strokeDasharray="5 4" opacity="0.75" />
      <text x="134" y="613" textAnchor="middle" className="dk-foot" fill={dark ? '#fff' : '#5a7396'}>
        [YOUR LOGO HERE]
      </text>
      <text x={SLIDE_W - 30} y="613" textAnchor="end" className="dk-foot" fill={dark ? '#fff' : '#5a7396'}>
        {n}
      </text>
    </g>
  )
}

interface GlobeProps {
  x: number
  y: number
  r: number
  color?: string
  opacity?: number
}

/** Lines round a ball: the sign for "global", on everything, for a bureau of one building. */
export function Globe({ x, y, r, color = '#2f7fc1', opacity = 0.16 }: GlobeProps) {
  return (
    <g transform={`translate(${x} ${y})`} fill="none" stroke={color} strokeWidth="2.2" opacity={opacity}>
      <circle r={r} />
      {[0.32, 0.68].map((k) => (
        <ellipse key={k} rx={r * k} ry={r} />
      ))}
      <path d={`M0 ${-r} V${r} M${-r} 0 H${r}`} />
      {[0.38, 0.72].map((k) => (
        <g key={k}>
          <path d={`M${-r * Math.sqrt(1 - k * k)} ${-r * k} H${r * Math.sqrt(1 - k * k)}`} />
          <path d={`M${-r * Math.sqrt(1 - k * k)} ${r * k} H${r * Math.sqrt(1 - k * k)}`} />
        </g>
      ))}
    </g>
  )
}

/** On one line if it fits `max` characters, or else on two about as long as each other. */
export function wrap(text: string, max: number): string[] {
  if (text.length <= max) return [text]
  const words = text.split(' ')
  const splits = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')])
  const longest = (pair: string[]): number => Math.max(...pair.map((l) => l.length))
  return splits.sort((a, b) => longest(a) - longest(b))[0] ?? [text]
}

export const PEN = '#1a36d6'
/** Her pen: a loop round the top of a bar, drawn by hand, not quite closed. */
export function Ring({ x, y, delay = 0, old = false }: { x: number; y: number; delay?: number; old?: boolean }) {
  const at = (px: number, py: number): string => `${(x + px * 98).toFixed(1)} ${(y + py * 36).toFixed(1)}`
  return (
    <path
      className={old ? undefined : 'dk-pen'}
      pathLength="1"
      style={old ? undefined : { animationDelay: `${delay}ms` }}
      d={`M${at(-0.62, -0.86)} C${at(-1.12, -0.5)} ${at(-1.16, 0.62)} ${at(-0.5, 0.92)} C${at(0.12, 1.16)} ${at(1.06, 0.86)} ${at(1.05, 0.04)} C${at(1.04, -0.78)} ${at(0.24, -1.14)} ${at(-0.36, -1)} C${at(-0.66, -0.93)} ${at(-0.9, -0.72)} ${at(-0.98, -0.42)}`}
      fill="none"
      stroke={PEN}
      strokeWidth="7"
      strokeLinecap="round"
      opacity={old ? 0.4 : 1}
    />
  )
}

export function Slide({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`dk-slide ${className}`}>{children}</div>
}

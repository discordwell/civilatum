import type { CSSProperties } from 'react'
import { DeckFrame, type SlideProps } from './DeckFrame'

function Briefcase() {
  return (
    <g transform="translate(864 91) rotate(8) scale(.88)" stroke="#483342" strokeWidth="4" strokeLinejoin="round">
      <defs>
        <path id="cx-wing" d="M48-20Q84-74 148-70Q142-43 111-39L130-38Q116-12 90-14L103-9Q88 11 52 6Z" />
      </defs>
      <g fill="#fff">
        <use href="#cx-wing" />
        <use href="#cx-wing" transform="scale(-1 1)" />
      </g>
      <ellipse cy="-60" rx="42" ry="9" fill="none" stroke="#e5a538" strokeWidth="7" />
      <rect x="-20" y="-40" width="40" height="22" rx="6" fill="none" strokeWidth="8" />
      <rect x="-56" y="-28" width="112" height="70" rx="6" fill="#985638" />
      <path d="M-56 0v-25q0-6 6-6H50q6 0 6 6V0L0 16Z" fill="#c78249" />
      <path d="M-40-21h80" stroke="#ecaf68" />
      <rect x="-9" y="5" width="18" height="20" rx="2" fill="#ffd15c" />
    </g>
  )
}

const colors = { then: '#238359', now: '#ce422e', ask: '#f4bd18', today: '#ce422e' }
const base = 479

export function ChartSlide({ script, line }: SlideProps) {
  const { bars, passed } = script
  const review = passed !== null
  const levels = bars.map(bar => bar.tone === 'today' ? Math.round(bar.level * 100) / 100 : bar.level)
  const scale = 308 / Math.max(review ? .55 : 1, ...levels)
  const ask = bars.findIndex(bar => bar.tone === 'ask')
  const target = levels[ask]! * scale
  const last = line.at ?? bars.length - 1
  return (
    <DeckFrame page="chart">
      <Briefcase />
      <path d="M55 167H998V479H55z" fill="#fffaf0" />
      {[167, 245, 323, 401].map(y => (
        <path key={y} d={`M55 ${y}h943`} stroke="#d9ccb1" strokeWidth="2" strokeDasharray="7 6" />
      ))}
      <path d="M55 479H998" stroke="#423950" strokeWidth="4" />
      {bars.slice(0, last + 1).map(({ label, tone, when }, i) => {
        const today = tone === 'today'
        const h = levels[i]! * scale
        const inner = Math.max(0, h - 4)
        const x = 211 + 314 * i
        const focus = line.at === i
        const width = focus ? 214 : 164
        const rise = today && line.hold ? {
          '--line': h > target ? target / h : 1,
          '--finish': passed ? colors.then : colors.now,
          animationDuration: `${line.hold}ms`,
        } as CSSProperties : undefined
        return (
          <g key={tone} transform={`translate(${x} ${base})`} textAnchor="middle"
            opacity={focus || line.at === null ? 1 : .73}>
            <g className={rise && 'cx-rise'} style={rise}
              fill={today && passed ? colors.then : colors[tone]}>
              <rect x={-width / 2} y={-h} width={width} height={h} stroke="#28263b"
                strokeWidth={focus ? 4 : 2} />
              <rect x={-width / 2 + 2} y={-h + 2} width={width / 3} height={inner} fill="white" opacity=".14" />
              <rect x={width / 2 - 14} y={-h + 2} width="12" height={inner} fill="#27142d" opacity=".14" />
            </g>
            {focus && !today && (
              <path transform={`translate(0 ${-h - 9})`} d="M0 0l-23-22h13v-17h20v17h13z" />
            )}
            <text y="44" fontSize={label.length > 21 ? 24 : 28} fontWeight={focus ? 850 : 600}>{label}</text>
            {!today && <text y="80" fontSize="24" fill="#63574e">{when}</text>}
          </g>
        )
      })}
      {line.hold && (
        <>
          <defs>
            <radialGradient id="cx-vignette" cx=".8" cy=".6" r=".52">
              <stop offset=".32" stopColor="#16152b" stopOpacity="0" />
              <stop offset=".83" stopColor="#16152b" stopOpacity=".62" />
            </radialGradient>
          </defs>
          <rect className="cx-shade" width="1040" height="600" fill="url(#cx-vignette)" />
        </>
      )}
      {last >= ask && (
        <g transform={`translate(0 ${base - target - 3})`}>
          <path d="M46 0H1008" stroke="#7d5115" strokeWidth="8" />
          <path d="M46 0H1008" stroke="#ffce29" strokeWidth="5" />
        </g>
      )}
    </DeckFrame>
  )
}

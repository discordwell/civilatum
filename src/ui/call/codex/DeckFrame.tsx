import type { ReactNode } from 'react'
import { DECK } from '../../../content/hr'
import type { CallLine, CallScript, SlideName } from '../script'

export type SlideProps = { script: CallScript; line: CallLine }

export function DeckFrame({ page, children }: { page: SlideName; children: ReactNode }) {
  const cover = page === 'title' || page === 'thanks'
  return (
    <svg className="cx-deck-svg" viewBox="0 0 1040 600" role="img" aria-label={DECK.titles[page]} fill="#202f4d">
      <defs>
        <linearGradient id="cx-paper" x2="0" y2="1">
          <stop stopColor="#fffdf4" />
          <stop offset="1" stopColor="#f4e7cc" />
        </linearGradient>
        <pattern id="cx-lines" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(35)">
          <path stroke="white" strokeWidth="2" d="M0 0v9" />
        </pattern>
      </defs>
      <path fill="url(#cx-paper)" d="M0 0h1040v600H0z" />
      <path fill="#233958" d="M0 0h16v600H0z" />
      <path fill="#bb863d" d="M18 0h5v600h-5z" />
      {cover ? (
        <>
          <path fill="#28605f" d="M756 0h284v600H575z" />
          <path fill="url(#cx-lines)" opacity=".22" d="M756 0h284v600H575z" />
          <path stroke="#bb863d" strokeWidth="5" d="M744 0L563 600" />
        </>
      ) : (
        <g className="cx-heading">
          <text x="56" y="74" fontSize="54">{DECK.titles[page]}</text>
          <path fill="#bc8d4d" d="M22 103h970v4H22zM22 111h970v1H22z" />
        </g>
      )}
      {children}
    </svg>
  )
}

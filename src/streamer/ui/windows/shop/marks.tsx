// The shop's own drawings: its kettle, the laurels round what people say of the game, the thumb of a review. The shop is known by its name alone (user,
// 2026-12-15: "Real brand names are fine in text. Don't need logos. We can make our own fake logos."). Drawn by Codex, 2026-12-31; the colours are the desk's.
import type { CSSProperties } from 'react'

/** A kettle with a gamepad's buttons, and its steam. */
export function Kettle() {
  return (
    <svg className="sh-kettle" viewBox="-2 -2 46 44" aria-hidden="true">
      <path d="M11 22C11 3 38 3 38 22" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M14 21H34C38 23 41 30 41 37Q41 40 37 40H12Q7 40 7 35Q7 27 14 21ZM16 27V30H13V33H16V36H19V33H22V30H19V27ZM28 33a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0M32 29a1.9 1.9 0 1 0 3.8 0a1.9 1.9 0 1 0-3.8 0"
      />
      <path fill="currentColor" d="M11 36L1 20H8L15 26ZM15 19Q16 16 22 16V14H26V16Q33 16 34 19Z" />
      <path className="steam" fill="currentColor" d="M5 16C-3 10 10 8 5 2C15 9 2 10 5 16Z" />
    </svg>
  )
}

export function Laurel({ right = false }: { right?: boolean }) {
  return (
    <svg className="sh-laurel" viewBox="0 0 15 26" style={right ? { transform: 'scaleX(-1)' } : undefined} aria-hidden="true">
      <path d="M13 25Q-1 17 6 4" fill="none" stroke="currentColor" strokeWidth="1.4" />
      <path
        fill="currentColor"
        d="M6 7Q5 2 10 0Q10 5 6 7M4 13Q0 11 1 6Q5 8 4 13M4 14Q4 9 10 8Q8 14 4 14M6 19Q1 19 0 14Q5 14 6 19M6 19Q5 14 11 13Q10 17 6 19M12 24Q6 26 3 21Q8 20 12 24M12 24Q8 20 12 17Q15 20 12 24"
      />
    </svg>
  )
}

/** Up, or down. */
export function Thumb({ up }: { up: boolean }) {
  return (
    <svg className={`sh-thumb${up ? '' : ' down'}`} viewBox="0 0 62 62" role="img" aria-label={up ? 'Recommended' : 'Not recommended'}>
      <g transform={up ? 'rotate(-8 30 30)' : 'translate(0 62) scale(1 -1) rotate(-8 30 30)'}>
        <path className="deep" d="M19 53V26C31 18 28 4 34 4C42 4 43 15 39 23L52 23Q61 24 58 34L54 49Q52 57 43 57L24 55Z" />
        <path className="face" d="M19 50V25C30 19 30 4 34 4C42 4 42 14 38 22H52C59 22 60 27 58 33L54 47Q52 54 45 54H32Z" />
        <path className="deep" d="M57 33H48L57 35ZM55 41H47L55 43ZM53 48H46L52 50Z" />
        <rect className="deep" x="3" y="25" width="13" height="31" rx="3" />
        <rect className="cuff" x="3" y="24" width="13" height="29" rx="3" />
        <circle cx="9.5" cy="46" r="2.4" fill="#fff" />
      </g>
    </svg>
  )
}

const ICONS = {
  wishlists: 'M10 17L2.8 10C-2 4 5-1 10 4.8C15-1 22 4 17.2 10Z',
  reviews: 'M4 2.5H16Q18.5 2.5 18.5 5V12Q18.5 14.5 16 14.5H9L4 18V14.5Q1.5 14.5 1.5 12V5Q1.5 2.5 4 2.5ZM6 7H14M6 10.5H11',
} as const

export function Sign({ of }: { of: 'wishlists' | 'reviews' | 'playing' }) {
  if (of === 'playing') return <i className="sh-on" aria-hidden="true" />
  return (
    <svg className="sh-sign" viewBox="0 0 20 20" aria-hidden="true">
      <path d={ICONS[of]} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export const sizes = (v: Record<string, string | number>): CSSProperties => v as CSSProperties

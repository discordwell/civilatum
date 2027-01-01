import type { SVGProps } from 'react'

/** The shop's mark, our own: a kettle, and what comes out of it. */
export function Kettle(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 80 78" aria-hidden {...props}>
    <g fill="none" stroke="currentColor" strokeLinecap="round">
      <path d="M27 18C17 10 36 9 29 2M42 18C32 10 51 9 44 2" strokeWidth="4.5"/><path d="M25 43C18 13 68 15 63 46" strokeWidth="7"/>
    </g>
    <path fill="currentColor" fillRule="evenodd" d="M7 34L24 44L26 39H63Q68 47 69 59Q79 58 77 65Q76 72 64 72H27Q14 72 14 59V55L1 37ZM29 35Q31 29 41 29V25H49V29Q58 29 60 35Z"/>
  </svg>
}
export function Heart(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 40 40" aria-hidden {...props}><path fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M20 35L5 21Q-3 11 6 5Q14 1 20 10Q26 1 34 5Q43 11 35 21Z"/></svg>
}
const PETALS = [0, 45, 90, 135, 180, 225, 270, 315]
/** Her picture: daisies. */
export function Daisies(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 100 100" aria-hidden {...props}>
    <rect width="100" height="100" fill="#b6cabe"/>
    <path d="M0 44Q24 25 39 40Q72 17 100 36V100H0Z" fill="#758e5b"/>
    <path d="M0 75L21 49L17 82L43 59L39 91L68 56L64 85L100 55V100H0Z" fill="#385d40"/>
    {[[30, 40, 1], [70, 33, 0.86], [55, 69, 1.1], [17, 74, 0.7]].map(([x, y, k]) => <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
      {PETALS.map((a) => <ellipse key={a} cy="-14" rx="5.5" ry="9" fill="#fff9df" transform={`rotate(${a})`}/>)}
      <circle r="7.5" fill="#ffc744"/>
    </g>)}
  </svg>
}

/** His thumb: a mitten, as nobody else's. Turned over it is the other one. */
export function Thumb(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 64 64" aria-hidden {...props}>
    <rect x="5" y="28" width="13" height="28" rx="3" fill="currentColor" opacity=".7"/>
    <path fill="currentColor" d="M21 29c6-3 9-9 10-19 1-6 11-6 12 3 0 5-1 8-3 12h13c7 0 8 7 4 9 4 2 3 8 0 9 2 3 1 7-2 8 1 5-2 7-6 7H32c-5 0-7-2-11-3Z"/>
  </svg>
}

/** One cricket. */
export function Cricket(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 136 91" aria-hidden {...props}>
    <ellipse cx="66" cy="79" rx="46" ry="4" fill="#daceb9"/>
    <g fill="none" stroke="#66513c" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M55 54L37 35L27 74L15 76M62 57L44 33L54 75L43 78M70 62L72 75L83 77M79 58L91 71L100 73"/>
      <path d="M82 42Q97 20 119 25M80 40Q89 13 108 8" strokeWidth="1.8"/>
    </g>
    <path d="M31 53L41 46Q63 40 80 48L78 62Q52 69 31 53Z" fill="#63573a"/>
    <path d="M31 53Q55 34 74 48L66 56Q49 58 31 53Z" fill="#8a8b4b" stroke="#554c35" strokeWidth="1.8"/>
    <circle cx="80" cy="49" r="12" fill="#59603a" stroke="#4b4934" strokeWidth="2"/>
    <circle cx="85" cy="45" r="4.5" fill="#2c2a27"/><circle cx="86" cy="44" r="1.5" fill="#fff8de"/>
  </svg>
}

/** The arrow he works with. */
export function Pointer(props: SVGProps<SVGSVGElement>) {
  return <svg viewBox="0 0 28 40" aria-hidden {...props}>
    <path d="M3 2v29l7-6 5 12 6-3-5-11h9Z" fill="#fff" stroke="#111" strokeWidth="2.4" strokeLinejoin="round"/>
  </svg>
}

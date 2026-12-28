// The guest's goodbye: a hand that comes up from behind the ledge, waves, and is the last to go. A sticker, as they are.
const HAND = 'M52 74L31 32M52 72L54 20M54 74L78 33M52 84L94 66'

export function Glove() {
  return (
    <svg className="glove" viewBox="-4 -4 120 134" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round" fill="none">
      {(
        [
          ['#fff6df', 40, 40],
          ['#2b1b2c', 29, 34],
          ['#ffffff', 19, 28],
        ] as const
      ).map(([color, finger, palm]) => (
        <g key={color} stroke={color}>
          <path d={HAND} strokeWidth={finger} />
          <circle cx="53" cy="82" r={palm - 5} fill={color} stroke="none" />
        </g>
      ))}
      <path d="M43 62L45 72M59 62L58 72" stroke="#2b1b2c" strokeWidth="4" />
      <path d="M30 112H78" stroke="#fff6df" strokeWidth="40" />
      <path d="M30 112H78" stroke="#2b1b2c" strokeWidth="29" />
      <path d="M30 112H78" stroke="var(--ring)" strokeWidth="19" />
    </svg>
  )
}

import { DeckFrame, type SlideProps } from './DeckFrame'

function Padlock() {
  return (
    <g transform="translate(800 351)" stroke="#333046" strokeLinejoin="round">
      <g transform="translate(0 -8)">
        {Array.from({ length: 8 }, (_, i) => (
          <g key={i} transform={`translate(0 ${i * 48 - 177})`}>
            <rect x="-19" y="-19" width="38" height="53" rx="16" strokeWidth="16" fill="none" />
            <rect x="-19" y="-19" width="38" height="53" rx="16" strokeWidth="8" stroke="#afbfca" fill="none" />
            <rect x="-7" y="-38" width="14" height="37" rx="6" fill="#75889b" strokeWidth="4" />
          </g>
        ))}
      </g>
      <g transform="rotate(12)" className="cx-shadow">
        <path d="M-65 0v-48a65 65 0 0 1 130 0V0" fill="none" strokeWidth="39" />
        <path d="M-65 0v-48a65 65 0 0 1 130 0V0" fill="none" strokeWidth="26" stroke="#97a7b3" />
        <path d="M-73-39v-8a73 73 0 0 1 73-73" fill="none" strokeWidth="7" stroke="#fffcf2" />
        <rect x="-105" y="-12" width="210" height="151" rx="17" fill="#c08226" strokeWidth="7" />
        <rect x="-104" y="-11" width="208" height="131" rx="16" fill="#ffc33f" stroke="none" />
        <path d="M-92 99V2h100" fill="none" stroke="#ffe58a" strokeWidth="9" />
        <path d="M-12 55a23 23 0 1 1 24 0l9 41h-42z" fill="#383345" />
      </g>
    </g>
  )
}

export function NextSlide({ script }: SlideProps) {
  const { day, time } = script.review!
  return (
    <DeckFrame page="next">
      <g className="cx-shadow" stroke="#29314a" strokeWidth="5">
        <rect x="95" y="175" width="866" height="370" rx="13" fill="#cabda2" />
        <rect x="95" y="165" width="866" height="362" rx="13" fill="#fffdfa" />
        <path d="M95 256v-79q0-12 12-12h842q12 0 12 12v79z" fill="#30625f" />
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i} transform={`translate(${146 + i * 95} 200)`}>
            <circle r="13" fill="#21283c" />
            <rect x="-9" y="-60" width="18" height="63" rx="9" fill="#bdcbd3" />
          </g>
        ))}
      </g>
      <text x="139" y="373" fontSize={day.length > 8 ? 76 : 90} fontWeight="820">{day}</text>
      <text x="145" y="474" fontSize="81" fill="#285d60" fontFamily="Georgia, serif" fontStyle="italic">
        at {time}
      </text>
      <Padlock />
    </DeckFrame>
  )
}

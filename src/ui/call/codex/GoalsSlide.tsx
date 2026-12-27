import { DECK } from '../../../content/hr'
import { DeckFrame, type SlideProps } from './DeckFrame'

function ModelEmployee() {
  return (
    <g transform="translate(883 96) rotate(9) scale(.92)" stroke="#422d3b" strokeWidth="4" strokeLinejoin="round">
      <path d="M-131-29h72v81h-72z" fill="#375572" />
      <path d="M-130 7h66v44h-66" fill="#293954" stroke="none" />
      <path d="M-77-24h32v68h-32z" fill="#fff" />
      <circle cx="-94" cy="34" r="5" fill="#ffc456" />
      <path d="M-50-21Q-24-29-22-58C-21-100 30-99 29-57L27-28H83Q107-28 98-6Q110 8 93 17
        Q100 31 82 37Q83 52 62 52H-8L-50 40Z" fill="#eda370" />
      <path d="M98-6H69M93 17H66M82 37H62" stroke="#ae624b" strokeLinecap="round" />
      <path d="M-22-60q-12-27 17-29 16-2 40 11l-8 15-12-10z" fill="#683f32" />
      <path d="M-16-50q6 5 13 0M6-50q6 5 13 0M-4-40q6 7 12-1" fill="none" strokeWidth="3" />
      <path d="M-25-28L4-13 29-28 15 4 3-6-12 5z" fill="#fff" strokeWidth="3" />
      <path d="M4-13l8 8-5 8 7 29-10 10-10-10L1 3l-5-8z" fill="#c54537" strokeWidth="3" />
    </g>
  )
}

function Printer({ passed }: { passed: boolean }) {
  return (
    <g transform="translate(866 94) scale(.93)" stroke="#24324c" strokeWidth="4" strokeLinejoin="round">
      <path d="M-81-36l-10-36H74l11 36z" fill="#566686" />
      <path d="M-65-40l-9-45H58l12 45z" fill="#fff" />
      <rect x="-120" y="-50" width="240" height="100" rx="12" fill="#93a7b0" />
      <path d="M-120-19h240v-20q0-11-12-11h-216q-12 0-12 11z" fill="#c5d2d2" />
      <circle cx="95" cy="-35" r="6" fill="#50cd7c" strokeWidth="2" />
      <rect x="-92" y="-2" width="184" height="38" fill="#28394e" />
      <path d="M-71 8H71q-6 43 16 62H-56Q-74 58-71 8z" fill="#fff" />
      <g stroke={passed ? '#287955' : '#bd3f2c'} strokeWidth="7" strokeLinecap="round" fill="none">
        <path d="M-14 22v6M22 22v6" />
        <path d={passed ? 'M-24 39Q7 70 38 39' : 'M-24 56Q7 26 38 56'} />
      </g>
    </g>
  )
}

export function GoalsSlide({ script, line }: SlideProps) {
  const { passed } = script
  const results = passed !== null
  return (
    <DeckFrame page={results ? 'results' : 'goals'}>
      {results ? <Printer passed={passed} /> : <ModelEmployee />}
      <g fontSize="26" textAnchor="middle" fontWeight="750">
        <text x="691" y="192">{DECK.you}</text>
        {!results && <text x="900" y="192">{DECK.need}</text>}
      </g>
      {script.goals.map(({ ask, kind, met, you, need }, i) => {
        const active = line.at === null || line.at === i
        const split = ask.lastIndexOf(' ', Math.ceil(ask.length / 2) + 3)
        const ink = met ? '#116845' : '#b33021'
        return (
          <g key={kind} transform={`translate(0 ${207 + i * 121})`} opacity={active ? 1 : .45}>
            <path d="M55 0H1000V109H55Z" fill="#fffdf7" stroke="#d9c5a2" strokeWidth="2" />
            <path d="M55 0H66V109H55Z" fill={results ? ink : '#315c63'} />
            <g fontSize="28" fontWeight={line.at === i ? 800 : 640}>
              <text x="89" y="46">{ask.slice(0, split)}</text>
              <text x="89" y="81">{ask.slice(split + 1)}</text>
            </g>
            <g textAnchor="middle" fontWeight="800">
              <rect x="593" width="196" height="109" fill={met ? '#d4ecdf' : '#fae0d7'} />
              <text x="691" y={you === null ? 64 : 73} fill={ink} fontSize={you === null ? 29 : 54}>
                {you === null ? 'No record' : `${you}%`}
              </text>
              {results ? (
                <text x="900" y="66" fill={ink} fontSize="34">{met ? '✓ Met' : '✕ Not met'}</text>
              ) : (
                <>
                  <rect x="800" width="200" height="109" fill="#ffda58" />
                  <text x="900" y="73" fontSize="54" fill="#3d311e">{need}%</text>
                </>
              )}
            </g>
          </g>
        )
      })}
    </DeckFrame>
  )
}

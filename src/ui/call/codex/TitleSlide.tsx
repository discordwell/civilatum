import { DECK } from '../../../content/hr'
import { DeckFrame, type SlideProps } from './DeckFrame'

function Badge({ cut }: { cut: boolean }) {
  return (
    <g transform="translate(662 113) rotate(9 145 195)" stroke="#25304a" strokeWidth="5" strokeLinejoin="round">
      <defs>
        <clipPath id="cx-top-half"><path d="M-10-50h310v195L-10 255Z" /></clipPath>
        <clipPath id="cx-bottom-half"><path d="M-10 255l310-110v260H-10Z" /></clipPath>
        <g id="cx-pass">
          <rect width="290" height="390" rx="20" fill="#fff6df" />
          <rect x="13" y="58" width="264" height="254" rx="4" fill="#ded5c3" stroke="none" />
          <path d="M1 50V21Q1 1 21 1H269Q289 1 289 21V50Z" fill="#365278" />
          <rect x="103" y="17" width="84" height="14" rx="7" fill="#163535" />
          <path d="M126-29h38v54h-38z" fill="#819aaa" />
          <path d="M114-42h62v30h-62z" fill="#c1d0d4" />
          <path d="M121-35h48" stroke="white" strokeWidth="4" />
          <path d="M23 309q5-74 92-83h60q87 9 92 83z" fill="#425a7a" />
          <path d="M96 229l49 80 49-80-49-13z" fill="#fffaf2" />
          <path d="M122 229h46l-14 20 10 60h-38l10-60z" fill="#ca5039" />
          <path d="M136 249h18" />
          <path d="M103 220l27 89-54-42 15-7-15-14zM187 220l-27 89 54-42-15-7 15-14z" fill="#6783a2" />
          <path d="M201 284h34l-7-10z" fill="#fff4dc" strokeWidth="3" />
          <g transform="translate(68 78)">
            <path d="M0 0h154v142H0z" fill="#91d1ee" stroke="white" strokeWidth="10" />
            <circle cx="43" cy="39" r="23" fill="#ffcf43" stroke="none" />
            <path d="M0 110l44-43 29 34 43-66 38 57v50H0z" fill="#427967" stroke="none" />
            <path d="M94 69l22-34 21 31-15-4-7 9-9-10z" fill="white" stroke="none" />
            <path d="M0 118q31 3 68-4t86-23v51H0z" fill="#85ad59" stroke="none" />
            <path d="M-5-5h164v152H-5z" fill="none" strokeWidth="2" strokeDasharray="6 5" />
            {[-5, 159].map(x => [-5, 147].map(y => (
              <rect key={x + '-' + y} x={x - 6} y={y - 6} width="12" height="12" fill="white" strokeWidth="3" />
            )))}
          </g>
          <path d="M26 350H264" strokeWidth="34" strokeDasharray="3 3 7 2 2 4 5 3 2 2 8 5 3 5" />
        </g>
      </defs>
      <path d="M20-190L144-16l64-174" fill="none" strokeWidth="42" />
      <path d="M20-190L144-16l64-174" fill="none" stroke="#638cb1" strokeWidth="31" />
      <g className="cx-shadow">
        {cut ? (
          <>
            <use href="#cx-pass" clipPath="url(#cx-top-half)" />
            <use href="#cx-pass" clipPath="url(#cx-bottom-half)" transform="translate(-29 41) rotate(13 145 280)" />
          </>
        ) : <use href="#cx-pass" />}
      </g>
    </g>
  )
}

export function TitleSlide({ line }: SlideProps) {
  const thanks = line.slide === 'thanks'
  const page = thanks ? 'thanks' : 'title'
  const words = DECK.titles[page].split(' ')
  const first = words.splice(0, thanks ? 2 : 1).join(' ')
  const second = words.join(' ')
  return (
    <DeckFrame page={page}>
      <g className="cx-heading" fontSize={thanks ? 63 : 79}>
        <text x="68" y={thanks ? 213 : 189}>{first}</text>
        <text x="67" y={thanks ? 288 : 276}>{second}</text>
      </g>
      {!thanks && <text x="72" y="343" fontSize="35" fontStyle="italic" fill="#366664">{DECK.subtitle}</text>}
      <path stroke="#b78842" strokeWidth="3" d="M72 399h490" />
      <text x="72" y="467" fontSize="46" fontWeight="760">{DECK.employee}</text>
      <Badge cut={thanks} />
    </DeckFrame>
  )
}

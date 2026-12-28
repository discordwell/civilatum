import { memo } from 'react'
import { out, progress, Wash, type Frame } from './frame'

const ink = '#101e4a'
const tarmac = '#3e5172'

// Chamfered corners, square counters and cuts on the trailing edge.
const cone = `M85 0H23L0 25V100L17 119H82V85H35V34H85Z
  M112 0H171L186 17V97L166 119H108L91 102V22Z M127 32V87H150V32Z
  M194 119V0H230L256 54V0H289V119H254L227 65V119Z
  M298 119V0H384V31H333V45H378L373 72H333V88H384L379 119Z`
const rally = `M0 119V0H76L93 17V60L75 78L98 119H55L38 82H35V119Z M35 30V54H58V30Z
  M96 119L128 0H185L202 119H164L162 99H139L134 119Z M145 72H161L156 27Z
  M207 0H244V85H289L285 119H207Z M296 0H333V85H375V119H296Z
  M347 0H387L402 44L421 0H461L419 79V119H382V78Z`

const Lettering = memo(function Lettering({ id }: { id: string }) {
  return <g transform="skewX(-14) scale(1 1.29)" strokeLinejoin="round" fillRule="evenodd">
    <Wash id={id + 'white'} colors={['#fff', '#fff', '#d6edff']}/>
    <Wash id={id + 'orange'} colors={['#ffbb26', '#ff7c14', '#ff4905']}/>
    <path d="M-116 32H706L674 102H-90L39 83H-122L-19 63H-69L15 47Z" fill={ink}/>
    {[cone, rally].map((word, i) => <g key={i} transform={`translate(${414 * i} 0)`}>
      <path d={word} transform="translate(1 12)" stroke={ink} strokeWidth="24" />
      <path d={word} stroke={ink} strokeWidth="24" fill={ink}/>
      <path d={word} transform="translate(0 9)" fill={i ? '#bd3308' : '#6e97d6'}/>
      <path d={word} fill={`url(#${id}${i ? 'orange' : 'white'})`}/>
    </g>)}
    <path d="M-80 112H70L-116 119ZM-66 72H-7L-75 78ZM356 97L438 96L365 102Z" fill="white"/>
  </g>
})

const ConeField = memo(function ConeField({ id, narrow }: Pick<Frame, 'id' | 'narrow'>) {
  return <>
    <defs>
      <pattern id={id + 'check'} width="46" height="46" patternUnits="userSpaceOnUse">
        <rect width="46" height="46" fill="white"/>
        <path d="M0 0H23V23H0ZM23 23H46V46H23Z" fill={ink}/>
      </pattern>
      <Wash id={id + 'sky'} colors={['#174ce1', '#2897fc', '#a2eaff']}/>
      <Wash id={id + 'road'} colors={['#687c93', tarmac, '#273656']}/>
      <linearGradient id={id + 'vinyl'}>
        <stop stopColor="#ce3104"/><stop offset=".16" stopColor="#ff6407"/>
        <stop offset=".38" stopColor="#ff9223"/><stop offset=".63" stopColor="#ff5300"/>
        <stop offset="1" stopColor="#b72704"/>
      </linearGradient>
      <g id={id + 'cone'}>
        <path d="M-51 -16L-25 -26H30L51 -15V3L-22 8L-52 3Z" fill="#142142"/>
        <path d="M-51 -16L-24 -29H25L51 -15L-24 -9Z" fill="#435371"/>
        <path d="M-36 -19L-8 -117Q0 -122 8 -117L36 -19Q10 -6 -36 -19Z" fill={`url(#${id}vinyl)`}/>
        <path fill="white" d="M-14 -95Q0 -92 14 -95L18 -79Q0 -75 -18 -79ZM-23 -63Q0 -58 23 -63L28 -45
          Q0 -39 -28 -45Z"/>
        <path d="M7 -112L34 -19L16 -15Z" fill="#a32e0d" opacity=".27"/>
        <path fill="#fff" opacity=".45" d="M-6 -114L-17 -29L-22 -29Z"/>
        <ellipse cy="-117" rx="7" ry="2" fill="#7f220a"/>
      </g>
    </defs>
    <path fill="#174ce1" d="M-900 8H2000V-700H-900Z"/>
    <path d="M-900 0H2000V350H-900Z" fill={`url(#${id}sky)`}/>
    <path fill="white" opacity=".83" d="M-80 40L500 160L-70 91ZM-90 177L580 279L7 224L199 263L-70 247Z
      M1191 90L891 209L1110 153L894 245L1200 162Z"/>
    <path d="M-400 164L326 336V344H-400ZM1470 177L725 336V344H1470Z" fill="#3d76c4"/>
    <path d="M-100 250L326 342M-100 269L337 348M740 345L1260 244M747 329L1260 221"
      stroke="white" strokeWidth="8" fill="none"/>
    <path d="M-900 339H2000V700H-900Z" fill={`url(#${id}road)`}/>
    <path d="M-900 699H2000V1300H-900Z" fill="#273656"/>
    <g transform={narrow ? 'translate(533 350) scale(.73)' : 'translate(531 373) scale(.94)'}>
      <path d="M-266 2V-107H266V2" stroke={ink} strokeWidth="21" fill="none"/>
      <rect x="-293" y="-113" width="586" height="46" fill={`url(#${id}check)`}/>
      <rect x="-91" y="-124" width="182" height="69" rx="9" fill={ink}/>
      {[-54, 0, 54].map(x => <circle key={x} cx={x} cy="-87" r="18" fill="#46ff91" stroke="#178071" strokeWidth="5"/>)}
    </g>
    <path d="M461 339L-23 754H-200ZM600 339L1100 754H1247Z" fill="#ffce28"/>
    <path d="M178 665Q235 448 546 351M294 665Q316 433 556 351" stroke="#24375a" opacity=".6"
      strokeWidth="18" fill="none"/>
    <path d="M-900 337H2000V343H-900Z" fill="#6383a2"/>
    {[0, 1, 2].map(row => <g key={row} transform={`translate(533 ${[378, 394, 414][row]})`}>
      <rect x="-1000" width="2000" height={17 + 4 * row} fill="white"/>
      {Array.from({ length: 14 }, (_, i) => {
        const x = 2 * (i - 7) + row % 2
        const w = 43 + 8 * row
        return <path key={i} d={`M${x * w} 0h${w}l${(x + 1) * 8} ${16 + 4 * row}h-${w + 8}Z`} fill={ink}/>
      })}
    </g>)}
    {[-1, 1].map(sign => <g key={sign} transform={`translate(533 0) scale(${sign} 1)`}>
      {[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => {
        const s = 0.24 + 0.026 * i * i
        return <g key={i} transform={`translate(${(narrow ? 77 : 138) + s * (narrow ? 89 : 183)} ${319 + s * 138})`}>
          <path d="M-30 0L240 -5V8H-40Z" transform={`scale(${s})`} fill="#223354"/>
          {[3, 2, 1, 0].map(j => <use href={`#${id}cone`} key={j}
            transform={`translate(${j * 98 * s} ${(j % 2) * -19 * s}) scale(${s})`}/>)}
        </g>
      })}
    </g>)}
  </>
})

export function ConeRally({ at, id, narrow }: Frame) {
  const run = progress(at, 0.21, 4.6)
  const turn = Math.cos(21 * run)
  const x = (narrow ? 330 : 111) + run * (narrow ? 270 : 670)
  return <>
    <ConeField id={id} narrow={narrow}/>
    <g transform={`translate(${(narrow ? 322 : 114) + 1270 * (out(progress(at, 0, 0.29)) - 1)} ${narrow ? 124 : 82})
      rotate(-3) scale(${narrow ? '.49 .7' : '1 .94'})`}>
      <Lettering id={id}/>
    </g>
    <g transform={`translate(${x} ${526 + 9 * turn}) scale(${narrow ? 1 : 1.35})`}>
      <ellipse rx="109" ry="13" fill="#15223b"/>
      <g transform={`rotate(${12 * turn} 0 -42)`}>
        <use href={`#${id}cone`} transform="translate(63 -48) rotate(-106)"/>
        <path d="M46 -94L74 -102L92 -15L66 0Z" fill="#111931"/>
        <path d="M51 -89L71 -96L86 -18L69 -9Z" fill="#475778"/>
        <ellipse cx="68" cy="-55" rx="6" ry={18 + 8 * turn} fill="#f85d14" transform="rotate(-13 68 -55)"/>
      </g>
    </g>
  </>
}

import { memo } from 'react'
import { big, cheese } from './cut'
import { pop, progress, Wash } from './frame'

export { LETTERS } from './cut'

const crust = '#50182a'
const milk = '#fffbe3'

const positions = [[0, 0, -4], [112, -4, 0], [225, -4, 2], [319, -2, 1], [411, 2, -3], [517, -3, 4]]

function Pits() {
  return <g>
    {[[29, 39, 8], [21, 54, 4], [94, 101, 5], [131, 67, 7], [188, 26, 9], [180, 39, 4], [241, 109, 9],
      [258, 116, 4], [289, 17, 6], [354, 13, 6], [383, 105, 9], [433, 31, 6], [476, 84, 7], [547, 58, 6],
      [563, 17, 9], [579, 13, 4], [532, 111, 8]].map(([x, y, r]) => <g key={x}>
      <circle cx={x} cy={y + 2} r={r} fill="#fff16b"/>
      <circle cx={x} cy={y} r={r} fill="#ed800e"/>
      <circle cx={x} cy={y - r * .21} r={r * .75} fill="#d55810"/>
    </g>)}
  </g>
}

const Big = () => <path d={big} transform="translate(107 -4) scale(1.36 1.16)"/>
const Cheese = () => <g transform="translate(0 158)">
  {cheese.map((d, i) => {
    const [x, y, r] = positions[i]
    return <path key={i} d={d} transform={`translate(${x} ${y}) rotate(${r})`}/>
  })}
</g>
const Washes = ({ id }: { id: string }) => <>
  <Wash id={id + 'top'} colors={['#ffffff', '#fffdee', '#ffe5ab']}/>
  <Wash id={id + 'bottom'} colors={['#fff672', '#ffd529', '#ffb313', '#ff8a14']}/>
</>
/** The milk edge and the deep side under the letters of `href`. */
const Under = ({ href }: { href: string }) => <>
  <use href={href} stroke="#176d9a" strokeWidth="42" transform="translate(-4 32)"/>
  <use href={href} stroke={milk} strokeWidth="44" transform="translate(-4 25)"/>
  <use href={href} stroke={milk} strokeWidth="44"/>
  <use href={href} stroke={crust} strokeWidth="31" transform="translate(-4 24)"/>
  <use href={href} stroke="#c53617" strokeWidth="14" transform="translate(-4 24)"/>
  <use href={href} stroke="#fa6217" strokeWidth="16" transform="translate(-2 15)"/>
</>
const Holes = () => <g transform="translate(0 158)">
  <Pits/>
  <path fill="none" stroke={milk} strokeLinecap="round" strokeWidth="6"
    d="M48 9Q61 3 79 9M121 31V11L139 10M236 26V9H261M329 26V8H341M456 10Q466 7 484 14M526 20V7L541 9"/>
  <path fill={milk} d="M42 15l4 4 -4 4 -4 -4ZM142 8h7v5h-7ZM368 6h16v5h-16ZM526 30l4 4 -4 4 -4 -4Z"/>
</g>

/** Its two lines apart, for a title on which BIG stands on CHEESE (roll/title.tsx). Between `under` and `face` lies the other line. */
export const Line = memo(function Line({ id, line, part }: { id: string; line: 'big' | 'cheese'; part?: 'under' | 'face' }) {
  const href = `#${id}line`
  return <g strokeLinejoin="round" fillRule="evenodd">
    <defs>
      <Washes id={id}/>
      <g id={id + 'line'}>{line === 'big' ? <Big/> : <Cheese/>}</g>
    </defs>
    {part !== 'face' && <Under href={href}/>}
    {part !== 'under' && <>
      <use href={href} stroke={crust} strokeWidth="26"/>
      <use href={href} fill={`url(#${id}${line === 'big' ? 'top' : 'bottom'})`}/>
      {line === 'cheese' && <Holes/>}
    </>}
  </g>
})

const Words = memo(function Words({ id, beta }: { id: string; beta: boolean }) {
  return <g strokeLinejoin="round" fillRule="evenodd">
    <defs>
      <Washes id={id}/>
      <g id={id + 'big'}><Big/></g>
      <g id={id + 'cheese'}><Cheese/></g>
      <g id={id + 'both'}>
        <use href={`#${id}big`}/><use href={`#${id}cheese`}/>
      </g>
    </defs>
    {beta ? <use href={`#${id}both`} stroke="#193858" strokeWidth="24" transform="translate(0 8)"/> :
      <Under href={`#${id}both`}/>}
    <use href={`#${id}both`} stroke={beta ? '#193858' : crust} strokeWidth={beta ? 16 : 26}/>
    <use href={`#${id}big`} fill={beta ? milk : `url(#${id}top)`}/>
    <use href={`#${id}cheese`} stroke={beta ? '#193858' : crust} strokeWidth={beta ? 14 : 20}/>
    <use href={`#${id}cheese`} fill={beta ? '#ffd634' : `url(#${id}bottom)`}/>
    {!beta && <Holes/>}
  </g>
})

export function Badge({ beta }: { beta: boolean }) {
  return beta ?
    <g transform="rotate(13)">
      <rect x="-102" y="-37" width="204" height="80" rx="8" fill="#1d4265"/>
      <rect x="-102" y="-44" width="204" height="80" rx="8" fill="#ed2341" stroke="white" strokeWidth="7"/>
      <text textAnchor="middle" fontFamily="'Archivo Variable', sans-serif" fontWeight="950" fontSize="59"
        y="16" fill="white">BETA</text>
      <path d="M105 10L73 39V7Z" fill="#ffb591"/>
    </g> :
    <g strokeLinejoin="round">
      <path d="M-135 -29L-102 7L-140 42H136L106 9L142 -29Z" stroke={crust} strokeWidth="12" fill="#e31338"/>
      <path d="M-98 -40Q0 -28 95 -40L89 40Q0 51 -93 40Z" fill="#ff3342" stroke={crust} strokeWidth="8"/>
      <path d="M-88 -31Q0 -21 85 -31" stroke="#ff8970" strokeWidth="5" fill="none"/>
      <path fill={milk} fillRule="evenodd" d="M-52 -8L-34 -19H-21V27H-38V-1L-49 6ZM-14 13H1V27H-14Z
        M6 4C6 -29 54 -29 54 4C54 38 6 38 6 4ZM23 4C23 19 37 19 37 4C37 -11 23 -11 23 4Z"/>
      <path d="M-68 -9L-65 0L-55 2L-65 6L-68 15L-72 6L-81 2L-72 0Z
        M70 -9L73 0L83 2L73 6L70 15L66 6L57 2L66 0Z" fill="#ffe14d"/>
    </g>
}

/** `plain`: no number under it; the finished game has none. */
export function Logo({ id, at, beta, narrow, plain = false }: { id: string; at: number; beta: boolean; narrow: boolean; plain?: boolean }) {
  const s = pop(progress(at, 0.03, .32))
  const stamp = progress(at, .26, .21)
  const badge = narrow ? '408 347' : beta ? '323 354' : '300 359'
  return <>
    <g transform={`translate(300 150) scale(${s}) translate(-300 -150)`}>
      <Words beta={beta} id={id}/>
    </g>
    {!plain && <g transform={`translate(${badge}) scale(${1 + (1 - stamp) ** 2 * 3})`} opacity={stamp}>
      <Badge beta={beta}/>
    </g>}
  </>
}

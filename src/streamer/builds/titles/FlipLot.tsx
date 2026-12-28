import { memo } from 'react'
import { out, progress, Wash, type Frame } from './frame'

const plum = '#260f40'
const purple = '#562061'
const lemon = '#fff490'
const letters = [
  'M-7 -9L92 0L86 34L34 31V54L78 57L71 89L36 86L38 137L4 147Z',
  'M0 0L43 -7L38 98L78 94L84 131L-5 142Z',
  'M-3 3L43 -2L40 132L5 140Z',
  'M0 0Q104 -23 93 48Q89 95 38 97L40 135L2 142ZM37 29V66Q58 63 57 44Q58 28 37 29Z',
  'M-6 -9H40V102L79 93L89 132L3 138Z',
  'M-3 69Q-4 -4 49 -4Q102 -4 99 68Q100 139 46 139Q-5 142 -3 69ZM36 66Q35 104 47 104Q61 104 60 67'
    + 'Q60 30 49 30Q37 29 36 66Z',
  'M-7 4L103 -11L101 32L65 36L70 143L25 136L28 39L-4 43Z',
]
const layout = [[0, 1, -6], [93, -3, 1], [183, 1, -4], [246, -6, 1], [385, 1, -4], [473, -3, 2], [580, 1, 4]]

const Lot = memo(function Lot({ id }: { id: string }) {
  return <>
    <Wash id={id} colors={['#3b188b', '#b83091', '#ff5661', '#ff913e', '#ffe171']}/>
    <Wash id={id + 'sun'} colors={['#ffffd8', '#ffef78', '#ffad34']}/>
    <Wash id={id + 'type'} colors={['#fffedb', '#ffeb69', '#ffbf29', '#ff8042']}/>
    <path fill="#3b188b" d="M-900 5H2000V-900H-900Z"/>
    <path d="M-900 0H2000V439H-900Z" fill={`url(#${id})`}/>
    <circle cx="566" cy="336" r="298" fill="#ffad62" opacity=".22"/>
    <circle cx="566" cy="336" r="268" fill={`url(#${id}sun)`}/>
    <path fill="#ff8050" d="M262 210h605v3H262ZM254 233h629v6H254ZM283 261h557v8H283ZM286 293h554v11H286Z"/>
    <path fill="#ffb866" d="M-60 186L262 212L14 204L65 213L-60 209ZM1150 132L881 157L934 143L733 168L1200 142Z"/>
    <path fill="#ff89a5" d="M-60 78L245 150L75 116L235 162L-70 91ZM1100 76L927 119L1172 73Z"/>
    <path fill="#d54467" d="M-500 396L42 303L121 358L315 335L598 430L849 363L915 370L1100 290L1800 419V456H-500Z"/>
    <path fill={purple} d="M-400 355L254 391L532 432L744 412L832 383H863V357H907V332H930V389L1200 332V474H-400Z"/>
    {[[36, 425, 1.35], [139, 429, .83], [808, 449, -.8], [984, 428, -1.37], [1049, 400, -.7]].map(([x, y, s]) =>
      <g key={x} transform={`translate(${x} ${y}) scale(${s} ${Math.abs(s)})`} fill={plum}>
        <path d="M-9 0Q19 -93 -6 -146Q25 -95 4 0Z"/>
        <path d="M-5 -137Q-12 -169 -59 -146Q-19 -149 -5 -137Q-56 -146 -46 -98Q-36 -126 -6 -134
          Q-29 -119 -16 -92Q-13 -123 -1 -133Q43 -132 49 -99Q62 -136 4 -139Q26 -154 59 -140Q30 -175 -2 -142
          Q7 -172 35 -175Q-4 -186 -5 -143Q-12 -183 -37 -171Q-18 -167 -5 -137Z"/>
      </g>)}
    <path fill={plum} d="M-900 429H2000V1200H-900Z"/>
    <path d="M-600 436H1750M-300 448H1520M-300 467H1520M-300 503H1520M-300 572H1520" stroke="#a23578"
      strokeWidth="3"/>
    {Array.from({ length: 17 }, (_, i) =>
      <path key={i} d={`M${533 + 58 * (i-8)} 430l${460 * (i-8)} 450`} stroke="#9f337b" strokeWidth="4"/>)}
    {[1, -1].map(s => <g key={s} transform={`translate(${s > 0 ? 0 : 1066} 18) scale(${s} 1)`}>
      <path fill={plum} d="M-100 555L205 412V555Z"/>
      <path d="M-100 550L205 405V557H-100Z" fill="none" stroke="#fc4b59" strokeWidth="9"/>
      <path d="M-100 550L205 405" stroke="#ffda60" strokeWidth="10" strokeDasharray="21 14"/>
    </g>)}
  </>
})

const Coupe = memo(function Coupe() {
  return <>
    <path fill="#fa5826" stroke={plum} strokeWidth="9"
      d="M-205 15L-213 -29L-93 -51L-28 -94H76L145 -51L205 -49L197 15Z"/>
    <path d="M-206 0L202 -20L198 15H-207Z" fill="#ba153e"/>
    <path fill={plum} d="M-79 -50L-22 -86H73L130 -49ZM148 -58L168 -82H191L186 -57Z"/>
    <path d="M-59 -53L-20 -81H36L-2 -53ZM39 -54L65 -81L109 -54Z" fill="#78327b"/>
    <path d="M-212 -25L-173 -30L-181 -15H-210ZM0 -39L-43 -15H-4L-34 5L55 -25H12L48 -39Z" fill={lemon}/>
    <path d="M-209 -33L-89 -52H144M-25 -92H77" stroke="#ffac39" strokeWidth="5" fill="none"/>
    <path d="M127 -83H214M-219 17H202" stroke={plum} strokeWidth="11"/>
    <path d="M190 -38H204V-20H186Z" fill="#faef89"/>
  </>
})

function Flip({ at }: { at: number }) {
  const u = out(progress(at, 0, 0.24))
  return <g transform={`translate(${-760 * (1-u)} ${70 * (1-u) + Math.sin(at * 3) * 6}) rotate(${-12 + 180 * u})`}>
    <Coupe/>
    {[-136, 132].map(x => <g key={x} transform={`translate(${x} 9) rotate(${at * 280})`}>
      <circle r="46" fill={plum}/>
      <circle r="26" fill="#ffc252" stroke="#933677" strokeWidth="4"/>
      <path d="M-22 0H22M0 -22V22" stroke={plum} strokeWidth="10"/>
      <circle r="8" fill="#ffe49a"/>
    </g>)}
  </g>
}

export function FlipLot({ at, id, narrow }: Frame) {
  return <>
    <Lot id={id}/>
    <g transform={narrow ? 'translate(528 146) scale(.76)' : 'translate(530 123)'}>
      <path fill={lemon} d="M-396 119Q-283 51 -190 33Q-310 75 -396 119ZM-499 167Q-300 30 -165 31
        Q-345 76 -499 167ZM224 -76L363 -113L234 -61ZM250 -46L320 -55L248 -35Z"/>
      <path fill="#fffcea" d="M-310 110l26 -17 -11 12ZM-306 83l-58 10 45 -16ZM-258 91l-21 14 9 -15Z
        M-330 139l43 -22 -34 22ZM-265 63l-33 -3 29 -3ZM263 -20l70 -22 -53 22Z"/>
      <Flip at={at}/>
    </g>
    <g transform={narrow ? 'translate(292 300) rotate(-5) scale(.52 .88)' : 'translate(93 325) rotate(-5)'}>
      {letters.map((d, i) => {
        const [x, y, r] = layout[i]
        const land = 0.26 + 0.031 * i
        const drop = progress(at, land - 0.16, 0.16)
        const bounce = Math.sin(Math.PI * progress(at, land, 0.12))
        return <g key={i} transform={`translate(${x} ${y - 560 * (1 - drop ** 2) - 12 * bounce})
          rotate(${r + 55 * (1 - drop)})`} strokeLinejoin="round" fillRule="evenodd">
          <path d={d} stroke={plum} strokeWidth="32" transform="translate(-7 29)"/>
          <path d={d} stroke="#ed1957" strokeWidth="14" transform="translate(-6 22)"/>
          <path d={d} stroke={plum} strokeWidth="22"/>
          <path d={d} fill={`url(#${id}type)`} stroke={lemon} strokeWidth="3"/>
        </g>
      })}
    </g>
  </>
}

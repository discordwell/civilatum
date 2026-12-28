import { memo } from 'react'
import { out, progress, Wash, type Frame } from './frame'

const night = '#201934'
const milk = '#fff5d8'
const gold = '#ffbd37'

const Storm = memo(function Storm({ id }: { id: string }) {
  return <>
    <Wash id={id} colors={['#211931', '#534169', '#c45962', '#ffad50']}/>
    <linearGradient id={id + 'beam'}>
      <stop stopColor="#fffecd"/><stop offset="1" stopColor="#fffecd" stopOpacity="0"/>
    </linearGradient>
    <path fill={night} d="M-900 -900H2000V1200H-900Z"/>
    <path fill={`url(#${id})`} d="M-900 0H2000V461H-900Z"/>
    <circle cx="900" cy="389" r="99" fill="#ffda78"/>
    <path fill="#fffaae" d="M782 404a118 118 0 0 1 236 0Z"/>
    <path fill="#ff9859" d="M646 368L1105 358L1013 365L1209 364L633 374ZM673 389L1181 383L1190 393H692Z"/>
    <path fill="#4c395e" d="M-700 354H-40Q31 281 118 299Q151 250 247 265Q335 187 528 247Q654 179 749 201
      Q865 115 971 175Q1109 129 1200 177H2000V0H-700Z"/>
    <path fill="#362746" d="M-600 320L5 294Q47 233 122 256Q167 186 271 204Q340 139 520 144L779 104
      Q812 86 907 108Q959 50 1114 87L1720 94V0H-600Z"/>
    <path fill={night} d="M-750 143Q-20 276 207 171L574 79Q805 96 881 39Q1003 81 1145 15H1900V0H-750Z"/>
    <path fill="#ffc2c0" d="M194 198L95 330L132 322L20 453L171 292L136 300L266 189Z"/>
    <path fill="white" d="M191 207L106 324L146 312L61 403L160 300L128 306L220 208Z"/>
    <path fill="#ab4553" d="M-600 375H-25L15 395L142 367L183 406L263 386L731 420L905 394L962 404L1042 372
      L1500 334V461H-600Z"/>
    <g stroke={night} fill="none" strokeWidth="4">
      {[28, 176, 272, 335].map((x, i) => <path key={x}
        transform={`translate(${x} 454) scale(${1.4 - i * 0.29}) rotate(10)`}
        d="M0 0V-102M-25 -87H26M-13 -94V-86M18 -94V-86"/>)}
      <path d="M30 334Q107 409 189 361Q238 410 286 385Q306 407 342 406M41 334Q104 420 188 367" strokeWidth="2"/>
    </g>
    <path fill={night} d="M-800 404H90L255 431L509 421L799 437L915 426L979 420L1040 392H1700V813H-800Z"/>
    <path d="M-800 464L933 438L1700 436L1700 588L-800 677Z" fill="#453750"/>
    <path d="M-700 513L1076 451L-700 492ZM-477 597L291 540L419 546L-423 626ZM551 531L1020 497L1086 496L679 536Z"
      fill={gold}/>
    <path fill="#f09065" d="M-500 472L942 444L-500 483ZM-321 626L1694 471L407 600H-321Z"/>
    <pattern id={id + 'rain'} patternUnits="userSpaceOnUse" width="199" height="135">
      <path stroke="#efc1e9" strokeWidth="2" d="M49 3L9 72M180 34L122 119M104 47L70 100M41 103L26 128"/>
    </pattern>
    <path fill={`url(#${id}rain)`} d="M-400 0H743L560 431H-400Z" opacity=".24"/>
  </>
})

const Sign = memo(function Sign({ id }: { id: string }) {
  return <>
    <Wash id={id + 'sign'} colors={['#168272', '#06524c']}/>
    <rect y="9" width="745" height="174" rx="16" fill={night} stroke={night} strokeWidth="15"/>
    <rect width="745" height="174" rx="16" fill={`url(#${id}sign)`} stroke={milk} strokeWidth="7"/>
    <g fill={milk}>
      <text x="36" y="131" fontWeight="800" fontFamily="'Archivo Variable', sans-serif" fontSize="129"
        textLength="517" lengthAdjust="spacingAndGlyphs">LAST EXIT</text>
      <path d="M593 121L665 48H618V25H712V118H688V69L616 141Z"/>
    </g>
    <path fill="#fff" opacity=".066" d="M33 0H412L251 174H22Q0 174 0 156V28ZM440 0H516L359 174H281Z"/>
    {[17, 728].map(x => <g key={x} fill="#d4d8bf" stroke="#053b43" strokeWidth="3">
      <circle cx={x} cy="19" r="5"/><circle cx={x} cy="156" r="5"/>
    </g>)}
  </>
})

function Suitcase({ color }: { color: string }) {
  return <g stroke={night} strokeWidth="5">
    <path d="M-16 -24V-38H16V-24" fill="none"/>
    <rect x="-46" y="-27" width="92" height="55" rx="8" fill={color}/>
    <path d="M-30 -25V26M28 -25V26" strokeWidth="9"/>
    <path d="M-22 -18H16" stroke={milk} strokeWidth="4"/>
    <path d="M-42 21H39" opacity=".23" strokeWidth="9"/>
  </g>
}

const Wagon = memo(function Wagon({ id }: { id: string }) {
  return <>
    <path fill="#3d2039" d="M-287 2L-235 -14L246 -30L264 -5Z"/>
    <path fill={night} d="M-264 -33L-256 -146L-199 -167L73 -176L137 -106L230 -101L248 -23L86 -6Z"/>
    <g transform="translate(-27 -190) rotate(-3)">
      <g transform="translate(-59 -11) rotate(-3)"><Suitcase color="#45b3b2"/></g>
      <g transform="translate(41 -9) rotate(6)"><Suitcase color="#ef6945"/></g>
      <g transform="translate(-33 -50) rotate(-13) scale(.8)"><Suitcase color="#ec9632"/></g>
      <g transform="translate(49 -64) rotate(9)">
        <path d="M-29 -33H29L36 30H-35Z" stroke={night} strokeWidth="5" fill="#d49558"/>
        <path d="M-4 -31H10V-9H-4Z" fill="#ffe799"/>
      </g>
      <path d="M-106 -11L-72 -32L-10 35H-138Z" fill="#4d778d" stroke={night} strokeWidth="5"/>
      <path d="M-153 -55L-108 -2M-169 -44L-142 -66" stroke={night} strokeWidth="7"/>
      <path d="M-127 -4L-90 -37L-49 -25L-120 31Z" fill={gold} stroke={night} strokeWidth="6"/>
      <path d="M-77 24L4 -93L72 19M-12 -81L-29 17" stroke={night} strokeWidth="8" fill="none"/>
      <path d="M-175 16H107" stroke={night} strokeWidth="12"/>
    </g>
    <path d="M-255 -111L-242 -152L63 -167L126 -106L229 -97L236 -32L81 -19L-257 -41Z" fill="#eb3a31"/>
    <path d="M-242 -101L-236 -140L-116 -148L-120 -105ZM-103 -150L-24 -154L-22 -104H-104Z
      M-9 -155L57 -159L109 -107L-7 -105Z" fill={night}/>
    <path d="M1 -154L52 -156L98 -111H1Z" fill="#dd6052"/>
    <path d="M-93 -144L-32 -148L-33 -110L-92 -109Z" fill="#855271"/>
    <path d="M20 -110V-140L43 -143L62 -111Z" fill="#ffab57"/>
    {[-191, -151, -72, 26].map((x, i) => <g key={x} transform={`translate(${x} ${i === 1 ? -112 : -123})`}>
      <circle r={i === 1 ? 15 : 20} fill={night}/>
      <path d="M-13 29V-1L11 -4L18 29Z" fill={night}/>
      {[3, 12].map(a => <ellipse key={a} cx={a} cy="-3" rx="3" ry="5" fill={milk}/>)}
    </g>)}
    <path d="M-257 -103L114 -106L107 -26L-260 -41Z" fill="#d22b33"/>
    <path d="M-255 -79L89 -81V-50L-255 -60Z" fill="#811f33"/>
    <path d="M-249 -97H66M-254 -71L71 -65M-230 -154L61 -166L127 -103L228 -97" fill="none"
      stroke="#ffb05c" strokeWidth="6"/>
    <path d="M-109 -89h19M-12 -89H7" stroke={night} strokeWidth="6"/>
    <path fill={night} d="M95 -83H229V-53L95 -45Z"/>
    <path d="M-257 -82H-322L-257 -72ZM-258 -65L-392 -53L-258 -58Z" fill="#ff755c"/>
    <path d="M-261 -42L91 -25L248 -37" fill="none" stroke={night} strokeWidth="16"/>
    <path d="M91 -30L251 -42" stroke="#ebc8a5" strokeWidth="8"/>
    {[-179, 43, 190].map((x, i) => <g key={x} transform={`translate(${x} ${[-33, -24, -29][i]})`}>
      <ellipse rx="36" ry="41" fill={night}/>
      {i !== 2 && <ellipse rx="17" ry="22" fill="#d7c1b0"/>}
      <ellipse rx="9" ry="13" fill={night}/>
    </g>)}
    <path d="M112 -86L498 -158V-19L112 -53Z" fill={`url(#${id}beam)`} opacity=".65"/>
    <path fill={milk} d="M97 -80H132V-55L97 -52ZM209 -80H234V-57H209Z"/>
  </>
})

export function LastExit({ at, id, narrow }: Frame) {
  const slide = out(progress(at, 0, 0.32))
  const car = narrow ? `translate(${490 - 533 * (1 - slide)} 504) scale(.69)`
    : `translate(${494 - 851 * (1 - slide)} 526)`
  const tip = progress(at, 1.44, 1.27)
  const bounce = Math.sin(Math.PI * progress(at, 2.71, .43))
  const height = -235 + 216 * tip ** 2 - 66 * Math.sin(tip * Math.PI) - 73 * bounce
  const loose = (narrow ? 161 : 347) * tip + 434 * progress(at, 2.71, 1)
  return <>
    <g transform={narrow ? 'translate(294 0) scale(.48 1)' : undefined}><Storm id={id}/></g>
    <g transform={`${car} rotate(-4)`}>
      <ellipse cx="-21" cy="10" rx="302" ry="21" fill={night}/>
      <g transform={`translate(0 ${Math.sin(at * 24) * 2})`}><Wagon id={id}/></g>
      <g transform={`translate(${-134 - loose * .86} ${height})
        rotate(${-11 + Math.sin(at * 7) * 4 - 290 * tip - loose * .45})`}>
        <Suitcase color={gold}/>
      </g>
    </g>
    <g transform={narrow ? 'translate(296 75) scale(.61 .82)' : 'translate(74 55) rotate(-2)'}>
      <g transform={`translate(0 ${-436 * (1 - out(progress(at, 0.06, 0.27)))})`}>
        <path d="M-4 83H-500M-4 133H-500M740 82H790V631M740 133H790" stroke={night} fill="none" strokeWidth="29"/>
        <path d="M-4 83H-500M740 82H790V631" stroke="#70566a" fill="none" strokeWidth="8"/>
        <Sign id={id}/>
      </g>
    </g>
  </>
}

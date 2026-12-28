import { memo } from 'react'
import { Logo } from './Logo'
import { Rider } from './Rider'
import { progress, Wash, type Frame } from './frame'

interface Props extends Frame {
  beta: boolean
}

function Heap({ beta, narrow }: { beta: boolean; narrow: boolean }) {
  // The discarded car, one last cone, the top of the Heap.
  const place = narrow ? 'translate(624 493) scale(.6)'
    : beta ? 'translate(926 422) scale(.72)' : 'translate(122 565) scale(.67)'
  return <g transform={place}>
    {([
      [-164, 100, -9, '#f58b68'], [-56, 57, 11, '#fce15e'], [-163, 26, -6, '#6cc9ed'],
      [39, 10, 5, '#faa14d'], [-75, -8, 3, '#7696ee'],
    ] as const).map(([x, y, r, fill], i) =>
      <g key={i} transform={`translate(${x} ${y}) rotate(${r})`} fill={fill}>
        <rect x="16" y="-8" width="36" height="13" rx="3"/>
        <rect x="72" y="-8" width="36" height="13" rx="3"/>
        <rect width="128" height="49" rx="5"/>
        <path d="M100 0H128V49H100Z" fill="#3760a8" opacity=".32"/>
        <path d="M4 2H98" stroke="white" strokeWidth="4" opacity=".55"/>
      </g>)}
    <g transform="translate(-66 -12) rotate(-18)">
      <path fill="#f95d57" d="M-32 -4V-27H-13L-2 -53H58L74 -29H87V-4Z"/>
      <path fill="#6db7e0" d="M-6 -28L3 -48H20V-28ZM26 -28V-48H53L64 -28Z"/>
      <path d="M-29 -19H84" stroke="#ffdb75" strokeWidth="4"/>
      <circle r="11" fill="#5269a1"/><circle r="5" fill="white"/>
      <circle cx="65" r="11" fill="#5269a1"/><circle cx="65" r="5" fill="white"/>
    </g>
    <g transform="translate(70 9) rotate(11)">
      <path d="M-28 -3H28L7 -62H-7Z" fill="#ff8043"/>
      <path d="M-16 -35H16L20 -23H-20Z" fill="#fffbdc"/>
      <path d="M-32 0H32" stroke="#4066a1" strokeWidth="9"/>
    </g>
    <path d="M-3 -63L63 -54" stroke="#4564a8" strokeWidth="18"/>
    <path d="M36 -64V-145" stroke="#447ba1" strokeWidth="5"/>
    <path d="M38 -140C66 -154 73 -129 114 -140L112 -101C79 -90 66 -116 38 -102Z" fill="#16c977"/>
    <circle cx="36" cy="-146" r="6" fill="#ffe970"/>
  </g>
}

function Track({ narrow }: { narrow: boolean }) {
  return <g transform={narrow ? 'translate(300 48) scale(.57 1)' : undefined}>
    <path d="M-2400 477Q821 591 1766 291L2800 168V1400H-2400Z" fill="#1360a2"/>
    <path d="M-800 501Q870 553 1380 370L1950 377V392Q1000 600 259 585H-900Z" fill="#7590ad"/>
    <path d="M-1500 435C-100 448 750 517 1459 360L1700 363Q802 639 -300 554L-1500 567Z" fill="#d6e1e7"/>
    <ellipse cx="221" cy="530" rx="121" ry="11" fill="#7993bc"/>
    {[0, 1, 2].map(i => <path key={i} transform={`translate(${456 + i * 100} ${531 - i * 4})`}
      d="M-47 -25L3 -27L46 -6L-1 22L-52 24L-10 -2Z" fill="#2577c4"/>)}
    {[-114, -22, 58, 339, 831, 921, 1010].map(x => <g key={x} transform={`translate(${x} ${512 - x * x / 16000})`}>
      <rect width="65" height="14" fill="#95abca"/>
      <ellipse cx="32" cy="13" rx="33" ry="9" fill="#95abca"/>
      <ellipse cx="32" rx="33" ry="10" fill="white"/>
    </g>)}
  </g>
}

const Sky = memo(function Sky({ id, beta, narrow }: Omit<Props, 'at'>) {
  const sky = beta ? ['#18adf6', '#81e3ff', '#fffad7'] : ['#1459cf', '#00c6fc', '#75efee']
  return <>
    <Wash id={id} colors={sky}/>
    <path d="M-800 12H1800V-800H-800Z" fill={sky[0]}/>
    <path d="M-800 -1H1800V600H-800Z" fill={`url(#${id})`}/>
    {!beta && <g transform="translate(521 271)" fill="#bdfdff" opacity=".21">
      {Array.from({ length: 16 }, (_, i) => <path key={i} d="M0 0L-124 -921H47Z" transform={`rotate(${i * 22.5})`}/>)}
    </g>}
    <g fill="#fffde8">
      <path d="M-500 230H49C103 230 114 171 58 167C49 108 -31 94 -69 141L-500 162Z"/>
      <path d="M846 155H1386V49L1128 51Q1050 6 1016 89Q957 72 940 113Q868 101 846 155Z"/>
      <path d="M-1200 585V326Q-120 239 6 372Q95 354 151 455Q215 435 272 496Q332 446 413 481
        Q434 429 485 437Q512 371 616 410Q649 337 739 363Q826 258 910 308Q967 218 1045 286Q1192 211 1700 216
        V700H-1200Z"/>
    </g>
    <path d="M-1200 411H-110Q-8 307 134 430Q263 526 299 498Q427 414 507 458Q565 482 643 449
      Q811 336 914 366Q1081 271 1158 376H1700V900H-1200Z" fill={beta ? '#a1e0e0' : '#9deff3'}/>
    <path d="M-1200 448H-82Q3 402 113 467T313 489Q406 423 562 488T808 438Q874 396 942 438
      Q1037 343 1245 394H1800V900H-1200Z" fill={beta ? '#68bbd4' : '#46cbdf'}/>
    <path d="M-1200 541Q-133 411 91 496T516 504Q663 465 800 510T1039 458L1650 395V1100H-1200Z" fill="#219ecb"/>
    <Heap beta={beta} narrow={narrow}/>
    {beta ? <Track narrow={narrow}/> :
      <g transform={narrow ? 'translate(425 575) scale(.64)' : 'translate(784 541)'}>
        <path d="M-1950 73Q-595 46 -253 19Q-226 -19 -182 0C-178 -53 -130 -65 -100 -19L103 -36
          C115 -72 152 -82 175 -70C188 -128 264 -129 275 -78Q350 -120 430 -51L1278 -175V717H-1950Z" fill="#a3efff"/>
        <path d="M-1950 115Q-786 76 -474 47Q-440 2 -412 38Q-376 9 -348 23Q-333 -20 -260 -16
          C-245 -81 -164 -68 -161 -15Q-120 -32 -90 7L132 -26Q127 -88 198 -76C219 -155 314 -124 302 -76
          Q395 -90 441 -38L1321 -144V744H-1950Z" fill="#fffbe8"/>
        <path d="M-480 105Q-249 21 -50 32Q219 40 240 -57Q294 -79 312 -18Q414 -42 485 0V208H-480Z"
          fill="#85eeff"/>
        <path d="M-229 8Q-147 -4 145 -22L68 3L221 -3Q125 18 -134 19L-52 6Z" fill="#2a7bb9"/>
        <circle cx="215" cy="-148" r="13" fill="#fffde4"/>
        <circle cx="-343" cy="6" r="13" fill="#fffde4"/>
      </g>}
  </>
})

const confetti = [[94, 57, 55], [195, 34, -24], [30, 178, 30], [566, 42, 121], [611, 176, 23],
  [957, 47, 54], [1005, 197, -25], [370, 541, 102], [574, 480, 68], [50, 504, -28], [935, 346, 32]]

function Burst({ at }: { at: number }) {
  const t = progress(at, .21, .38)
  return <g transform={`translate(518 294) scale(${1 - (1 - t) ** 3}) translate(-518 -294)`}>
    {confetti.map(([x, y, turn], i) => <g key={i} transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M-7 -15L5 -18Q11 -2 5 16L-7 14Q0 -4 -7 -15Z" fill={['#ffdc31', '#ff3757', '#fffde9'][i % 3]}/>
    </g>)}
    {[[44, 106], [600, 95], [975, 269], [545, 421], [265, 562]].map(([x, y], i) =>
      <path key={i} transform={`translate(${x} ${y}) scale(${1 - i * .09})`} fill="#fff59c"
        stroke="#fff" strokeWidth="4" d="M0 -28Q2 -4 21 0Q3 5 0 29Q-5 3 -21 0Q-3 -4 0 -28Z"/>)}
  </g>
}

export function BigCheese({ id, at, narrow, beta }: Props) {
  const logo = narrow ? 'translate(323 49) rotate(-4) scale(.69 .61)'
    : beta ? 'translate(368 58) rotate(-2) scale(1.03 .85)' : 'translate(39 138) rotate(-8) scale(.95 1)'
  const rider = narrow ? 'translate(426 424) scale(.55)'
    : beta ? 'translate(215 290) scale(.89)' : 'translate(793 284) scale(-.92 .92)'
  return <>
    <Sky id={id} beta={beta} narrow={narrow}/>
    {!beta && <Burst at={at}/>}
    <g transform={rider}><Rider id={id} at={at} run={!beta}/></g>
    <g transform={logo}><Logo id={id} at={at} beta={beta} narrow={narrow}/></g>
  </>
}

import { memo } from 'react'
import { out, progress, Wash } from './frame'

const ink = '#411e2d'
const blush = '#ff8a83'
const ivory = '#fffadf'

const Paint = memo(function Paint({ id }: { id: string }) {
  return <defs>
    <Wash id={id + 'fur'} colors={['#873728', '#bb592d', '#de7535']}/>
    <Wash id={id + 'wax'} colors={['#ff7480', '#ff3047', '#d6083a', '#930e32']}/>
    <Wash id={id + 'helmet'} colors={['#fff736', '#ffd414', '#ff9d00']}/>
    <Wash id={id + 'face'} colors={['#ffe24a', '#ffb01e', '#ff861d']}/>
    <Wash id={id + 'pit'} colors={['#b2430f', '#f48310']}/>
    <Wash id={id + 'cream'} colors={['#fff4b3', '#ffcf82']}/>
  </defs>
})

// Wheel centre is under the rider's feet. Only rock through part of the turn while the logo holds,
// so the cut faces and the shadow inside each pit still catch the light from above.
const Wheel = memo(function Wheel({ id }: { id: string }) {
  return <g strokeLinejoin="round" transform="translate(18 0) scale(.88 1)">
    <path d="M130 -23L-2 1L79 107Q53 128 8 132H-31A132 132 0 0 1 -31 -132H0Q108 -133 130 -23Z"
      fill={ivory} stroke={ivory} strokeWidth="17"/>
    <path d="M130 -23L-2 1L79 107Q53 128 8 132H-31A132 132 0 0 1 -31 -132H0Q108 -133 130 -23Z"
      fill={`url(#${id}wax)`} stroke={ink} strokeWidth="7"/>
    <path d="M-165 36Q-184 -71 -98 -112M-146 59Q-194 -83 -44 -127" fill="none" stroke="#ff7972" strokeWidth="5"/>
    <path d="M131 -23A132 132 0 1 0 79 106L0 0Z" fill="#ff2436" stroke={ink} strokeWidth="6"/>
    <path d="M120 -21A121 121 0 1 0 73 97L0 0Z" fill={`url(#${id}face)`} stroke="#eb5513" strokeWidth="4"/>
    <path d="M-108 -59A122 122 0 0 1 119 -22C51 -161 -79 -102 -108 -59Z" fill="#f2780a"/>
    <path d="M-80 -92Q-32 -139 30 -120" stroke={ivory} strokeWidth="5" strokeLinecap="round" fill="none"/>
    {[[21, -66, 26], [-66, -53, 16], [-23, -91, 7], [77, -49, 10], [-11, -27, 9], [-86, 5, 9],
      [-35, 34, 29], [4, 87, 14], [12, 41, 6], [-70, 68, 8]].map(([x, y, r]) =>
      <g key={x} transform={`translate(${x} ${y})`}>
        <circle cy="3" r={r} fill="#ffea65"/>
        <circle r={r} fill={`url(#${id}pit)`}/>
        <circle cy={-r * .26} r={r * .69} fill="#aa3809" opacity=".3"/>
      </g>)}
    <path d="M0 0L129 -23L122 -3L16 19Z" fill="#ec7412" stroke={ink} strokeWidth="5"/>
    <path d="M6 2L119 -18L113 -5L17 14Z" fill="#ffb51f"/>
    <path d="M118 -18L126 -20L121 -6L113 -5Z" fill="#ef1b30"/>
    <path d="M8 -2L130 -25" stroke={ink} strokeWidth="6"/>
  </g>
})

const Helmet = memo(function Helmet({ id }: { id: string }) {
  return <g transform="rotate(-6)" stroke="none" strokeLinejoin="round">
    <path d="M-97 -28C-94 -160 85 -163 100 -28Z" fill={`url(#${id}helmet)`} stroke={ink} strokeWidth="7"/>
    <path d="M-90 -37Q-72 -124 16 -116C-44 -135 -94 -82 -93 -32Z" fill={ivory}/>
    <path d="M-92 -53Q-64 -21 32 -42Q77 -50 84 -73L97 -34Q41 -11 -92 -30Z" fill="#ff9708" opacity=".57"/>
    <path d="M-5 -121Q42 -105 47 -25H31Q27 -100 -15 -119ZM14 -121Q56 -115 75 -23H64Q51 -105 2 -121Z"
      fill={ivory}/>
    <path d="M-66 -66Q-59 -95 -33 -101" stroke="#fffbc0" strokeWidth="14" strokeLinecap="round" fill="none"/>
    <circle cx="-69" cy="-50" r="5" fill="#fffbc0"/>
    <g transform="translate(51 -69) rotate(-19) scale(.85 1)">
      <circle cy="3" r="26" fill="#e68008"/>
      <circle r="24" fill="#ff3b33" stroke={ivory} strokeWidth="5"/>
      <path d="M0 -17L-13 3H-4L-8 17L14 -4H5L12 -17Z" fill={ivory}/>
    </g>
    <path d="M-104 -28C-109 -42 -88 -33 -43 -33C68 -28 106 -47 110 -34C115 -17 20 -15 -40 -18
      Q-102 -19 -104 -28Z" fill="#ffb109" stroke={ink} strokeWidth="6"/>
    <path d="M-98 -29Q-31 -21 101 -33" stroke="#fff273" strokeLinecap="round" strokeWidth="4" fill="none"/>
  </g>
})

const Head = memo(function Head({ id, blink }: { id: string; blink: boolean }) {
  return <g stroke={ink} strokeWidth="6" strokeLinejoin="round">
    <ellipse cx="68" cy="-68" rx="39" ry="47" fill="#ad472a" transform="rotate(30 68 -68)"/>
    <ellipse cx="68" cy="-66" rx="28" ry="34" fill={blush} stroke="none"/>
    <path d="M-84 -34C-109 57 -32 65 7 66Q91 70 88 -4L81 -48Z" fill={`url(#${id}fur)`}/>
    <path d="M-85 -27Q-42 -2 79 -17L82 -36Z" fill="#772632" stroke="none"/>
    <ellipse cx="-85" cy="-49" rx="48" ry="50" fill="#c45827"/>
    <circle cx="-87" cy="-49" r="35" fill={blush} stroke="#ffb28b" strokeWidth="4"/>
    <path d="M-113 -32Q-113 -67 -89 -64Q-60 -59 -77 -17Q-96 -10 -113 -32Z" fill="#e4535b" stroke="none"/>
    <path d="M-104 -75Q-85 -90 -67 -74" fill="none" stroke="#ffeed1" strokeWidth="5" strokeLinecap="round"/>
    <Helmet id={id}/>
    {[-15, 70].map(x => <g key={x} transform={`translate(${x} 7) scale(${x < 0 ? 1 : .8} 1)`}>
      {blink ? <path d="M-10 3Q0 10 10 3" fill="none" strokeLinecap="round"/> : <>
        <ellipse rx="11" ry="17" fill="#301329" stroke="none"/>
        <circle cx="-3" cy="-6" r="4.5" fill={ivory} stroke="none"/>
      </>}
    </g>)}
    <ellipse cx="-42" cy="23" rx="17" ry="10" fill={blush} stroke="none"/>
    <path d="M-14 39C-12 17 19 10 38 18C88 -4 116 51 56 55C39 65 -17 64 -14 39Z"
      fill={`url(#${id}cream)`} strokeWidth="3"/>
    <path d="M29 44L30 58Q33 68 49 61L47 42Z" fill={ivory} strokeWidth="4"/>
    <path d="M13 37Q25 51 39 36Q51 48 60 36" strokeWidth="4" strokeLinecap="round" fill="none"/>
    <path d="M16 19C15 -1 66 -3 64 15Q64 29 39 32Q18 30 16 19Z" fill="#301329" strokeWidth="3"/>
    <ellipse cx="32" cy="11" rx="9" ry="4" transform="rotate(-11 32 11)" fill="#ffb398" stroke="none"/>
    <path d="M-58 25L-9 35L-57 43M85 28L119 15M87 34L122 39" fill="none" strokeWidth="4" strokeLinecap="round"/>
  </g>
})

function Mouse({ id, at, run }: { id: string; at: number; run: boolean }) {
  const breath = Math.sin(at * 3)
  const tail = 'M-41 -54C-125 -25 -203 -86 -180 -125C-160 -161 -121 -136 -138 -109'
  return <>
    <g transform={`rotate(${breath * 5} -41 -54)`} fill="none" strokeLinecap="round">
      <path d={tail} stroke={ink} strokeWidth="20"/>
      <path d={tail} stroke={blush} strokeWidth="11"/>
      <path d="M-183 -122Q-170 -150 -148 -137" stroke="#ffdbc2" strokeWidth="4"/>
    </g>
    <g stroke={ink} strokeWidth="6">
      <ellipse cx={run ? -60 : -26} cy={run ? -17 : 1} rx="24" ry="13"
        transform={run ? 'rotate(36 -60 -17)' : undefined} fill={blush}/>
      <ellipse cx="59" cy="-77" rx="21" ry="20" fill={blush}/>
      <ellipse cx="-6" cy="-61" rx="62" ry="60" fill={`url(#${id}fur)`}/>
      <ellipse cx="15" cy="-50" rx="35" ry="39" fill={`url(#${id}cream)`} stroke="none"/>
      <path d="M-44 -83L-24 -72" strokeWidth="28" strokeLinecap="round"/>
      <circle cx="-29" cy="-72" r="18" fill={blush}/>
      <ellipse cx="22" cy="-1" rx="23" ry="13" fill={blush}/>
    </g>
    <g transform={`translate(12 ${-151 + breath * 3}) rotate(${breath * 2 + (run ? -4 : 1)})`}>
      <Head id={id} blink={at % 3.72 > 3.58}/>
    </g>
  </>
}

export function Rider({ id, at, run }: { id: string; at: number; run: boolean }) {
  const roll = 1 - out(progress(at, 0, 0.33))
  const hop = Math.sin(progress(at, 0.16, 0.29) * Math.PI)
  return <g transform={`translate(${-710 * roll} 0)`}>
    <Paint id={id}/>
    <g transform={`translate(0 137) rotate(${-290 * roll + 6 * Math.sin(at * 2.1)})`}><Wheel id={id}/></g>
    <ellipse rx="51" ry="10" cy="8" fill="#86213a" opacity=".55"/>
    <g transform={`translate(0 ${-35 * hop})`}><Mouse id={id} at={at} run={run}/></g>
  </g>
}

export { Head, Helmet, Mouse, Paint, Wheel }

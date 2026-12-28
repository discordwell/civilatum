import { memo } from 'react'
import { out, pop, progress, Wash } from '../builds/titles/frame'
import { Head, Helmet, Paint, Wheel } from '../builds/titles/Rider'
import { climb, launch } from './timing'

const ink = '#411e2d'
const pink = '#ff8a83'

// The button at the very top of the Heap. The lettering rides down with the green cap.
function Button({ id, down }: { id: string; down: number }) {
  return <g>
    <defs>
      <Wash id={id + 'cap'} colors={['#0fbd63', '#37f775', '#baff51']}/>
    </defs>
    <path fill="#145275" d="M-341 109H341L370 526H-370Z"/>
    {[-1, 1].map(side => <g key={side} transform={`scale(${side} 1)`}>
      <g transform="translate(56 155) rotate(5)">
        <rect width="322" height="106" rx="8" fill="#2668b8"/>
        <rect width="315" height="93" rx="7" fill="#3996ed"/>
        <path d="M31 8H285" fill="none" stroke="#7acaef" strokeWidth="8"/>
        <path d="M46 22H100L124 50L100 81H46L73 50ZM139 22H193L217 50L193 81H139L166 50Z" fill="#fff7ca"/>
      </g>
      <g transform="translate(177 289) rotate(-12)">
        <rect width="322" height="109" rx="8" fill="#e94837"/>
        <path d="M33 -3V-26H88V-3M180 -3V-26H235V-3" fill="#e94837"/>
        <path d="M12 6H309" stroke="#ffa177" strokeWidth="9"/>
      </g>
    </g>)}
    <g transform="translate(314 39)">
      <path d="M0 0V-232" fill="none" stroke="#323269" strokeWidth="10"/>
      <path d="M4 -226C60 -257 96 -196 163 -231L153 -140C95 -113 60 -168 4 -141Z"
        stroke="#193867" strokeWidth="6" fill="#16ee7a"/>
      <path d="M10 -213C64 -241 100 -185 150 -213" stroke="#abffbe" strokeWidth="8" fill="none"/>
      <circle cy="-235" r="13" fill="#fff177" stroke="#323269" strokeWidth="5"/>
    </g>
    <path fill="#065259" stroke={ink} strokeWidth="8" d="M-380 95V139L-360 155H360L380 139V95Z"/>
    <path d="M-380 97L-295 -39H295L380 97L364 116H-364Z" fill="#1ec678" stroke="#93ffbb" strokeWidth="7"/>
    {[-1, 1].map(i => <g key={i} transform={`scale(${i} 1)`}>
      <path fill="#fbffdc" d="M302 10L272 31L310 57H339L300 31L327 10Z"/>
      <ellipse cx="338" cy="90" rx="17" ry="8" fill="#004f4a"/>
      <path d="M330 94L345 86" stroke="#97ffe4" strokeWidth="4"/>
    </g>)}
    <ellipse cy="38" rx="272" ry="70" fill="#221c3a"/>
    <ellipse cy="26" rx="267" ry="68" fill="#ffb119"/>
    <ellipse cy="20" rx="261" ry="66" fill="#163049" stroke="#fffeb2" strokeWidth="4"/>
    <g transform="translate(0 20) scale(1 .25)">
      <circle r="241" fill="none" stroke="#caff4b" strokeWidth="21" strokeDasharray="44 19"/>
    </g>
    <g transform={`translate(0 ${down * 46 - 30})`}>
      <path fill="#00764e" d={`M-215 0v${50 - 46 * down}a215 57 0 0 0 430 0V0`}/>
      <ellipse rx="215" ry="59" fill={`url(#${id}cap)`} stroke="#c4ff5c" strokeWidth="8"/>
      <ellipse rx="197" ry="52" fill="none" stroke="#eeff7b" strokeWidth="3"/>
      <text fill="#0f233d" textAnchor="middle" y="29" fontSize="68" fontWeight="950" letterSpacing="-2">
        PUBLISH
      </text>
    </g>
  </g>
}

// Under the hard hat, the ears spring out first. Then the other driver sits up.
function Bare({ id, at }: { id: string; at: number }) {
  const ears = pop(progress(at, launch.toss, .39))
  const driver = pop(progress(at, launch.reveal, .44))
  const blink = at < launch.reveal || (at > 11.7 && at < 11.84)
  return <g stroke={ink} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
    {[-1, 1].map(i => <g key={i}
      transform={`translate(${i * 73} ${-50 - 21 * ears}) rotate(${i * 26}) scale(${.86 + .23 * ears})`}>
      <ellipse rx="47" ry="51" fill="#bf5627"/>
      <ellipse rx="35" ry="38" fill={pink} stroke="#ffb28b" strokeWidth="4"/>
      <ellipse cy="12" rx="24" ry="23" fill="#e4535b" stroke="none"/>
      <path d="M-26 -20Q-8 -39 11 -31" strokeWidth="5" stroke="#ffeed1" fill="none"/>
    </g>)}
    <path d="M-88 -7Q-90 -77 -26 -84L-39 -103Q-11 -102 1 -85L16 -100L19 -83Q83 -72 88 -4
      Q92 71 7 66Q-88 68 -88 -7Z" fill={`url(#${id}fur)`}/>
    <path d="M-51 -56Q-39 -67 -27 -67" fill="none" stroke="#ffb668"/>
    {[-16, 69].map(x => <g key={x} transform={`translate(${x} 4)`}>
      {blink ? <path d="M-12 3Q0 -11 12 3" fill="none"/> : <>
        <ellipse rx="11" ry="17" fill="#301329" stroke="none"/>
        <circle cx="-4" cy="-7" r="5" fill="#fffadf" stroke="none"/>
      </>}
    </g>)}
    <ellipse cx="-44" cy="20" rx="17" ry="10" fill={pink} stroke="none"/>
    <path d="M-14 37Q-12 9 38 17C88 -5 116 51 56 55Q-12 74 -14 37Z"
      fill={`url(#${id}cream)`} strokeWidth="3"/>
    <path d="M10 33Q38 43 64 32Q61 68 36 68Q16 67 10 33Z" fill="#631331" strokeWidth="4"/>
    <path d="M21 57Q35 47 51 59Q33 72 21 57Z" stroke="none" fill="#ff7480"/>
    <path d="M28 38L30 49Q34 56 49 49L48 37Z" fill="#fffadf" strokeWidth="3"/>
    <path d="M16 18C15 -1 66 -3 64 15Q64 29 39 32Q18 30 16 18Z" fill="#301329" strokeWidth="3"/>
    <ellipse cx="33" cy="11" rx="9" ry="4" fill="#ffb398" stroke="none"/>
    <path d="M-60 25L-9 35L-57 43M85 28L119 15M87 34L122 39" fill="none" strokeWidth="4"/>
    {driver > 0 && <g transform={`translate(0 ${-83 - 35 * driver}) scale(${driver * .43}) rotate(-6)`}>
      <Head id={id} blink={at > 12.1 && at < 12.2}/>
      <ellipse cx="-53" cy="63" rx="19" ry="15" fill={pink}/>
      <ellipse cx="61" cy="65" rx="19" ry="15" fill={pink}/>
    </g>}
  </g>
}

const Tail = memo(function Tail() {
  const d = 'M-41 -54C-125 -25 -203 -86 -180 -125C-160 -161 -121 -136 -138 -109'
  return <g fill="none" strokeLinecap="round">
    <path d={d} stroke={ink} strokeWidth="20"/>
    <path d={d} stroke={pink} strokeWidth="11"/>
    <path d="M-183 -122Q-170 -150 -148 -137" stroke="#ffdbc2" strokeWidth="4"/>
  </g>
})

function Driver({ id, at }: { id: string; at: number }) {
  const t = at - launch.toss
  const reach = out(progress(t, -.38, .38))
  const throwHat = progress(t, 0, .76)
  const arm = -76 - reach * 110 + 13 * out(progress(t, 0, .32))
  const wave = Math.sin(15 * t) * 14 * progress(t, .35, .2)
  const hand = -53 - reach * 41 - 46 * out(progress(t, 0, .29)) + wave
  const squint = at >= launch.stick && at < launch.slam || at % 3.36 > 3.25
  const nod = Math.sin(at * 4) * 3 + 10 * Math.sin(progress(t, -.25, .35) * Math.PI)
  return <>
    <g transform={`rotate(${6 * Math.sin(at * 4) - 30 * reach} -41 -54)`}><Tail/></g>
    <g stroke={ink} strokeWidth="6">
      <ellipse cx="62" cy="-85" rx="22" ry="20" fill={pink}/>
      <ellipse cx="-6" cy="-61" rx="62" ry="60" fill={`url(#${id}fur)`}/>
      <ellipse cx="15" cy="-50" rx="35" ry="39" fill={`url(#${id}cream)`} stroke="none"/>
      {[-28, 24].map(x => <ellipse key={x} cx={x} cy="-1" rx="23" ry="13" fill={pink}/>)}
    </g>
    <g transform={`translate(12 ${-151 + nod}) rotate(${nod - 3})`}>
      {t <= 0 ? <Head id={id} blink={squint}/> : <Bare id={id} at={at}/>}
      {t > 0 && t < .76 &&
        <g transform={`translate(${-1150 * throwHat ** 1.3} ${-290 * throwHat + 408 * throwHat ** 2})
          rotate(${throwHat * -340} 0 -80)`}>
          <Helmet id={id}/>
        </g>}
    </g>
    <g stroke={ink} strokeWidth="6" strokeLinecap="round">
      <path d={`M-49 -74L${hand} ${arm}`} strokeWidth="35"/>
      <path d={`M-49 -74L${hand} ${arm}`} stroke="#c45827" strokeWidth="22"/>
      <circle cx={hand} cy={arm} r="20" fill={pink}/>
    </g>
  </>
}

export function Summit({ id, at, pan }: { id: string; at: number; pan: number }) {
  const down = progress(at, .06, launch.press - .06) ** 2
  const lift = Math.sin(Math.PI * progress(at, launch.press, .65))
  const beat = climb(at) * 6
  const hop = Math.abs(Math.sin(Math.PI * (beat * 1.5 + beat ** 2 / 6))) * climb(at)
  const jump = Math.sin(Math.PI * progress(at, launch.slam, .66))
  const close = out(progress(at, 10, .65))
  const scale = .675 - .135 * pan - .023 * close
  const takeoff = out(progress(at, .55, .33))
  const y = 452 - 58 * takeoff - 61 * pan + close * 2
  return <g transform={`translate(${353 + 183 * pan} ${y}) scale(${scale})`}>
    <Paint id={id}/>
    {pan < 1 && <g transform={`translate(0 ${pan ** 3 * 720})`}><Button id={id} down={down}/></g>}
    <g transform={`translate(0 ${-277 - 46 * (1 - down) - 32 * lift - 21 * jump})`}>
      <g transform={`translate(0 137) rotate(${7 * Math.sin(at * 2.2) + 360 * out(progress(at, launch.slam, .7))})`}>
        <Wheel id={id}/>
      </g>
      <ellipse rx="51" ry="10" cy="8" fill="#86213a" opacity=".55"/>
      <g transform={`translate(0 ${-16 * lift - 23 * hop - 22 * jump}) scale(-1 1)`}>
        <Driver at={at} id={id}/>
      </g>
    </g>
  </g>
}

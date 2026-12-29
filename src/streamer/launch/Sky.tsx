import { memo } from 'react'
import { out, progress, Wash } from '../builds/titles/frame'
import { Emote } from '../ui/windows/chat/emotes'
import { climb, launch } from './timing'

const streamers = ['#ff3954', '#fffbe1', '#3cf5ff', '#ffdb1f', '#ff67d7', '#66ffc0']
const reactions = ['GOTY', 'W', 'OOOO', 'Banger', 'LOL', 'o7'] as const
const star = 'M0 -26Q3 -3 21 0Q3 3 0 26Q-3 3 -21 0Q-3 -3 0 -26Z'
const rays = Array.from({ length: 21 }, (_, i) =>
  <path key={i} d="M0 0L-106 -1500H89Z" transform={`rotate(${i * 360 / 21})`}/>)

const Clouds = memo(function Clouds() {
  return <g fill="#fffce6">
    <path d="M-1400 154H89Q80 107 45 115Q18 57 -40 89H-1400ZM820 207Q845 145 904 172
      Q932 96 1015 128Q1048 81 1110 103H2300V207Z" opacity=".86"/>
    <path d="M-1400 288H-8Q59 272 86 354Q195 342 238 433Q276 380 362 407Q404 353 457 364Q512 323 596 362
      Q653 289 711 317Q775 247 851 315Q871 287 913 303Q968 222 1038 265L2300 251V1400H-1400Z"/>
    <path fill="#89ebff" d="M-1400 367H-67Q26 329 97 412Q186 366 257 476Q323 418 393 462Q458 408 554 463
      Q635 342 748 399Q779 329 854 363Q913 302 983 333Q1059 263 1163 302H2300V1400H-1400Z"/>
    <path fill="#309edd" d="M-1400 447H-60Q49 374 111 453Q204 422 279 527Q431 429 504 548Q604 396 728 482
      Q773 373 887 415Q933 342 1038 386H2300V1400H-1400Z"/>
  </g>
})

function Firework({ x, y, at, color }: { x: number; y: number; at: number; color: string }) {
  const p = progress(at, 0, 1.35)
  if (p === 0 || p === 1) return null
  const r = out(p) * 195
  return <g transform={`translate(${x} ${y + 82 * p ** 2})`} opacity={1 - p ** 2}>
    {Array.from({ length: 24 }, (_, i) =>
      <g key={i} transform={`rotate(${i * 15}) translate(0 ${r * (i % 2 ? .7 : 1)})`}>
        <path d={`M0 0l-4 ${-r * (1 - p) * .6}h7Z`} fill={color} opacity=".8"/>
        <path transform={`scale(${(1 - p) * .55})`} d={star} fill="#ffffce"/>
      </g>)}
  </g>
}

// The whole sky changes on the hit. One freeze-frame of ink in between the climb and the gold.
export function Sky({ id, at }: { id: string; at: number }) {
  const dusk = progress(at, 3.6, 2.7)
  const night = progress(at, 6.2, 1.9)
  const gold = at >= launch.slam
  const turn = 5 * at + 75 * climb(at) ** 3 + 34 * out(progress(at, launch.slam, .8))
  return <>
    <defs>
      <Wash id={id + 'sky'} colors={['#1442be', '#00bbff', '#78fafa']}/>
      <Wash id={id + 'sunset'} colors={['#601394', '#ff4288', '#ff970f']}/>
      <Wash id={id + 'night'} colors={['#140934', '#38167a', '#ed318a']}/>
      <radialGradient id={id + 'gold'}>
        <stop stopColor="#ffffc7"/><stop offset=".38" stopColor="#ffdc12"/>
        <stop offset=".72" stopColor="#ff640e"/><stop offset="1" stopColor="#e52e31"/>
      </radialGradient>
    </defs>
    <rect x="-1400" y="-1000" width="4000" height="2600" fill={gold ? '#ff5130' : '#156bda'}/>
    {gold
      ? <circle cx="436" cy="273" r="690" fill={`url(#${id}gold)`}/>
      : <g>
        {['sky', 'sunset', 'night'].map((key, i) =>
          <rect key={key} x="-1400" y="-96" width="4000" height="830"
            opacity={[1, dusk, night][i]} fill={`url(#${id + key})`}/>)}
        <g transform={`translate(${-at * 9} ${100 * dusk})`} opacity={1 - .85 * dusk}><Clouds/></g>
      </g>}
    <g transform={`translate(431 291) rotate(${turn})`} fill="#fffca9" opacity={gold ? .49 : .2}>{rays}</g>
    {Array.from({ length: 43 }, (_, i) => {
      const size = (.28 + .31 * Math.sin(at * 5 + i)) * (i % 4 === 0 ? 1.64 : .87)
      return <path key={i} d={star} fill="#fffee8"
        transform={`translate(${(71 + i * 199) % 1066} ${(13 + i * 123) % 600}) scale(${size})`}/>
    })}
    <Firework x={70} y={122} at={at - 4.14} color="#fff586"/>
    <Firework x={789} y={102} at={at - 5.63} color="#46fff0"/>
    <Firework x={399} y={97} at={at - 6.8} color="#ff67d7"/>
    <Firework x={671} y={212} at={at - 7.37} color="#ffec3c"/>
    <Firework x={76} y={201} at={at - 9.6} color="white"/>
    <Firework x={750} y={112} at={at - 10} color="#ff3591"/>
    <Firework x={304} y={63} at={at - 11.5} color="white"/>
    <Firework x={649} y={190} at={at - 12.17} color="#ff3149"/>
  </>
}

const pieces = Array.from({ length: 136 }, (_, i) => ({
  color: streamers[i % 6], x: (i * 107.56) % 1140 - 40,
  speed: 150 + i * 89 % 216, angle: i * 2.4, size: .4 + (i * 7 % 11) / 12,
}))

const faces = reactions.map(word =>
  <svg key={word} width="44" height="44" x="-22" y="-22"><Emote word={word}/></svg>)

const wedge = <g stroke="#651e2e" strokeWidth="3.5" strokeLinejoin="round">
  <path d="M-40 0L16 -29Q35 -20 38 -6V22L-40 19Z" fill="#ffb102"/>
  <path d="M-40 0L16 -29Q35 -20 38 -6Z" fill="#fff579"/>
  <path d="M29 -5L38 -6V22L29 21Z" fill="#ff3236"/>
  <g stroke="none" fill="#d26518">
    <circle cx="13" cy="7" r="7"/><circle cx="-16" cy="10" r="4"/><circle cx="-4" cy="5" r="2"/>
    <ellipse cx="8" cy="-13" rx="7" ry="4"/><ellipse cx="18" cy="-20" rx="3" ry="2"/>
  </g>
</g>

/** `bare`: without chat's faces, over a picture that is full already. */
export function Shower({ at, bare = false }: { at: number; bare?: boolean }) {
  const hit = at - launch.slam
  const step = climb(at)
  const t = hit >= 0 ? hit : at - launch.title
  if (t < 0 || at >= launch.stick && hit < 0) return null
  const fly = out(progress(t, 0, .74))
  return <>
    {hit >= 0 && Array.from({ length: 18 }, (_, i) => {
      const age = hit - .19 * i
      if (age > 1.6 || age < 0) return null
      const x = 445 + (i % 2 ? 1 : -1) * (age * 472 + i * 37 % 80)
      const y = 356 - age * (713 + (i * 137 % 310)) + 580 * age ** 2
      return <g key={i} transform={`translate(${x} ${y}) rotate(${age * 310 + i * 63}) scale(${.4 + age})`}>
        {wedge}
      </g>
    })}
    {pieces.slice(0, hit >= 0 ? 136 : 42).map(({ x, speed, angle, size, color }, i) => {
      const px = (x - 430) * fly + 430 + Math.cos(angle + t * 4) * 41
      const py = t < .74 ? 354 + fly * (240 - (i * 67 % 900)) : ((t - .74) * speed + 900 - i * 67 % 900) % 900 - 306
      return <g key={i} transform={`translate(${px} ${py}) rotate(${angle * 20 + speed * t}) scale(${size})`}>
        <path d={i % 6 ? 'M-6 -12L5 -14Q12 -5 6 14L-5 12Q0 -6 -6 -12Z' : star} fill={color}/>
      </g>
    })}
    {!bare && Array.from({ length: hit >= 0 ? 29 : 12 }, (_, i) => {
      const age = hit >= 0 ? hit - (i % 10) * .24 - Math.floor(i / 10) * .38 : t - 2.31 - i * .32
      if (age < 0 || age > 2) return null
      const side = i % 2 ? 1 : -1
      const x = 420 + side * (63 + age * (310 + i * 23 % 110))
      const y = 460 - age * (870 + (i * 113 % 331)) + age ** 2 * 542
      const k = 1 + (hit < 0 ? step : 1.4) * age
      return <g key={i} transform={`translate(${x} ${y}) rotate(${side * (age - .84) * 90}) scale(${k})`}>
        {faces[i % faces.length]}
      </g>
    })}
  </>
}

import { memo, useId } from 'react'
import { out, progress, Wash } from '../builds/titles/frame'
import { Mouse, Paint, Wheel } from '../builds/titles/Rider'
import type { CHANNELS } from '../content/login'

export type Feed = keyof typeof CHANNELS
interface Preview {
  feed: Feed
  at: number
  turn: number
}

const scenes: Record<Feed, [string, string, number]> = {
  gary: ['#0767dc', '#6affff', -12],
  lagsalot: ['#963c96', '#ffcf5c', 0],
  chum: ['#008aa3', '#9cfff0', 13],
  slots: ['#65138a', '#fd75ac', -5],
  bigTony: ['#fd504e', '#ffdf73', -19],
  code: ['#08192f', '#146360', 0],
  telly: ['#172068', '#9148df', 24],
}

const ground = <g>
  <path fill="#145ea4" d="M-530 5H460V247H-530Z"/>
  <path fill="#26386c" d="M-530 24H460V54H-530Z"/>
  <path fill="#e9faff" d="M-530 -7H460V28H-530Z"/>
  {Array.from({ length: 12 }, (_, i) => <g key={i} transform={`translate(${i * 82 - 468} 0)`}>
    <path fill="#fb3b41" d="M0 4H43L35 27H-8Z"/>
    <path d="M-15 53H44V143H-15Z" fill="#208bc3"/>
    <circle cx="14" cy="74" r="9" fill="#8fd1ec"/>
  </g>)}
</g>

const flag = <g transform="translate(45 191)">
  <path d="M0 0V-126" stroke="#4a2841" strokeWidth="6"/>
  <path fill="#51ff71" stroke="#0d7252" strokeWidth="4" d="M1 -123Q39 -134 60 -118V-77Q33 -88 1 -83Z"/>
  <circle cy="-126" r="7" fill="#ffdf44"/>
</g>

const Backdrop = memo(function Backdrop({ feed, id }: { feed: Feed; id: string }) {
  const [top, bottom] = scenes[feed]
  return <>
    <Wash id={id} colors={[top, bottom]}/>
    <path d="M-200 -80H700V380H-200Z" fill={`url(#${id})`}/>
    {feed === 'code' ? <path stroke="#6affc4" opacity=".36" fill="none"
      d="M-200 153H600M-200 168H600M-200 198H600M-200 247H600M108 153L-112 345M148 153V350M188 153L408 345"/>
      : <>
        <circle cx={feed === 'bigTony' ? 165 : 238} cy="76" r="44" fill="#fff8c5"/>
        <path d="M-99 118Q-18 32 47 106Q112 109 123 149Q168 97 214 137Q275 36 361 113L540 65V380H-99Z"
          fill="#fffdda" opacity={feed === 'telly' ? .34 : .73}/>
        <path d="M-99 150L2 115L51 158L109 130L234 179L347 66L563 120V380H-99Z" fill={top} opacity=".54"/>
        <path d="M-80 135L52 201L90 165L150 208L270 127L415 160V380H-80Z" fill={top}/>
      </>}
  </>
})

// All seven play in profile. Sir Lagsalot reaches the edge, tumbles out of shot and lands on the start plate.
export const MiniGame = memo(function MiniGame({ at, feed, turn }: Preview) {
  const id = useId()
  const sir = feed === 'lagsalot'
  const slide = progress(turn, .22, .61)
  const fall = progress(turn, .76, .47)
  const reset = fall === 1
  const active = turn >= 0
  const bob = Math.sin(at * 3)
  const angle = scenes[feed][2]
  const rise = feed === 'code' || feed === 'bigTony' || feed === 'chum' || feed === 'gary'
  const floor = sir ? 208 : feed === 'telly' ? 222 : rise && active ? 186 : 219
  const jump = feed === 'telly' ? Math.abs(Math.sin(at * 2.6)) * 28 : 0
  const x = sir ? reset ? 89 : 94 + slide * 58 : feed === 'slots' ? 86 + 7 * bob : 104 + 11 * bob
  const y = floor - jump + (reset ? -31 * Math.sin(progress(turn, 1.23, .36) * Math.PI) : 173 * fall ** 2)
  const roll = (sir ? slide * 210 : at * 110 + 14 * bob) % 360
  const size = active && rise ? .234 : sir || feed === 'slots' ? .267 : .29
  // The mouse is whole in a picture of any shape: what is drawn round it runs on past the box.
  return <svg className="ln-game" viewBox="20 27 345 223">
    <Backdrop feed={feed} id={id}/>
    <Paint id={id}/>
    {!reset && sir && <g transform={`translate(${-slide * 47} ${-(fall ** 3) * 120})`}>{flag}</g>}
    <g transform={`translate(105 ${floor}) rotate(${angle})`}>
      {sir && !reset ? <g transform={`translate(${-415 - slide * 47} ${-(fall ** 3) * 120})`}>{ground}</g>
        : <g transform={`translate(${-(at * 82 % 82)} 0)`}>{ground}</g>}
    </g>
    <g transform={`translate(${x} ${y + (x - 105) * Math.tan(angle * Math.PI / 180)}) scale(${size})`}>
      <g transform={`translate(0 -144) rotate(${roll})`}><Wheel id={id}/></g>
      <g transform={`translate(0 -280) rotate(${reset ? 0 : fall * 163 + bob * 8})`}>
        <Mouse id={id} at={at} run={!sir || active}/>
      </g>
    </g>
    {feed === 'code' && turn > .69 &&
      <g transform={`translate(175 ${162 - (1 - out(progress(turn, .7, .35))) * 224})`}
        stroke="#6f390f" strokeWidth="3" strokeLinejoin="round">
        <path d="M-34 -22L-4 -35L32 -24L0 -11Z" fill="#fff47b"/>
        <path d="M-34 -22L0 -11V27L-34 14Z" fill="#ffcf17"/>
        <path d="M0 -11L32 -24V13L0 27Z" fill="#ee8315"/>
      </g>}
  </svg>
})

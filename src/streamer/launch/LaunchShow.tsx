import { useId, type CSSProperties, type ReactNode } from 'react'
import { Logo } from '../builds/titles/Logo'
import { out, pop, progress, Wash } from '../builds/titles/frame'
import { fmtInt } from '../ui/format'
import { Sky, Shower } from './Sky'
import type { Lit } from './island/Island'
import type { Run } from './island/stage'
import { useStill } from './still'
import { Summit } from './Summit'
import { climb, launch, playingNow } from './timing'
import { useIsland } from './useIsland'
import './show.css'

export interface LaunchShowProps {
  /** Seconds since Publish. */
  at: number
  viewers: number
  playing: number
  face: ReactNode
  /** Who stands up there: his hats, and who watches. */
  run?: Run & { level?: number }
  /** Seconds it waits for the island at most (useIsland.ts). */
  late?: number
}

/** What is drawn: the second it looks like, and how many the counter says. */
interface Drawn { at: number; count: number }

function Counter({ id, at, count }: Drawn & { id: string }) {
  const total = fmtInt(count)
  const hit = at - launch.slam
  const stuck = at >= launch.stick && hit < 0
  const pulse = hit < 0 ? 0 : 1 - out(progress(hit, 0, .42))
  const shake = stuck ? (at - launch.stick) * 6 : 0
  const k = pop(progress(at, 2.13, .37)) * (1 + .06 * pulse)
  const digits = total.replaceAll(',', '').length
  const w = Math.min(598, digits * 111 + (total.length - digits) * 31)
  // Let an eleven-digit count lose a little height before it has to squeeze its zeroes shut.
  const height = Math.min(1, 7 / digits) ** .82
  const bump = climb(at) * (hit < 0 && !stuck ? 4 * Math.sin(at * 23) : 0)
  return <g transform={`translate(${353 + shake * Math.sin(at * 73)} ${437 + shake * Math.sin(at * 97)})
    scale(${k} ${k * (1 + .36 * pulse)})`} textAnchor="middle" strokeLinejoin="round" fontWeight="950">
    <defs>
      <Wash id={id + 'number'} colors={hit < 0 ? ['#fff', '#fffef2', '#acefff'] : ['#fff', '#fff382', '#ffb70e']}/>
      <text id={id + 'total'} textLength={w} lengthAdjust="spacingAndGlyphs" y={42 * height + bump}
        fontSize={height * (hit < 0 ? 143 : 155)} fontWeight="890" letterSpacing="0">{total}</text>
    </defs>
    <use href={`#${id}total`} y="10" stroke="#250e38" strokeWidth={29 * height}/>
    <use href={`#${id}total`} y="8" stroke={hit < 0 ? '#258add' : '#f15f10'} strokeWidth={15 * height}/>
    <use href={`#${id}total`} stroke="#250e38" strokeWidth={12 * height}/>
    <use href={`#${id}total`} fill={`url(#${id}number)`}/>
    <g transform="translate(0 113)">
      <path d="M-200 -28L-212 25L-188 22L-195 32H181L211 -28L175 -24L181 -30Z"
        fill="#2a0e37" stroke="#2a0e37" strokeWidth="6"/>
      <circle cx="-154" r="11" fill="#59ff89"/>
      <text x="14" y="13" fontSize="37" letterSpacing="1" fill="white">PLAYING NOW</text>
    </g>
  </g>
}

/** The title, which falls on it, and the counter. `drawn`: the whole picture is, and not only these. */
function Picture({ at, count, playing, drawn }: Drawn & { playing: number; drawn: boolean }) {
  const id = useId()
  const hit = at - launch.slam
  const stamp = progress(at, .61, launch.title - .61)
  const pan = out(progress(at, 1.93, .62))
  const size = (.91 - pan * .38) * (1 + .72 * (1 - stamp ** 2))
  const dark = hit >= 0 || !drawn ? 0 : out(progress(at, launch.stick, .2))
  const flash = hit < 0 ? 0 : 1 - out(progress(hit, .03, .31))
  const zoom = 1 - out(progress(hit, 0, .31))
  return <svg className="ln-picture" viewBox="0 0 1066 600" preserveAspectRatio="xMinYMid meet" role="img"
    aria-label={`Big Cheese 1.0. ${fmtInt(playing)} playing now.`}>
    {drawn && <Sky id={id} at={at}/>}
    {(drawn || hit >= 0) && <Shower at={at} bare={!drawn}/>}
    <g transform={hit < 0 ? undefined : `translate(440 290) scale(${1 + zoom * .12}) translate(-440 -290)`}>
      {drawn && <Summit id={id} at={at} pan={pan}/>}
      {stamp > 0 && <g transform={`translate(${319 - 114 * pan} ${331 - 186 * pan})
        rotate(${-7 + pan * 2}) scale(${size}) translate(-300 -150)`} opacity={out(stamp)}>
        <Logo id={id} at={Math.max(.23, at - launch.badge + .47)} beta={false} narrow={false}/>
      </g>}
    </g>
    {dark > 0 && <rect x="-1000" y="-1000" width="4000" height="2600" fill="#0d0324" opacity={dark * .87}/>}
    {at > 2.13 && <Counter id={id} at={at} count={count}/>}
    {flash > 0 && <rect x="-1000" y="-1000" width="4000" height="2600" fill="#fffaba" opacity={flash * .91}/>}
  </svg>
}

function SwitchOff({ at }: { at: number }) {
  const line = progress(at, launch.line - .11, .11)
  const w = 1 - progress(at, launch.line + .1, launch.dot - launch.line - .1) ** 2
  const fade = 1 - out(progress(at, launch.dot + .17, .57))
  return <div className="ln-phosphor" style={{ opacity: line * fade }}>
    <i style={{ width: `${w * 99}%` }}/>
    <b style={{ transform: `scale(${(1 - w) * fade})` }}/>
  </div>
}

/** For who wants less motion: from each of these seconds on, the show stands as it looks at the other, and only the counter counts. */
const STILLS = [
  [launch.line, launch.end], [launch.slam, 11.62], [launch.stick, launch.stick + .2], [launch.count, launch.count + .1], [0, 1.54],
] as const
const stillAt = (at: number) => STILLS.find(([from]) => at >= from)![1]

/** 999,999: the light goes out, but for one lamp, and that is on Greg and on the cheese that is left. */
function Lamp({ at, on }: { at: number; on: Lit | null }) {
  const id = useId()
  const dark = at < launch.slam ? out(progress(at, launch.stick, .13)) : 0
  if (!dark || !on) return null
  const { x, y } = on
  const r = 3.1 * on.metre * pop(progress(at, launch.stick, .26))
  return <svg className="ln-lamp">
    <mask id={id}>
      <rect width="100%" height="100%" fill="#fff"/>
      <circle cx={x} cy={y} r={r} fill="#000"/>
    </mask>
    <rect width="100%" height="100%" fill="#0d0324" opacity={dark * .84} mask={`url(#${id})`}/>
    <path d={`M${x + r * .55} -20h${r * .22}L${x + r} ${y}H${x - r}Z`} fill="#ffe99a" opacity={dark * .15}/>
  </svg>
}

export function LaunchShow(props: LaunchShowProps) {
  const still = useStill()
  const at = still ? stillAt(props.at) : props.at
  const { run = { seed: 1, hats: [] } } = props
  const island = useIsland(props.at, run.level ?? 0, still, props.late)
  const cut = progress(at, launch.cut, launch.line - launch.cut)
  const shock = (start: number, span: number) => at < start ? 0 : 1 - out(progress(at, start, span))
  const jolt = 17 * shock(launch.press, .4) + 11 * shock(launch.title, .3) + 22 * shock(launch.slam, .58)
  const move = `translate(${jolt * Math.sin(85 * at) / 11}%, ${jolt * Math.cos(72 * at) / 6}%)`
  return <div className="ln-show">
    {at < launch.line && <div className="ln-glass" style={{
      transform: `${move} scale(${1 + jolt * .004}, ${1 + jolt * .004 - .996 * cut ** 3})`,
      filter: cut > 0 ? `brightness(${1 + cut ** 4 * 2}) saturate(${1 - cut})` : undefined,
    }}>
      {island && <island.Island g={island.g} at={at} run={run} onShown={island.onShown}>
        {(lit) => <Lamp at={at} on={lit}/>}
      </island.Island>}
      <Picture drawn={!island?.shown} at={at} playing={props.playing} count={playingNow(props.viewers, props.playing, props.at)}/>
      <div className="ln-face">{props.face}</div>
    </div>}
    {at >= launch.cut && <SwitchOff at={at}/>}
  </div>
}

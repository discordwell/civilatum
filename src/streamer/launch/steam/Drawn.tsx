import { memo, useId, type ReactNode } from 'react'
import { out, pop, progress, Wash } from '../../builds/titles/frame'
import { Paint, Rider } from '../../builds/titles/Rider'
import { SLOP } from '../../content/steam'
import pictures from '../strips/greg.webp'
import { goesAt, launch } from '../timing'
import { FOUND } from './found'

// The show's pictures where the browser cannot draw a world, and until the first one of it is there: the same beats, drawn. A sheet of 1600 by 900 that covers whatever the page gives it.

const Sky = memo(function Sky({ id, colors }: { id: string; colors: string[] }) {
  return <><defs><Wash id={id + 'sky'} colors={colors}/></defs><rect x="-800" y="-400" width="3200" height="1700" fill={`url(#${id}sky)`}/></>
})
/** Greg, as he looks on the island (strips/shoot.mjs): he chews, twice, and looks at us. */
function Ox({ x, y, k, i }: { x: number; y: number; k: number; i: number }) {
  return <svg x={x - 190 * k} y={y - 290 * k} width={380 * k} height={290 * k} viewBox={`${i * 380} 0 380 290`}><image href={pictures} width="1140" height="290"/></svg>
}
function Him({ x, y, k, at, turn = 1 }: { x: number; y: number; k: number; at: number; turn?: number }) {
  const id = useId()
  return <g transform={`translate(${x} ${y}) scale(${k * turn} ${k})`}><svg x="-210" y="-560" width="420" height="576" viewBox="-210 -300 420 576" overflow="visible"><Paint id={id}/><Rider id={id} at={at} run={false}/></svg></g>
}

const dice = (n: number): number => Math.abs((Math.sin(n * 12.9898) * 43758.5453) % 1)
const COLOURS = ['#c98b52', '#8e5a3c', '#5f7fb8', '#c7483f', '#e0d6c2', '#6f6472', '#e2b03f', '#4f8f86']
const cone = <path d="M-30 0H30V-9H19L6 -66H-6L-19 -9H-30ZM-12 -34H12L9 -48H-9Z" fill="#ee6a2c" fillRule="evenodd"/>
const flamingo = <g fill="none" stroke="#ff6fa8" strokeLinecap="round"><path d="M-6 0V-62M10 0V-60" strokeWidth="5" stroke="#d9487f"/><ellipse cx="4" cy="-84" rx="42" ry="27" fill="#ff7fb2" stroke="none"/><path d="M-30 -92C-62 -118 -16 -142 -42 -170" strokeWidth="13"/><path d="M-50 -172L-66 -158" strokeWidth="9" stroke="#3a2430"/></g>
const cube = <g><path d="M-42 0V-70L0 -52V18Z" fill="#8d9199"/><path d="M42 0V-70L0 -52V18Z" fill="#b9bcc2"/><path d="M-42 -70L0 -90L42 -70L0 -52Z" fill="#d7d9dc"/></g>
const duck = <g><path d="M-46 -26C-40 6 44 8 50 -24C52 -44 34 -40 16 -40C22 -84 -34 -88 -32 -46C-34 -36 -48 -40 -46 -26Z" fill="#ffc62e"/><path d="M-32 -58L-58 -50L-31 -46Z" fill="#f0712a"/><circle cx="-16" cy="-62" r="5" fill="#2b2127"/></g>
const sign = <g><path d="M-3 0V-150" stroke="#8b6b4c" strokeWidth="10"/><rect x="-74" y="-190" width="148" height="86" fill="#d9a566"/><text y="-153" textAnchor="middle" fontSize="34" fontWeight="800" fill="#2b2127">SIGNS</text><text y="-119" textAnchor="middle" fontSize="34" fontWeight="800" fill="#2b2127">AHEAD</text></g>
const vape = <g transform="rotate(-14)"><rect x="-90" y="-44" width="150" height="40" rx="9" fill="#23b9b0"/><rect x="60" y="-36" width="30" height="24" rx="5" fill="#22313a"/></g>
/** What is found, in the order of the list: where it stands, and how much of the sheet it takes. */
const FINDS: readonly (readonly [ReactNode, x: number, y: number, w: number, h: number])[] = [
  [flamingo, 330, 700, 130, 190], [flamingo, 470, 660, 130, 190], [cone, 560, 740, 70, 78], [cube, 690, 700, 96, 118], [cube, 850, 610, 96, 118], [sign, 1010, 640, 160, 200], [vape, 660, 640, 190, 74], [duck, 480, 800, 120, 98], [duck, 780, 800, 120, 98], [duck, 930, 760, 120, 98],
]
const GOES = [1, 2, 0, 3, 4, 5, 6, 7, 8, 9]
/** The mountain: a sheet of rubbish on the other. */
const RUBBISH = Array.from({ length: 150 }, (_, i) => {
  const u = dice(i + 1) * 2 - 1, high = 330 * (1 - Math.abs(u) ** 1.7) * Math.sqrt(dice(i * 3 + 2))
  return { x: 800 + u * 460, y: 560 - high, w: 34 + 60 * dice(i * 5 + 3), h: 20 + 34 * dice(i * 7 + 4), turn: dice(i * 11 + 5) * 70 - 35, colour: COLOURS[i % COLOURS.length]!, stays: dice(i * 13 + 6) < 0.3 }
})

/** The meadow before the mountain, and what is left of all of that at second `t`. */
function Island({ t }: { t: number }) {
  const id = useId(), greg = t >= launch.greg && t < launch.take + 0.4, quiet = t >= launch.sunk + 0.28
  const sunk = progress(t, launch.gone, launch.sunk - launch.gone) ** 2, many = RUBBISH.length + FINDS.length
  const goes = (i: number): number => 1 - pop(progress(t, goesAt(i, many), 0.13))
  return <>
    <Sky id={id} colors={['#2f6fd0', '#8fc4ef', '#dff0f7']}/>
    <path d="M-800 560H2400V1300H-800Z" fill="#7fbf4d"/>
    <path d="M250 566C520 400 1080 400 1350 566Z" fill="#6cae43"/>
    {!quiet && <g transform={`translate(0 ${560 * sunk}) scale(1 ${1 - sunk})`}>
      <path d="M330 562C520 520 620 230 800 215C980 230 1080 520 1270 562Z" fill="#6b5450"/>
      {RUBBISH.map((r, i) => {
        const k = r.stays ? 1 : Math.max(0, goes(i + FINDS.length))
        return k > 0 && <rect key={i} x={-r.w / 2} y={-r.h / 2} width={r.w} height={r.h} fill={r.colour} transform={`translate(${r.x} ${r.y}) rotate(${r.turn}) scale(${k})`}/>
      })}
    </g>}
    <path d="M-800 620C-100 560 1700 600 2400 640V1300H-800Z" fill="#8fce55"/>
    {!greg && !quiet && FINDS.map(([it, x, y], i) => {
      const k = Math.max(0, goes(GOES[i]!))
      return k > 0 && <g key={i} transform={`translate(${x} ${y}) scale(${k})`}>{it}</g>
    })}
    {!greg && FINDS.map(([, x, y, w, h], i) => t >= FOUND[i]! && t < launch.greg && <Frame key={i} x={x - w / 2} y={y - h} w={w} h={h} name={SLOP.first[i]!}/>)}
    {greg && <><Ox x={620} y={850} k={2.6} i={t > launch.greg + 0.5 ? 2 : Math.sin(t * 7) > 0 ? 0 : 1}/><Frame x={190} y={200} w={860} h={650} name={SLOP.greg}/></>}
    {quiet && <><Him x={440} y={800} k={1.05} at={t} turn={t > launch.sunk + 0.7 ? 1 : -1}/><Ox x={860} y={850} k={1.4} i={Math.sin(t * 7) > 0 ? 0 : 1}/></>}
  </>
}
const Frame = ({ x, y, w, h, name }: { x: number; y: number; w: number; h: number; name: string }) => <g>
  <path fill="none" stroke="#ffdc78" strokeWidth="5" d={[[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].map(([a, b, i, j]) => `M${a! + i! * w * 0.2} ${b}H${a}V${b! + j! * h * 0.2}`).join('')}/>
  <rect x={x} y={y - 36} width={name.length * 17 + 22} height="36" fill="#ffdc78"/><text x={x + 11} y={y - 9} fontSize="29" fontWeight="700" fill="#302125">{name}</text>
</g>

/** The last moment of it, as it is where it is live (Reveal.tsx): evening, the great peak burns, and he stands on Greg. What is upper left is left to the title. */
function Alp({ t }: { t: number }) {
  const id = useId()
  return <>
    <Sky id={id} colors={['#6468a6', '#b48cba', '#efb3ab']}/>
    <g transform="translate(150 0)">
      <path d="M700 560L930 330L1010 380L1210 60L1370 330L1450 290L1760 560Z" fill="#6a6590"/>
      <path d="M1210 60L1010 380L1100 300L1150 400L1204 290L1262 410L1330 312L1370 330Z" fill="#ffb391"/><path d="M930 330L860 400L930 372L986 404L1010 380Z" fill="#f0a79c"/>
    </g>
    {[0, 1].map((i) => <path key={i} fill={['#c9b0cf', '#e3cbd8'][i]} transform={`translate(${((t * (9 + i * 7)) % 200) - 100} ${i * 70})`}
      d="M-300 560Q-180 480 -40 530Q90 440 260 520Q400 450 560 530Q720 460 900 530Q1060 450 1230 530Q1400 470 1560 530Q1720 460 2000 560V1200H-300Z"/>)}
    <path d="M-800 860C-200 800 300 810 700 850H2400V1400H-800Z" fill="#5d7a3c"/>
    <path d="M430 1000C470 800 700 700 960 708C1260 700 1500 800 1660 1000V1400H430Z" fill="#a2492c"/>
    <Ox x={500} y={880} k={2.1} i={Math.sin(t * 7) > 0 ? 0 : 1}/>
    <Him x={1040} y={726} k={0.78} at={t}/>
  </>
}

/** On the button. */
function Button({ t }: { t: number }) {
  const id = useId(), down = t < launch.press ? 1 - (t / launch.press) ** 2 : 0, squash = t < launch.press ? 0 : Math.exp(-(t - launch.press) * 7) * Math.cos((t - launch.press) * 21)
  return <>
    <Sky id={id} colors={['#2b67c8', '#9ccdf0', '#ffe3b8']}/>
    <path d="M-800 700H2400V1300H-800Z" fill="#8fae6a"/>
    <path d="M250 900L330 740H1010L1090 900Z" fill="#17784b"/><ellipse cx="670" cy={736 - 30 * down} rx="290" ry="62" fill="#1b9b58"/><ellipse cx="670" cy={716 - 42 * down} rx="250" ry="52" fill="#44e08a"/>
    <text x="670" y={734 - 42 * down} textAnchor="middle" fontSize="58" fontWeight="900" fill="#0f3a24">PUBLISH</text>
    <g transform={`translate(0 ${-260 * down}) translate(670 716) scale(${1 + 0.15 * squash} ${1 - 0.24 * squash}) translate(-670 -716)`}><Him x={670} y={716} k={1.05} at={t}/></g>
  </>
}

export function Drawn({ t }: { t: number }) {
  return <svg className="st-drawn" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" data-drawn aria-hidden>
    {t < launch.upload ? <Button t={t}/> : t < launch.over ? <Island t={t}/> : <Alp t={t}/>}
  </svg>
}

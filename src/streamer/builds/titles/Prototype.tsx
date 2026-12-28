import { memo, type ReactNode } from 'react'
import { out, progress, Wash, type Frame } from './frame'

const Grid = memo(function Grid({ id, narrow }: Pick<Frame, 'id' | 'narrow'>) {
  return <>
    <Wash id={id} colors={['#7fa9e7', '#d3e5f8']} />
    <path fill={`url(#${id})`} d="M-1000 0H2000V289H-1000Z"/>
    <path fill="#7fa9e7" d="M-1000 5H2000V-1000H-1000Z"/>
    <path fill="#99a3b3" d="M-1000 288H2000V1600H-1000Z"/>
    <path stroke="#697482" strokeWidth="1.6" fill="none" d={
      Array.from({ length: 39 }, (_, i) => `M${475 + 30 * (i - 19)} 288l${650 * (i - 19)} 1000`).join('')
      + [289, 292, 297, 304, 314, 330, 358, 408, 500, 684].map(y => `M-1000 ${y}h3000`).join('')
    }/>
    <g transform={`translate(${narrow ? 693 : 897} 295)`}>
      <path fill="#586778" d="M-20 0h32l27 3H-9"/>
      <path fill="#2bc649" d="M-20 0v-27h28V0"/>
      <path fill="#188737" d="M8 0v-27l8 1v26"/>
      <path fill="#5bf373" d="M-20 -27l8 -1h20l8 2Z"/>
    </g>
  </>
})

function BoxCar({ at, narrow }: Pick<Frame, 'at' | 'narrow'>) {
  const drop = progress(at, 0, 0.23)
  const bounce = Math.sin(progress(at, 0.23, 0.17) * Math.PI)
  const drift = out(progress(at, 0.45, 4)) * 211
  return <g transform={narrow ? 'translate(471 476) scale(.75)' : 'translate(435 455)'}>
    <path fill="#435069" d="M-212 11L36 -27 315 1 57 44Z"/>
    <g transform={`translate(0 ${(drop ** 2 - 1) * 560 - 23 * bounce})`}>
      <path fill="#161922" d="M-183 -80h276v75h-276z"/>
      <path fill="#c2cbd9" d="M-212 -85L-95 -128 210 -101 98 -47Z"/>
      <path fill="#7a8699" d="M-212 -85L98 -47v69L-212 -23Z"/>
      <path fill="#465060" d="M98 -47L210 -101v60L98 22Z"/>
      <path fill="#121620" d="M-188 -69h23l20 83h-25Z"/>
      <ellipse cx="-148" cy="-28" rx="30" ry="44" fill="#0e1016"/>
      <ellipse cx="-171" cy="-29" rx="31" ry="44" fill="#262933"/>
      <ellipse cx="-171" cy="-29" rx="8" ry="11" fill="#444759"/>
      <path fill="#141820" d="M149 -61l27 -9q50 -2 23 77l-21 10"/>
      <ellipse cx="167" cy="-22" rx="32" ry="42" fill="#1f232e"/>
    </g>
    <g transform={`translate(${36 + drift} ${3 + drift * 0.25 + (drop ** 2 - 1) * 465 - 39 * bounce})`}>
      <ellipse cy="49" rx="65" ry="8" fill="#47546b"/>
      <g transform={`rotate(${drift * 1.3})`}>
        <path fill="#101218" d="M-6 -46Q55 -55 54 -6T0 46"/>
        <ellipse rx="36" ry="47" fill="#232632"/>
        <ellipse rx="9" ry="12" fill="#414554"/>
      </g>
    </g>
  </g>
}

function Lump({ at, narrow }: Pick<Frame, 'at' | 'narrow'>) {
  const roll = 1 - out(progress(at, 1.21, 0.68))
  const sway = 13 * Math.sin(at * 3) + 59 * Math.sin(at * 5) * roll
  const wobble = Math.sin(progress(at, 1.48, 0.54) * Math.PI * 2)
  return <g transform={`translate(${(narrow ? 465 : 437) + roll * 800 + sway} ${narrow ? 452 : 426})`}>
    <ellipse cy="91" cx="67" rx="177" ry="17" fill="#56627a"/>
    <path fill="#d59408" d="M-38 -100l68 2C131 -94 132 101 30 103L-38 100Z"/>
    <ellipse cx="-38" rx="75" ry="100" fill="#ffdd0d"/>
    <g transform={`translate(-38 0) scale(.75 1) rotate(${roll * 450 + sway * 0.57})`}>
      <path d="M0 -100L-4 0 3 0 3 -100" fill="#f9c507"/>
    </g>
    <g transform={`rotate(${wobble * 21 + sway / 3}) translate(-10 -103)`}>
      <ellipse cy="4" rx="34" ry="6" fill="#a16d0c"/>
      <circle cx="20" cy="-66" r="14" fill="#684231"/>
      <ellipse cy="-31" rx="54" ry="39" fill="#774834"/>
      <circle cx="-13" cy="-62" r="15" fill="#93563b"/>
    </g>
  </g>
}

// The five old title screens follow each other into the bin. The same drawings as the big versions.
function Trash({ at, narrow, children }: { at: number; narrow: boolean; children: ReactNode[] }) {
  const fall = progress(at, 1.24, 0.2)
  const width = narrow ? 122 : 232
  return <g transform={`translate(${narrow ? 488 : 479} ${44 + fall ** 2 * 350})`}>
    <path fill="#425572" d="M-66 374H66L52 519H-52Z"/>
    {children.map((child, i) => {
      const t = progress(at, i * 0.11 + 0.3, 0.46)
      const x = (i - 2) * width * 0.77 * (1 - t) ** 1.6 + (narrow ? 44 : 54) * (1 - t)
      const y = 194 + Math.abs(i - 2) * 12 + 26 * out(progress(at, 0.22, 0.2)) + t ** 2 * 215
      const turn = (i - 2) * 9 + t ** 2 * (i % 2 ? 95 : -95)
      return <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${(1 - t * 0.9) * width / 1066})`}>
        <rect x="-548" y="-316" width="1096" height="650" fill="#2a3748"/>
        <rect x="-548" y="-316" width="1096" height="632" fill="#fff"/>
        <svg x="-533" y="-300" width="1066" height="600" viewBox="0 0 1066 600">{child}</svg>
      </g>
    })}
    <path fill="#405069" d="M-52 518h104l102 10H-46"/>
    <path fill="#ecf2fa" d="M-68 386H68L55 519H-55Z"/>
    <path fill="#b6c2d2" d="M33 386H68L55 519H27Z"/>
    <path fill="#f9fcff" d="M-79 374H79V396H-79Z"/>
    <path stroke="#75849d" strokeWidth="9" d="M-35 415l6 84M0 415v84M35 415l-6 84"/>
    <path transform={`rotate(${-123 * (1 - progress(at, 1.14, 0.09))} -77 374)`} fill="#fbfcff"
      d="M-82 373v-15h58v-15h48v15h58v15Z"/>
  </g>
}

interface Props extends Frame {
  mouse: boolean
  joke: string
  scraps?: ReactNode[]
}

export function Prototype({ at, narrow, id, mouse, joke, scraps }: Props) {
  const x = narrow ? 291 : 87
  return <g fontFamily="Arial, sans-serif" fontWeight="400" fill="#131923">
    <Grid id={id} narrow={narrow}/>
    {mouse ? <>
      {at < 1.45 && scraps && <Trash at={at} narrow={narrow}>{scraps}</Trash>}
      {at >= 1.21 && <Lump at={at} narrow={narrow}/>}
    </> : <>
      <g transform={`translate(${narrow ? 281 : 16} 25)`} fontFamily="monospace" fontSize={narrow ? 14 : 17}
        fontWeight="bold" stroke="#172037" strokeWidth="3" paintOrder="stroke" fill="white">
        <text>v0.0.1 (DEBUG)</text>
        <text y="22">grounded = {at < 0.23 ? 'false' : 'true'}</text>
        <text y="44">wheels = 4</text>
      </g>
      <BoxCar at={at} narrow={narrow}/>
    </>}
    {(!mouse || at >= 0.43) &&
      <text x={x} y={mouse ? 138 : 194} fontSize={narrow ? 57 : 102}
        textLength={narrow ? (mouse ? 482 : 418) : (mouse ? 835 : 740)} lengthAdjust="spacingAndGlyphs">
        {mouse ? 'MOUSE GAME (1)' : 'CAR GAME (1)'}
      </text>}
    {mouse && at >= 1.86 && <text x={x + 3} y="207" fontSize={narrow ? 26 : 42}>{joke}</text>}
  </g>
}

import { memo } from 'react'
import { Logo } from './Logo'
import { Rider } from './Rider'
import { Wash, type Frame } from './frame'

// The finished game's: he on his cheese in a pasture above the clouds, as the sun comes up. No number under its name.

const Morning = memo(function Morning({ id }: { id: string }) {
  return <>
    <Wash id={id + 'sky'} colors={['#3f79bd', '#8fb6d8', '#fbd9ae', '#ffe9c4']}/>
    <radialGradient id={id + 'sun'}><stop stopColor="#fff6da"/><stop offset=".25" stopColor="#ffe7ad" stopOpacity=".85"/><stop offset="1" stopColor="#ffcf8a" stopOpacity="0"/></radialGradient>
    <Wash id={id + 'grass'} colors={['#a9bf57', '#5f8f3c', '#3c6a34']}/>
    <path d="M-1200 -800H2400V1200H-1200Z" fill="#3f79bd"/>
    <path d="M-1200 0H2400V440H-1200Z" fill={`url(#${id}sky)`}/>
    <circle cx="842" cy="318" r="330" fill={`url(#${id}sun)`}/>
    <g fill="#c3cfe6"><path d="M-300 392L-92 214L-20 268L96 150L214 292L286 246L430 392Z"/><path d="M610 392L742 262L800 306L918 180L1030 312L1104 262L1290 392Z"/></g>
    <g fill="#fffaf0"><path d="M96 150L30 219L70 210L96 238L128 208L166 236Z"/><path d="M918 180L866 236L900 228L926 252L950 224L990 262Z"/><path d="M-92 214L-134 250L-104 246L-84 262L-58 238Z"/></g>
    {/* The clouds they stand in. */}
    <path fill="#ffeeda" d="M-1200 420V386H-60Q-40 350 6 362Q40 326 92 350Q132 322 172 356Q222 338 246 372H372Q398 340 446 358Q486 330 532 362H700Q736 330 780 356Q824 322 872 352Q930 330 958 368H2400V520H-1200Z"/>
    <path fill="#fffaf2" d="M-1200 520V424Q-60 398 60 420Q104 390 158 414Q212 396 254 424H520Q566 396 618 418Q668 392 716 420Q780 402 830 426Q1100 404 2400 420V560H-1200Z"/>
    {/* The pasture, with what blooms in it. */}
    <path fill={`url(#${id}grass)`} d="M-1200 640V520Q-120 452 214 476Q520 500 700 470Q930 434 1200 462L2400 440V1200H-1200Z"/>
    <path fill="#e7d3a0" opacity=".85" d="M430 640Q508 556 700 520Q840 494 900 462L934 464Q900 506 770 540Q600 588 566 640Z"/>
    {([[74, 560, 1.15], [178, 520, .72], [262, 578, 1], [352, 530, .62], [956, 552, 1.1], [1038, 510, .7], [880, 590, .9], [22, 512, .6]] as const).map(([x, y, k]) =>
      <g key={x} transform={`translate(${x} ${y}) scale(${k})`}>
        <path d="M0 0Q-3 22 2 48" stroke="#2f5a2c" strokeWidth="4" fill="none"/>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((r) => <ellipse key={r} rx="5" ry="12" cy="-12" fill="#fffdf4" transform={`rotate(${r})`}/>)}
        <circle r="7.5" fill="#ffc93c"/>
      </g>)}
  </>
})

export function Alp({ id, at, narrow }: Frame) {
  return <>
    <Morning id={id}/>
    <g transform={narrow ? 'translate(434 430) scale(.55)' : 'translate(782 318) scale(-.8 .8)'}><Rider id={id} at={at} run={false}/></g>
    <g transform={narrow ? 'translate(323 49) rotate(-3) scale(.69 .61)' : 'translate(50 92) rotate(-4) scale(.86 .9)'}><Logo id={id} at={at} beta={false} narrow={narrow} plain/></g>
  </>
}

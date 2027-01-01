import { memo } from 'react'
import { Wash } from '../builds/titles/frame'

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

/** The sky under which he stands on the card, where the browser cannot draw his island (DrawnGame.tsx). */
export function Sky({ id }: { id: string }) {
  return <>
    <defs><Wash id={id + 'sky'} colors={['#1442be', '#00bbff', '#78fafa']}/></defs>
    <rect x="-1400" y="-1000" width="4000" height="2600" fill="#156bda"/>
    <rect x="-1400" y="-96" width="4000" height="830" fill={`url(#${id}sky)`}/>
    <Clouds/>
    <g transform="translate(431 291)" fill="#fffca9" opacity=".2">{rays}</g>
    {Array.from({ length: 43 }, (_, i) => <path key={i} d={star} fill="#fffee8"
      transform={`translate(${(71 + i * 199) % 1066} ${(13 + i * 123) % 600}) scale(${(.28 + .31 * Math.sin(12 + i)) * (i % 4 === 0 ? 1.64 : .87)})`}/>)}
  </>
}

import { Helmet, Wheel } from '../builds/titles/Rider'
import { out, pop, progress } from '../builds/titles/frame'
import pictures from './strips/greg.webp'
import { COMES, launch } from './timing'

// Greg in the drawn show, for chat calls him in it too: what he does on the island (island/greg.ts), in five pictures taken there.

const CELL = { w: 380, h: 290 }, SIZE = .68
/** Where he hangs on his cloud, on LaunchShow's sheet; and the cheese that is left. */
const CLOUD = { x: 694, y: 164 }, LEFT = { x: 678, y: 294 }

function Picture({ i, x, y, tall = 1 }: { i: number; x: number; y: number; tall?: number }) {
  return <g transform={`translate(${x} ${y + CELL.h * SIZE / 2}) scale(${SIZE} ${SIZE * tall})`}>
    <svg x={-CELL.w / 2} y={-CELL.h} width={CELL.w} height={CELL.h} viewBox={`${i * CELL.w} 0 ${CELL.w} ${CELL.h}`}>
      <image href={pictures} width={CELL.w * 5} height={CELL.h}/>
    </svg>
  </g>
}

/** He drifts in, chews, lets himself down onto the last cheese; and the helmet comes down on him. `id`: of the mouse's paints (Summit.tsx). */
export function Ox({ id, at }: { id: string; at: number }) {
  const hit = at - launch.slam
  if (at < 3) return null
  if (hit >= 0) {
    const hop = hit > .8 ? Math.abs(Math.sin(hit / .4 * Math.PI)) * 11 : 0
    const fall = progress(at, COMES.helmet - .45, .45)
    return <>
      <Picture i={fall < 1 ? 3 : 4} x={LEFT.x + 12} y={250 - hop} tall={1 - .34 * Math.exp(-hit * 5) * Math.cos(hit * 19)}/>
      {fall > 0 && fall < 1 && <g transform={`translate(${LEFT.x + 12} ${-120 + 336 * fall ** 2 - hop}) rotate(${300 * (1 - fall)}) scale(.36)`}><Helmet id={id}/></g>}
    </>
  }
  const comes = 1 - out(progress(at, 3, 2.1)), goes = progress(at, launch.slam - .36, .36)
  const lamp = pop(progress(at, launch.stick, .26))
  const since = at - COMES.cheese
  const high = since < 0 ? -since * 900 : 22 * Math.exp(-since * 5) * Math.abs(Math.sin(since * 10))
  return <>
    {lamp > 0 && at >= launch.stick && <g fill="#ffe99a" opacity=".26">
      <circle cx="690" cy="218" r={176 * lamp}/>
      <path d="M756 -20H806L865 210L517 190Z"/>
    </g>}
    {since > -.5 && <g transform={`translate(${LEFT.x} ${LEFT.y - high}) scale(.44) rotate(${-14 + 26 * Math.exp(-Math.max(0, since) * 4) * Math.sin(since * 17)})`}>
      <Wheel id={id}/>
    </g>}
    <Picture i={at >= launch.stick ? 2 : Math.sin(at * 7) > 0 ? 0 : 1} x={CLOUD.x + 560 * comes} y={CLOUD.y - 40 * comes + 5 * Math.sin(at * 1.9) + 60 * goes ** 2}/>
  </>
}

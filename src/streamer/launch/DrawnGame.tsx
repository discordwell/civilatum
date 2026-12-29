import { useId } from 'react'
import { Rider } from '../builds/titles/Rider'
import { still } from '../builds/titles/frame'
import type { Look } from '../world/types'
import { SHEET } from './sheet'
import { Sky } from './Sky'

/** The finished game on the card where the browser cannot draw it: he on his cheese under the drawn show's sky, on his spot. */
export function DrawnGame({ spot }: { spot: NonNullable<Look['spot']> }) {
  const id = useId()
  const high = (spot.foot - spot.top) * .84
  return <div className="ln-drawn-game" aria-hidden>
    <svg viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} preserveAspectRatio="xMidYMid slice"><Sky id={id} at={still}/></svg>
    <svg viewBox="-210 -300 420 576" style={{ left: spot.x, top: spot.foot - high, height: high }}><Rider id={id} at={still} run={false}/></svg>
  </div>
}

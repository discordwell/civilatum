import { drawTop, shuffled, stepTop } from '../../hats/works'
import type { Shot, Sink, State, World } from '../../types'
import { drawPocket } from './draw'
import { plain, stepPocket } from './rules'

export { gift, gifts } from './home'
export { drawStuck, roundAt } from './draw'
export { giftsOf, out, stick } from './rules'

/** After his hats, at the end of a tick: what he carries does what it can, and asks the ride for it in the next one (State.carry). */
export function stepCarried(w: World, s: State, squeaked: boolean): void {
  if (s.ride.kind !== 'wheel') return void (s.carry &&= undefined)
  const c = plain()
  stepPocket(w, s, c)
  const works = stepTop(w, s, c, squeaked)
  // They all lie about: now is the moment to change places.
  // Where no hat works (MapDef.wears) he has them on again as he had them.
  if (s.fall && s.tick === s.fall.still && !w.map.wears) shuffled(s)
  s.carry = works || s.gifts?.in ? c : undefined
}

export function drawCarried(sink: Sink, s: State, shot: Shot): void {
  drawPocket(sink, s, shot)
  drawTop(sink, s, shot)
}

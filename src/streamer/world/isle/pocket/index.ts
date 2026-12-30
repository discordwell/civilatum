import type { State, World } from '../../types'
import { plain, stepPocket } from './rules'

export { gift } from './home'
export { drawPocket, drawStuck, roundAt } from './draw'
export { giftsOf, out, stick } from './rules'

/** After his hats and before everybody else of the next tick: what he carries does what it can, and asks the ride for it (State.carry). */
export function stepCarried(w: World, s: State): void {
  if (s.ride.kind !== 'wheel') return void (s.carry &&= undefined)
  const c = plain()
  stepPocket(w, s, c)
  s.carry = s.gifts?.in ? c : undefined
}

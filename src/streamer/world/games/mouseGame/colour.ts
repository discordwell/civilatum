import type { Sink } from '../../../deadwatch/ending/mesh'
import { clouded, KEPT, plainly } from '../../draw/kept'

// In the style `grey` nothing has a colour but what is drawn with one of the pale materials, ten more than its own. At the end of round
// four colour runs over the world, and what had one before must not lose it until the colour is there: what is drawn like the storm is
// never a plan.

let grey = true
/** Called before a picture is drawn. */
export const inGrey = (yes: boolean): void => { grey = yes }

/** What has been written since `from` keeps its colour where nothing else has one. */
export function coloured(k: Sink, from: number): void {
  for (let i = from; i < k.n; i += 10) {
    const stuff = plainly(k.data[i + 9]!)
    if (!grey) k.data[i + 9] = clouded(stuff)
    // Somebody of the workshop says it in the number that says who he is.
    else if (stuff < -500) k.data[i + 9] = stuff + KEPT
    else k.data[i + 9] = stuff < 10 ? stuff + 10 : stuff < 20 ? stuff : 10
  }
}

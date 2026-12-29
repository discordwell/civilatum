import type { Sink } from '../../../deadwatch/ending/mesh'

// In the style `grey` nothing has a colour but what is drawn with one of the pale materials, ten more than its own. At the end of round
// four the whole world gets its colours; then they are what they are again.

let grey = true
/** Called before a picture is drawn. */
export const inGrey = (yes: boolean): void => { grey = yes }

/** What has been written since `from` keeps its colour where nothing else has one. */
export function coloured(k: Sink, from: number): void {
  if (!grey) return
  for (let i = from; i < k.n; i += 10) {
    const stuff = k.data[i + 9]
    k.data[i + 9] = stuff < 10 ? stuff + 10 : stuff < 20 ? stuff : 10
  }
}

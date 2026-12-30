import { flamingoOf, type Mould } from './figures/flamingo'
import { at, type Frame, type Sink, type View } from './paint'

/** `mould`: 0 it looks ahead, 1 it looks for something on the ground, 2 it is asleep on one leg. */
interface Plastic extends View { turn?: number, nod?: number, wobble?: number, mould?: number, seed?: number, left?: number, up?: number, shut?: number, lamp?: number }
const MOULDS: readonly Mould[] = ['up', 'stoops', 'sleeps']
/** Garden plastic (figures/flamingo.ts). */
export function flamingo(s: Sink, f: Frame, { turn = 0, nod = 0, wobble = 0, mould = 0, seed = 0, left = 0, up = 0, shut = mould === 2 ? 1 : 0, lamp }: Plastic = {}) {
  const head = flamingoOf(s, at(f, [0, 0, 0], 0, wobble), { turn, nod, mould: MOULDS[mould], mien: { seed, gaze: [left, up], shut, lamp } })
  return { crown: at(head, [0, 0.335, 0]) }
}
export function flock(s: Sink, f: Frame, p: Plastic = {}) {
  return [-2, -1, 0, 1, 2].map(i => flamingo(s, at(f, [0, 0, i * 1.794]), { seed: i + 2, ...p }))
}

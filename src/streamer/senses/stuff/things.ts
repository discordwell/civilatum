// Everything he can wear, by its name.
import { parrot } from './parrot'
import { sign } from './sign'
import type { StuffId, Thing } from './types'

const none = (id: StuffId): Thing => ({ id, paint: () => ({}), Drawing: () => null })

export const THINGS: Record<StuffId, Thing> = {
  parrot,
  hat: none('hat'),
  violin: none('violin'),
  fish: none('fish'),
  gong: none('gong'),
  sign,
  fog: none('fog'),
  cardboard: none('cardboard'),
  lamp: none('lamp'),
  horse: none('horse'),
}

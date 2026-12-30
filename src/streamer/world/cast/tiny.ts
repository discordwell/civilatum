import { type Frame, type Sink } from './paint'
import { kart } from './figures/rides'
import { race, type RacePose } from './race'

export function tinyDuck(s: Sink, f: Frame, p: RacePose = {}) {
  return race(s, f, p, 5, [0.991, 0.87, 0.462, 0.744], kart)
}

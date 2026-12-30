import type { Hat } from '../types'
import { glove } from './glove'
import { boxHat, cube, dad, goggles, golden, ten, wagon, wedge } from './lost'
import { anvil, bowl, brush, lamp, light, pancakes, storm, teapot } from './odd'
import { bowler, cowboy, crown, party, sombrero, tinier, tiny, viking } from './sunday'
import { cuckoo, disco, duck, jack, spinner, wind } from './toys'

export const hats: readonly Hat[] = [
  storm, cowboy, bowl, crown, pancakes, duck,
  wedge, spinner, teapot, viking, lamp, party,
  wagon, boxHat, golden, goggles, dad, ten,
  light, bowler, brush, anvil, disco, cuckoo,
  sombrero, cube, wind, jack, tiny, tinier,
  glove,
]

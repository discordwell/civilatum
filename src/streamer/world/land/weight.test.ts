import { setFlagsFromString } from 'node:v8'
import { runInNewContext } from 'node:vm'
import { expect, it } from 'vitest'
import { MAPS } from '../maps'
import type { World } from '../types'
import { buildNow } from './build'

// Whoever lives on a map holds on to his site, and through it to everything the building has in hand: the alp had kept 380 MB of scratch paper for as long as it was played (2027-01-01).
it('lets go of what was only needed for building', () => {
  setFlagsFromString('--expose-gc')
  const gc = runInNewContext('gc') as () => void, held = (): number => { gc(); gc(); return process.memoryUsage().arrayBuffers / 1e6 }
  const before = held(), worlds: World[] = [buildNow(MAPS.alp!)], much = held() - before
  const own = worlds[0]!.blocks.reduce((n, b) => n + b.packed.byteLength, 0) / 1e6
  expect(worlds[0]!.actors.length).toBeGreaterThan(50)
  // Its blocks, and about as much again for what is solid, the land and the parts that are stamped many times.
  expect(much).toBeLessThan(own * 2.2)
}, 60_000)

import { box, hex, turned } from '../../../deadwatch/ending/mesh'
import { mix, rise } from '../../land/noise'
import { beyond } from '../../land/patch'
import { STUFF, type Place } from '../../types'

const grey = [0xb9c2cf, 0xb4bdca, 0xbec6d2].map(hex)

/** CAR GAME (1): the grey plate with its studs. Everything begins here. A slab of 16 by 11 tiles, 128 m by 88, its top at 4 m. */
export const plate: Place = {
  id: 'plate', file: 'CAR GAME (1)', x: 0, z: 235, rx: 78, rz: 60,
  // Under the slab the land keeps out of the way; round it the grass is a kerb lower.
  land(x, z, y) {
    const under = rise(0, 4, 64 - Math.abs(x)) * rise(0, 4, z - 191) * rise(-2, 1, 279 - z)
    return mix(y, mix(Math.min(y, 3.7), Math.min(y, 2.6), under), beyond(x, z))
  },
  build(site) {
    site.draw((s) => {
      for (let i = 0; i < 16; i++) for (let j = 0; j < 11; j++)
        box(s, turned([-60 + i * 8, 3.5, 195 + j * 8], 0), [3.97, 0.5, 3.97], grey[(i * 5 + j * 3) % 3], STUFF.studs)
      box(s, turned([0, 3.46, 235], 0), [63.9, 0.46, 43.9], hex(0x939daf))
      for (let i = 0; i < 6; i++) box(s, turned([-50 + i * 20, 1, 276], 0), [0.6, 2.4, 0.6], grey[1])
    }, { solid: true, floor: 'plate', seen: 900 })
    site.spot('view', 0, 266, Math.PI / 2, 4)
  },
}

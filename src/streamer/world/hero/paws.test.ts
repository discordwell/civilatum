import { expect, it } from 'vitest'
import { len, Sink } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create } from '../ride/engine'
import { park } from '../ride/park'
import type { V3, Wheel } from '../types'
import { framesOf } from './bones'
import { wheel } from './wheel'

const field = buildNow({ ...park, id: 'field', half: 200, sea: null, level: { grass: () => 0 }, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build: undefined, start: { at: [0, 0, 0], yaw: 0 } })

it('on the alp no paw of his hangs between his belly and his feet, at any pace, however he leans, seen from wherever', () => {
  // From beside him his near arm was lost in the fur of his belly, and out of it hung a pink paw, in five pictures of 66 (two art directors, 2027-01-02). `paws.check.ts` asks the same of what is drawn, and of real rides.
  const bad: string[] = []
  for (let side = 0; side < 12; side++) {
    const s = create(field, { seed: 1, ride: 'wheel', at: field.map.start }), r = s.ride as Wheel, m = new Sink(), a = (side * Math.PI) / 6
    for (const v of [0, 1.2, 3, 6, 9, 13]) for (const lean of [-0.3, -0.12, 0, 0.12, 0.3]) for (let n = 0; n < 6; n++) {
      Object.assign(r, { v, lean, leanV: 0, turn: r.turn + (v * 9) / 60 / r.radius })
      s.tick += 9
      const [x, y, z] = r.at, shot = lens({ at: [x + 11 * Math.cos(a), y + 4.8, z + 11 * Math.sin(a)], aim: [x, y + 3, z], up: [0, 1, 0], wide: 0.75 }, 1600, 900)
      m.clear()
      wheel(m, s, r, field, shot)
      // What he was doing with them a moment ago he may still be on his way from.
      if (n < 3) continue
      const f = framesOf(m)!, see = (p: V3) => shot.see(p)!, chest = see(f[4]!.o), unit = see([f[4]!.o[0], f[4]!.o[1] + len(f[4]!.x), f[4]!.o[2]]).y - chest.y
      for (const paw of [5, 6]) {
        const at = see(f[paw]!.o), [aside, under] = [Math.abs((at.x - chest.x) / unit), (at.y - chest.y) / -unit]
        if (aside < 0.42 && under > 0.05) bad.push(`${side * 30} degrees round, ${v} m/s, lean ${lean}: paw ${paw} ${aside.toFixed(2)} aside and ${under.toFixed(2)} under his middle`)
      }
    }
  }
  expect(bad).toEqual([])
})

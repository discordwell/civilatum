import { expect, it } from 'vitest'
import { atIn, FLOATS, len, mix3, Sink } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { lens } from '../land/lens'
import { create } from '../ride/engine'
import { newMind } from '../ride/mind'
import { park } from '../ride/park'
import type { V3, Wheel } from '../types'
import { framesOf, MARK } from './bones'
import { relative } from './frame'
import { wheel } from './wheel'

const field = buildNow({ ...park, id: 'field', half: 200, sea: null, level: { grass: () => 0 }, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build: undefined, start: { at: [0, 0, 0], yaw: 0 } })

/** He as he is on the alp: his legs and his tail are others there than on the island. */
const rider = () => ({ ...create(field, { seed: 1, ride: 'wheel', at: field.map.start }), map: 'alp' })

it('on the alp no paw of his hangs between his belly and his feet, at any pace, however he leans, seen from wherever', () => {
  // From beside him his near arm was lost in the fur of his belly, and out of it hung a pink paw, in five pictures of 66 (two art directors, 2027-01-02). `paws.check.ts` asks the same of what is drawn, and of real rides.
  const bad: string[] = []
  for (let side = 0; side < 12; side++) {
    const s = rider(), r = s.ride as Wheel, m = new Sink(), a = (side * Math.PI) / 6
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

it('on the alp no knee of his stands before his chin while he looks down at the low edge, seen from before him', () => {
  // A leg came straight out of his mouth (two art directors, 2027-01-02): in one picture of seventeen as he rode.
  const bad: string[] = []
  for (const side of [-2, -1, 0, 1, 2]) for (const over of [-0.7, 0.7]) {
    const s = rider(), r = s.ride as Wheel, m = new Sink(), a = (side * Math.PI) / 7
    for (let n = 0; n < 60; n++) {
      Object.assign(r, { v: 3.4, lean: over * 0.56, leanV: 0, turn: r.turn + 13.6 / 60 / r.radius })
      s.tick += 4
      if (r.body) Object.assign(r.body, { over: over * 0.9, mind: { ...(r.body.mind ?? newMind()), over, mid: over, head: over, most: Math.abs(over) } })
      const [x, y, z] = r.at, shot = lens({ at: [x + 11 * Math.cos(a), y + 3.4, z + 11 * Math.sin(a)], aim: [x, y + 3, z], up: [0, 1, 0], wide: 0.75 }, 1600, 900)
      m.clear()
      wheel(m, s, r, field, shot)
      if (n < 20) continue
      const f = framesOf(m)!, see = (p: V3) => shot.see(p)!, chest = f[4]!, unit = Math.abs(see([chest.o[0], chest.o[1] + len(chest.x), chest.o[2]]).y - see(chest.o).y), chin = see(atIn(f[0]!, [0.3, -0.56, 0]))
      for (const knee of [16, 19]) {
        const at = see(f[knee]!.o)
        if (Math.abs(at.x - chin.x) < 0.4 * unit && (at.y - chin.y) / unit < 0.05) bad.push(`${side * 26} degrees round, tick ${n}: ${((at.y - chin.y) / unit).toFixed(2)} under his chin`)
      }
    }
  }
  expect(bad).toEqual([])
})

it('on the alp nobody sees his bare tail between his legs when he turns round to us', () => {
  // It went down for whoever stands behind him, and from before its root hung there, pink (a stranger, 2027-01-02).
  const bad: string[] = []
  for (const side of [-3, -2, -1, 0, 1, 2, 3]) for (const is of ['you', 'grins', 'laughs'] as const) {
    const s = rider(), r = s.ride as Wheel, m = new Sink(), a = (side * Math.PI) / 9
    for (let n = 0; n < 40; n++) {
      Object.assign(r, { v: 7, lean: 0, leanV: 0, turn: r.turn + 28 / 60 / r.radius })
      s.tick += 4
      if (r.body) r.body.mind = { ...(r.body.mind ?? newMind()), is, at: 40, lasts: 120, nth: 3, over: 0, mid: 0, head: 0, most: 0 }
      const [x, y, z] = r.at, shot = lens({ at: [x + 11 * Math.cos(a), y + 2, z + 11 * Math.sin(a)], aim: [x, y + 3, z], up: [0, 1, 0], wide: 0.75 }, 1600, 900)
      m.clear()
      wheel(m, s, r, field, shot)
      if (n < 20) continue
      const f = framesOf(m)!, see = (p: V3) => shot.see(p)!, chest = see(f[4]!.o), unit = Math.abs(see([f[4]!.o[0], f[4]!.o[1] + len(f[4]!.x), f[4]!.o[2]]).y - chest.y), sole = Math.max(see(f[7]!.o).y, see(f[8]!.o).y)
      for (let b = 21; b < 40; b++) {
        const at = see(f[b]!.o)
        // Under his belly, over his soles, and between his thighs.
        if (at.far > chest.far && Math.abs(at.x - chest.x) < 0.3 * unit && at.y > chest.y + 0.5 * unit && at.y < sole) bad.push(`${side * 20} degrees round, ${is}, tick ${n}: ring ${b - 21} of his tail`)
      }
    }
  }
  expect(bad).toEqual([])
})

it('on the alp no arm of his is in his open mouth, however he screams', () => {
  // The round end of his own arm lay on his tongue when the hen had him by the cheek (two art directors, 2027-01-02): in the film in one of eleven pictures in which his mouth was open.
  const bad: string[] = []
  let open = 0
  for (let side = 0; side < 12; side++) for (const lean of [-0.3, 0, 0.3]) {
    const s = rider(), r = s.ride as Wheel, m = new Sink(), a = (side * Math.PI) / 6
    Object.assign(r, { v: 6, lean, leanV: 0 })
    s.act = { kind: 'flee', tick: s.tick }
    for (let n = 0; n < 50; n++) {
      r.turn += 24 / 60 / r.radius
      s.tick += 2
      const [x, y, z] = r.at
      m.clear()
      wheel(m, s, r, field, lens({ at: [x + 9 * Math.cos(a), y + 3, z + 9 * Math.sin(a)], aim: [x, y + 3, z], up: [0, 1, 0], wide: 0.75 }, 1600, 900))
      let i = 0
      while (m.data[i + 9] !== MARK) i += 3 * FLOATS
      // What the painter is told of his mouth, and where his jaw is then (draw/mien.ts).
      const gape = m.data[i + 8]!, f = framesOf(m)!
      if (n < 8 || gape < 0.3) continue
      open++
      for (const arm of [9, 12]) for (let k = 0; k <= 12; k++) {
        const u = k / 6, j = Math.min(1, Math.floor(u)), [ahead, up, aside] = relative(f[0]!, mix3(f[arm + j]!.o, f[arm + j + 1]!.o, u - j))
        if (ahead > 0.42 && ahead < 0.85 && Math.abs(aside) < 0.2 && up < -0.27 && up > -0.16 - (ahead - 0.02) * Math.tan(0.17 + 0.43 * gape)) bad.push(`${side * 30} degrees round, lean ${lean}, tick ${n}: ${arm === 9 ? 'left' : 'right'} arm, ${u.toFixed(1)} of the way`)
      }
    }
  }
  expect(open).toBeGreaterThan(300)
  expect(bad).toEqual([])
})

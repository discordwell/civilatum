import { expect, it } from 'vitest'
import { dot, FLOATS, Sink, sub, unit } from '../../deadwatch/ending/mesh'
import { buildNow } from '../land/build'
import { create, step } from '../ride/engine'
import { eyeOf } from '../ride/eye'
import { park } from '../ride/park'
import type { Input, State, V3, Wheel } from '../types'
import { framesOf, MARK } from './bones'
import { shot } from './demo'
import { wheel } from './wheel'

// In 34 pictures of 44 he had looked at us, whatever he was about: whoever stood before him he looked at, and the pose was not asked (two art directors, 2027-01-01). Where his eyes really go hangs on the mind (ride/mind.ts), the pose (mind.ts), and on
// what the bones hand to the painter (rig.ts); so that is what is asked here, in a field as level as the alp.

const field = buildNow({ ...park, id: 'field', half: 400, sea: null, level: { grass: () => 0 }, land: () => 0, paint: () => ({ floor: 'grass' }), places: [], roads: [], waters: [], build: undefined, start: { at: [-300, 0, 0], yaw: 0 } })

interface Look { /** Degrees between where his eyes go and whoever looks at him. */ off: number; /** Degrees his eyes go down. */ down: number; /** Which way his head looks. */ head: V3 }
function rides(): { s: State; r: Wheel; go(n: number, key: Input): Look[] } {
  const s = create(field, { seed: 1, ride: 'wheel', at: field.map.start }), m = new Sink(), r = s.ride as Wheel
  const look = (): Look => {
    const e = eyeOf(field, s)
    m.clear()
    wheel(m, s, r, field, { ...shot, ...e })
    const head = framesOf(m)![0]!, axes = [head.x, head.y, head.z].map(unit)
    let i = 0
    while (Math.abs(m.data[i + 9]! - MARK) > 0.01) i += FLOATS
    const at = (k: number): number => m.data[i + (2 + Math.floor(k / 3)) * FLOATS + 6 + (k % 3)]!
    const way = unit([0, 1, 2].map((k) => axes[0]![k]! * at(0) + axes[1]![k]! * at(1) + axes[2]![k]! * at(2)) as unknown as V3)
    return { off: Math.acos(Math.min(1, dot(way, unit(sub(e.at, head.o))))) * 57.3, down: -Math.asin(way[1]) * 57.3, head: axes[0]! }
  }
  return { s, r, go: (n, key) => Array.from({ length: n }, () => { step(field, s, key); return look() }) }
}
const part = (all: readonly Look[], is: (l: Look) => boolean): number => all.filter(is).length / all.length

it('rolling along he looks where he goes, and now and then at us', () => {
  const all = rides().go(900, { drive: 1 })
  expect(part(all, (l) => l.off < 12)).toBeLessThan(0.45)
  expect(part(all, (l) => l.off < 12)).toBeGreaterThan(0.02)
  expect(part(all, (l) => l.off > 40)).toBeGreaterThan(0.4)
})

it('when it begins to tip his eyes are down at the low side before his head is; and when he has saved it he finds us', () => {
  for (const side of [1, -1]) {
    const { s, r, go } = rides()
    go(200, { drive: 1 })
    // With nothing else on his mind.
    Object.assign(r.body!.mind!, { is: 'road', at: 0, lasts: 400 })
    go(12, { drive: 1 })
    const was = go(1, { drive: 1 })[0]!, over = go(34, { drive: 1, lean: side }), first = (is: (l: Look) => boolean): number => { const i = over.findIndex(is); return i < 0 ? Infinity : i }
    const eyes = first((l) => l.down > was.down + 15), head = first((l) => dot(l.head, was.head) < Math.cos(6 / 57.3))
    expect(eyes, 'his eyes go down').toBeLessThan(20)
    expect(head - eyes, 'and his head after them').toBeGreaterThanOrEqual(3)
    const back: Look[] = []
    for (let i = 0; i < 90; i++) back.push(...go(1, { drive: 1, lean: r.lean * side > 0.04 ? -side : 0 }))
    expect(s.fall).toBeFalsy()
    expect(back.filter((l) => l.off < 12).length, 'he looks at us').toBeGreaterThan(20)
  }
})

it('down from a long jump he laughs', () => {
  const { r, go } = rides()
  go(240, { drive: 1 })
  go(60, { drive: 1, jump: true })
  let air = 0
  for (let i = 0; i < 200 && (r.air || !air); i++) { go(1, { drive: 1 }); air = Math.max(air, r.air) }
  expect(air, 'ticks in the air').toBeGreaterThan(20)
  go(4, { drive: 1 })
  expect(['laughs', 'glad']).toContain(r.body!.mind!.is)
})

it('weaving along he does not grin at us every time', () => {
  const { r, go } = rides()
  let grins = 0, was = -1
  for (let t = 0; t < 1800; t++) {
    go(1, { drive: 1, lean: Math.sin(t / 17) > 0.2 ? 1 : Math.sin(t / 17) < -0.2 ? -1 : 0 })
    const { is, nth } = r.body!.mind!
    if (nth !== was && is === 'grins') grins++
    was = nth
  }
  expect(grins).toBeGreaterThan(0)
  expect(grins).toBeLessThan(8)
})

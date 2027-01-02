import { expect, it } from 'vitest'
import { box, hex, WORLD, type Sink, type V3 } from '../../deadwatch/ending/mesh'
import type { Prop } from '../types'
import type { GL, Pass } from './gpu'
import { copies, NEARBY } from './still'
import type { Goings } from './way'

// Regression (two art directors, 2027-01-02): one mesh of the hens' wire, a hand's breadth before the lens, stood in a clear sky as a bent black pipe. Of wire goes what is right before the lens (surface.ts, `goes` below 0), but the card was only told of wire that hid him, and this one stood beside him.
it('tells the card of wire before the lens also where it hides nobody, and of a board only where it does', () => {
  const told: number[][] = [], calls: Record<string, unknown> = { uniform2fv: (_: unknown, v: Float32Array) => void told.push([...v.slice(0, 2)]), getExtension: () => null }
  const card = new Proxy({}, { get: (_, k) => calls[String(k)] ?? (/^[A-Z0-9_]+$/.test(String(k)) ? 1 : () => ({})) }) as GL
  const pass = { use() {}, at: (name: string) => (name === 'goes' ? name : null), int() {} } as unknown as Pass
  const hidden = (thins: true | undefined, goes: number): number => {
    const prop = { id: `panel ${thins} ${goes}`, thins, draw: (s: Sink) => box(s, WORLD, [2, 2, 0.05], hex(0x707070)), seen: 200 } as unknown as Prop
    told.length = 0
    const all = copies(card, [{ prop, n: 1, place: Uint8Array.of(255), at: Float32Array.from([3, 0, 1, 1, 0, 0, 0, 1, 0, 0, 0, 1, 1, 1, 1]) }], true, undefined, true)
    all.draw(pass, new Float64Array(0), [0, 1.5, 0] as V3, NEARBY, { triangles: 0, calls: 0 }, { goes: { of: () => goes, far: () => 9 } as unknown as Goings })
    return told.at(-1)?.[1] ?? 0
  }
  expect(hidden(true, 0)).toBeLessThan(0)
  expect(hidden(true, 0.5)).toBeCloseTo(-0.5)
  expect(hidden(undefined, 0)).toBe(0)
  expect(hidden(undefined, 0.5)).toBeCloseTo(0.5)
})

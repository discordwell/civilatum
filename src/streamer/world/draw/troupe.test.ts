import { expect, it } from 'vitest'
import { Sink, type V3 } from '../../deadwatch/ending/mesh'
import { jackdaw, standing } from '../alp/folk/jackdaw'
import { planes, viewOf } from './eye'
import type { GL, Pass } from './gpu'
import { oneOf, troupe, type One } from './troupe'
import { goings } from './way'

/** A card that does nothing, and a program of it. */
const card = new Proxy({}, { get: (_, k) => (k === 'getExtension' ? () => null : /^(get.*Parameter|isContextLost)$/.test(String(k)) ? () => k !== 'isContextLost' : /^[A-Z0-9_]+$/.test(String(k)) ? 1 : () => ({})) }) as GL, pass = { use() {}, at: () => null, int() {} } as unknown as Pass
const SUN: V3 = [0.5, 0.6, 0.6]

// Regression (two art directors, 2027-01-02, "the jackdaw is made of chips"): which net she came in was asked of how many points she has in the picture, so in a small one she had a third of her feathers, each as large as a hand, until she filled it, and changed before one's eyes.
it('the jackdaw has all her feathers from five wheels on, in a small picture too, and keeps them as long as one sees her', () => {
  const all = troupe(card, () => null), me = {}
  all.lives('alp')
  for (const _ of all.load()) void _
  let was: One | undefined
  const sink = new Sink()
  /** Her triangles, standing so many metres before the lens. */
  const seen = (far: number, aside = 0): number => {
    sink.clear()
    jackdaw(sink, { frame: standing([far, 0, aside], 0.4), flies: 0, flap: 0, works: 0, look: [0, 0, 0], reach: 0, gape: 0, shut: 0, me, now: 1 })
    was = oneOf(sink.data, 0, was)!
    const view = viewOf({ at: [0, 2, 0], aim: [10, 2, 0], up: [0, 1, 0], wide: 0.514 }, 16 / 9), cost = { triangles: 0, calls: 0 }
    const fill = (): void => all.fill([was!], 1, { view, see: planes(view.vp), height: 540, him: [8, 2, 0], sun: SUN, slow: false, goes: goings() })
    fill()
    while (all.lacks()) fill()
    all.show(pass, () => {}, false, cost)
    return cost.triangles
  }
  const far = seen(32), near = seen(5)
  expect(near).toBeGreaterThan(far * 2)
  seen(32, 300)
  // She comes nearer, and goes away again.
  expect([32, 20].map((d) => seen(d))).toEqual([far, far])
  expect([14, 10, 7, 12, 20, 32].map((d) => seen(d))).toEqual(Array(6).fill(near))
  // Once she has been out of the picture nobody can tell.
  seen(32, 300)
  expect(seen(32)).toBe(far)
})

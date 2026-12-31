import { expect, it } from 'vitest'
import { box, WORLD } from '../../deadwatch/ending/mesh'
import { soft, softNow, softOver } from '../fx/memory'
import type { Actor, Shot, State, World } from '../types'
import { keep, Moving } from './kept'

// Smoke of somebody near the eye was only there in every fourth picture: in the others he kept his drawing, and what he had said besides was gone (2026-12-31).
it('whoever keeps his drawing for a few ticks keeps his smoke as well', () => {
  let drawn = 0
  const actor: Actor<number> = { id: 'fire', at: [0, 0, 0], begin: () => 0, step() {}, draw(_me, sink) {
    drawn++
    box(sink, WORLD, [1, 1, 1], [1, 1, 1])
    for (let i = 0; i < 5; i++) soft({ at: [0, i, 0], size: 1, tint: [1, 1, 1], thick: 0.5, odd: 0 })
  } }
  const s = { tick: 100 } as State, shot = { at: [9, 2, 0], aim: [0, 0, 0] } as unknown as Shot
  const seen = Array.from({ length: 12 }, () => {
    softOver()
    keep(actor, 0, new Moving(), s, shot, {} as World)
    s.tick++
    return softNow().length
  })
  expect(seen).toEqual(Array(12).fill(5))
  expect(drawn).toBeLessThan(12)
})

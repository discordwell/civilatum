import { expect, test } from 'vitest'
import { Sink } from '../../deadwatch/ending/mesh'
import { softNow, softOver } from '../fx/memory'
import { smoke } from '../isle/pocket/smoke'
import type { Actor, State, World } from '../types'
import { keep } from './kept'
import { lens } from './lens'

// Whoever keeps his drawing for a few pictures kept only its corners: the smoke he had made was there in one picture and not in the next (2026-12-31).
test('the smoke of somebody whose drawing is kept is there in every picture', () => {
  const him = { id: 'x', at: [0, 0, 0], begin: () => 0, step() {}, draw: (_: unknown, m: Sink) => { m.corner(0, 0, 0, 0, 1, 0, [1, 1, 1], 0); smoke([0, 1, 0], 1, [1, 1, 1], 0.5) } } as unknown as Actor
  const s = { tick: 0 } as State, shot = lens({ at: [-30, 5, 0], aim: [0, 0, 0], up: [0, 1, 0], wide: 0.9 }, 800, 450)
  for (let i = 0; i < 8; i++) {
    softOver()
    keep(him, 0, new Sink(), s, shot, {} as World)
    expect(softNow().length).toBe(1)
    s.tick += i % 2
  }
  softOver()
})

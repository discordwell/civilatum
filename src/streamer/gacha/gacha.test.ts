// The engine decides a ball's prize as it drops; the board and the fall drawn over it are other files.
import { expect, it } from 'vitest'
import { BINS, FALL_SEC, ballAt, ballPath, binAt, sideOf } from './board'
import { SLOT_LOOK, geometry } from './draw'
import { keyAt } from './duel/keys'
import { SLOT_TABLE, createMachine, land, reads, spin } from './engine'

it('every ball is seen to fall into the bin the engine paid it from, and the bin says what it pays', () => {
  const m = createMachine(8)
  const seen = new Set<string>()
  for (let t = 0; t < 2000; t++) {
    spin(m, 100, 1, t)
    for (const d of land(m, t)) {
      expect(BINS[binAt(ballAt(ballPath(d), FALL_SEC).x)]!.slot).toBe(d.slot)
      expect(SLOT_LOOK[d.slot].label).toBe(`${SLOT_TABLE[d.slot].pays}×`)
      seen.add(d.slot)
    }
  }
  expect([...seen].sort()).toEqual(Object.keys(SLOT_TABLE).sort())
})

// The window draws the fall and Gamblor's face, the simulation judges the call: both take the side from the ball's path.
it('a called ball falls to the side Gamblor knew, whatever his face said, or into the Jackpot', () => {
  const m = createMachine(8)
  let fooled = 0
  for (let t = 0; t < 2000; t++) {
    const { tell } = m
    spin(m, 100, 1, t, reads(tell))
    for (const d of land(m, t)) {
      expect(d.slot === 'jackpot' ? 0 : d.call!.tell.side).toBe(sideOf(d))
      if (d.call!.side !== d.call!.tell.side) fooled++
    }
  }
  expect(fooled).toBeGreaterThan(0)
})

// Regression (a tester, 2026-12-29): the ← key lay over his crossed fingers, so that a lie looked honest, and on half a stream the → key over
// the lever. What the hands of his back and his fist reach is measured off the drawings (duel/draw/back.ts, host.ts fist).
it('the two arrows stand clear of his hands and of the lever, and inside the machine', () => {
  for (const [w, h] of [[830, 745], [830, 510], [527, 510], [350, 500]] as const) {
    const g = geometry(w, h, 1, { left: 0, right: 0 })
    const { face, shelf } = g
    for (const side of [-1, 1] as const) {
      const key = keyAt(g, side)
      expect(key.y - key.h).toBeGreaterThan(0)
      expect(key.y + key.h * 1.3).toBeLessThan(face.y - 0.2 * face.r)
    }
    expect(keyAt(g, 1).y + keyAt(g, 1).h * 1.3).toBeLessThan(shelf.y - 40 * shelf.k)
  }
})

import { describe, expect, it } from 'vitest'
import { BINS, FALL_SEC, ROWS, Y_FLOOR, ballAt, ballPath, binAt } from './board'
import { GAP_SEC, SLOT_TABLE, autoDue, createMachine, dropRate, land, spin } from './engine'
import type { GachaDrop, GachaMachine, Slot } from './types'

/** n single spins of `bet`, one every `every` seconds, landing each as it comes down. */
function play(m: GachaMachine, n: number, bet = 20, every = 0.25): GachaDrop[] {
  const all: GachaDrop[] = []
  for (let i = 0; i < n; i++) {
    const got = spin(m, bet, 1, i * every)
    if (!got) throw new Error(`spin ${i} refused`)
    all.push(...got.drops)
    land(m, i * every)
  }
  return all
}

describe('Gacha Gamblor engine', () => {
  it('pays back 0.74 to 0.78 of the money bet over 20,000 drops', () => {
    for (const seed of [1, 2, 99]) {
      const drops = play(createMachine(seed), 20_000, 100)
      const bet = drops.reduce((a, d) => a + d.bet, 0)
      const paid = drops.reduce((a, d) => a + d.payout, 0)
      expect(paid / bet).toBeGreaterThanOrEqual(0.74)
      expect(paid / bet).toBeLessThanOrEqual(0.78)
    }
  })

  it('deals each slot at its table chance, with 3% of Commons near misses', () => {
    const drops = play(createMachine(5), 3000)
    const count = (slot: Slot) => drops.filter((d) => d.slot === slot).length
    for (const slot of Object.keys(SLOT_TABLE) as Slot[]) expect(count(slot)).toBe(Math.round(SLOT_TABLE[slot].chance * 3000))
    expect(drops.filter((d) => d.nearMiss).length).toBe(Math.round(0.03 * 0.7 * 3000))
    expect(drops.every((d) => !d.nearMiss || d.slot === 'common')).toBe(true)
    expect(drops.every((d) => d.payout === d.bet * SLOT_TABLE[d.slot].pays)).toBe(true)
  })

  it('gives the same drops for the same seed, and different ones for another', () => {
    const a = play(createMachine(42), 500)
    const b = play(createMachine(42), 500)
    const c = play(createMachine(43), 500)
    expect(b).toEqual(a)
    expect(c.map((d) => d.slot + d.pathId)).not.toEqual(a.map((d) => d.slot + d.pathId))
  })

  it('replays every fall into the slot the engine decided', () => {
    const drops = play(createMachine(8), 2000)
    expect(new Set(drops.map((d) => d.slot)).size).toBe(5)
    for (const d of drops) {
      const path = ballPath(d)
      const end = ballAt(path, FALL_SEC)
      expect(end.y).toBe(Y_FLOOR)
      expect(BINS[binAt(end.x)]!.slot).toBe(d.slot)
      expect(binAt(end.x)).toBe(path.bin)
      // A real board's fall: one peg per row, half a gap left or right each time.
      const pegs = path.keys.filter((k) => k.at === 'peg')
      expect(pegs.map((k) => k.row)).toEqual(Array.from({ length: ROWS }, (_, r) => r))
      for (let i = 1; i < pegs.length; i++) expect(Math.abs(pegs[i]!.x - pegs[i - 1]!.x)).toBe(0.5)
      expect(path.keys.some((k) => k.at === 'rim')).toBe(d.nearMiss)
      expect(ballPath(d)).toEqual(path)
    }
  })

  it('charges ten bets for ×10 and drops ten balls, never more than 8 falling at once', () => {
    const m = createMachine(3)
    const got = spin(m, 500, 10, 0)!
    expect(got.cost).toBe(5000)
    expect(got.drops).toHaveLength(10)
    expect(got.drops.every((d) => d.bet === 500)).toBe(true)
    for (let t = 0; t <= 4; t += 0.05) {
      const falling = got.drops.filter((d) => d.releaseAt <= t && t < d.landsAt).length
      expect(falling).toBeLessThanOrEqual(8)
    }
    expect(land(m, 10).map((d) => d.id)).toEqual(got.drops.map((d) => d.id))
  })

  it('refuses a spin that would wait too long in the chute, and charges nothing for it', () => {
    const m = createMachine(4)
    expect(spin(m, 20, 10, 0)).not.toBeNull()
    expect(spin(m, 20, 10, 0)).toBeNull()
    let accepted = 0
    while (spin(m, 20, 1, 0)) accepted++
    expect(accepted).toBe(3) // the ×10 fills the chute to 1.8 s; three more fit before 2.4 s
    expect(spin(m, 20, 1, 0.2 + 1e-6)).not.toBeNull() // one slot frees every GAP_SEC
    expect(GAP_SEC).toBe(0.2)
  })

  it('lands each ball at its landing time, in order', () => {
    const m = createMachine(6)
    const a = spin(m, 20, 1, 0)!.drops[0]!
    const b = spin(m, 20, 1, 0.1)!.drops[0]!
    expect(b.releaseAt).toBeCloseTo(0.2)
    expect(land(m, FALL_SEC - 0.01)).toEqual([])
    expect(land(m, FALL_SEC)).toEqual([a])
    expect(land(m, 5)).toEqual([b])
    expect(m.balls).toEqual([])
  })

  it('reads a steady drop a second as a rate of about 1, and goes idle about 9 s after it stops', () => {
    const m = createMachine(7)
    for (let t = 0; t < 30; t += 0.1) {
      if (autoDue(m, 1, t)) spin(m, 20, 1, t)
      land(m, t)
    }
    const steady = dropRate(m, 30)
    expect(steady.perSec).toBeGreaterThan(0.85)
    expect(steady.perSec).toBeLessThan(1.15)
    expect(steady.idle).toBe(false)
    const lastRelease = m.lastRelease!
    expect(dropRate(m, lastRelease + 7).idle).toBe(false)
    expect(dropRate(m, lastRelease + 10).idle).toBe(true)
    expect(dropRate(m, lastRelease + 10).sinceLast).toBeCloseTo(10)
    expect(dropRate(createMachine(1), 0)).toEqual({ perSec: 0, idle: true, sinceLast: null })
  })
})

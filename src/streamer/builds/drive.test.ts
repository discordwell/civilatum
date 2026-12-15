import { describe, expect, it } from 'vitest'
import { BUG_IDS } from './bugs'
import { botInput } from './bot'
import { step } from './engine'
import { BUILDS, FEATURES, TIERS, tierAt } from './ladder'
import { botPlaytest, playtestReport, reportBug, startPlaytest } from './playtest'
import { allFinite, frame, play, type Script } from './testkit'
import { NO_INPUT, type DriveState, type Tier } from './types'

// The shared engine: it replays from a seed, every build survives 20 seconds of any input, and the ladder climbs.

const tiers = TIERS.map((t) => t.tier)

/** A fixed script that touches every control: throttle, steering, air tricks, the horn, cards, pauses, packing. */
const wild: Script = (s: DriveState) => {
  const k = s.tick
  if (s.phase === 'title') return { ...NO_INPUT, start: k > 30 }
  if (s.phase === 'pack') {
    const cmds = ['right', 'place', 'down', 'rotate', 'place', 'next', 'left', 'place'] as const
    return { ...NO_INPUT, pack: k % 7 === 0 ? cmds[(k / 7) % cmds.length]! : k > 900 ? 'done' : null }
  }
  return {
    ...NO_INPUT,
    throttle: k % 600 < 450 ? 1 : -1,
    steer: Math.sin(k / 40),
    pitch: k % 200 < 100 ? 1 : -1,
    roll: Math.cos(k / 70),
    horn: k % 300 < 20,
    choice: s.card && k % 50 === 0 ? ((k / 50) % 2 === 0 ? 0 : 1) : null,
    pause: k % 700 === 0 || k % 700 === 90,
  }
}

describe('the driving engine', () => {
  it.each(tiers)('replays tier %i exactly from its seed', (tier) => {
    const run = () =>
      play(tier as Tier, BUG_IDS, 20, botInput, {
        seed: 31,
        each: (s) => {
          if (s.tick % 97 === 0) reportBug(s)
        },
      })
    expect(JSON.stringify(run())).toBe(JSON.stringify(run()))
  })

  it('lays out a different course from a different seed', () => {
    const cones = (seed: number) => play(1, [], 0, botInput, { seed }).props.filter((p) => p.kind === 'cone').map((p) => p.pos)
    expect(cones(1)).not.toEqual(cones(2))
  })

  it.each(tiers)('runs tier %i for 20 seconds of every kind of input without error', (tier) => {
    for (const bugs of [[], BUG_IDS]) {
      for (const script of [wild, botInput]) {
        const s = play(tier as Tier, bugs, 20, script)
        expect(allFinite(s)).toBe(true)
        expect(s.t).toBeGreaterThan(4.9)
        expect(() => frame(s)).not.toThrow()
        expect(frame(s).boxes.length).toBeGreaterThan(100)
      }
    }
  })
})

describe('the ladder', () => {
  it('names the seven builds of SPEC section 2 in tier order', () => {
    expect(TIERS.map((t) => t.title)).toEqual([
      'Baseplate',
      'CAR GAME (1)',
      'Cone Rally',
      'Flip Lot',
      'Trail West',
      'Last Exit (beta)',
      'Last Exit 1.0',
    ])
  })

  it('reaches each tier at the economy thresholds, and the 15 features add up to 10,000 points', () => {
    expect(TIERS.map((t) => t.points)).toEqual([0, 300, 1000, 2500, 4500, 7000, 10000])
    expect(tierAt(299)).toBe(0)
    expect(tierAt(300)).toBe(1)
    expect(tierAt(9999)).toBe(5)
    expect(tierAt(10000)).toBe(6)
    expect(Object.values(FEATURES).reduce((a, f) => a + f.points, 0)).toBe(10000)
  })

  it('gives every build more of the game than the one before', () => {
    for (let i = 1; i < TIERS.length; i++) {
      const before = BUILDS[TIERS[i - 1]!.build].features
      const now = BUILDS[TIERS[i]!.build].features
      expect(now.length).toBeGreaterThan(before.length)
      for (const f of before) expect(now).toContain(f)
    }
    expect(BUILDS.lastExit.features).toHaveLength(15)
  })

  // verify-builds-r3 found the clean bot reaching Last Exit's goal on 47 of 60 seeds (beta) and 19 of 60 (1.0): it
  // flipped off highway ramps too short to land a flip, and hit wrecks it swerved round too late, or landed on.
  it.each(tiers.filter((t) => t > 0))('lets a driver reach the goal of tier %i with no bugs on every seed, and stamps its features', (tier) => {
    const seeds = tier >= 5 ? 24 : 8
    const missed: number[] = []
    for (let seed = 0; seed < seeds; seed++) {
      const r = botPlaytest({ tier: tier as Tier, seed, bugs: [] })
      if (!r.goalReached || r.stamped.length !== BUILDS[TIERS[tier]!.build].features.length) missed.push(seed)
    }
    expect(missed).toEqual([])
  })

  // Late in the game the playtests carry the stream, so a clean build must not go quiet: something happens on screen
  // (a toast, a card, a jump, a line, lightning) at least every 8 s of its first 30.
  it.each(tiers.filter((t) => t > 0))('keeps tier %i busy through the first 30 s of a clean playtest', (tier) => {
    const quiet: string[] = []
    for (const seed of [7, 1]) {
      let last = 0
      let toast: unknown = null
      let card = false
      let grounded = true
      let line = -1
      let flash = 0
      const s = startPlaytest({ tier: tier as Tier, seed, bugs: [] })
      for (let i = 1; i <= 60 * 30 && s.phase !== 'over'; i++) {
        step(s, botInput(s))
        const happened =
          s.toasts.at(-1) !== toast ||
          (s.card !== null && !card) ||
          (grounded && !s.car.grounded) ||
          (s.voice !== null && s.voice.t !== line) ||
          (s.flash > 0.9 && flash <= 0.9)
        toast = s.toasts.at(-1)
        card = s.card !== null
        grounded = s.car.grounded
        line = s.voice?.t ?? -1
        flash = s.flash
        if (happened) last = i / 60
        if (i / 60 - last > 8) quiet.push(`seed ${seed}: quiet from ${last.toFixed(1)} s`)
        if (i / 60 - last > 8) break
      }
    }
    expect(quiet).toEqual([])
  })

  // Holding W in Cone Rally ran the car past the drawn lot into nothing: the ground went on where none was drawn.
  it('ends the lot where its ground stops being drawn: a car that drives off falls off the map and comes back', () => {
    const s = play(2, [], 14, (x) => ({ ...NO_INPUT, throttle: x.stats.respawns > 0 ? 0 : 1 }))
    expect(s.stats.respawns).toBe(1)
    expect(s.toasts.map((t) => t.text)).toContain('You fell off the map')
    expect(Math.abs(s.car.pos[2])).toBeLessThan(120)
  })

  it('shows an empty baseplate for 5 seconds and says there is nothing to play yet', () => {
    const s = play(0, BUG_IDS, 10)
    const r = playtestReport(s)
    expect(r).toMatchObject({ endReason: 'time', goalReached: false, stamped: [], bugs: [] })
    expect(s.t).toBeCloseTo(5, 1)
    expect(s.toasts.at(-1)?.text).toBe('There is nothing to play yet')
  })
})

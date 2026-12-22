// A person's hands on Deadwatch across the range a person could have (build-aim-w3k): the play-test's careless,
// ordinary and good hands (about 5, 8 and 9 kills a minute) and three practised ones (about 15, 25 and 29, the last the
// fastest the loop of looking and acting allows). (user, 2026-12-19) "we could have issues where the scripted players
// are either like perfect aimbots or really, really, really bad": the hands see only what the screen shows.
import { describe, expect, it } from 'vitest'
import { step } from '../../../deadwatch/engine'
import { makeReport } from '../../../deadwatch/report'
import type { DeadwatchReport } from '../../../deadwatch/report'
import { DEADWATCH_PERF } from '../../bot'
import { EYES, HAND_KINDS } from './hand'
import type { HandKind } from './hand'
import { deadwatchHands } from './play'

/** A 360-s stream day of the engine with this hand, reported each second as the sim's bot does it. */
function day(kind: HandKind, seed: number, sec = 360) {
  const h = deadwatchHands(kind, seed)
  const m = h.match
  let prev: DeadwatchReport | null = null
  let next = 1
  let perf = 0
  let reports = 0
  let underCam = 0
  while (m.t < sec) {
    const input = h.player.input(m)
    if (input.fire && input.aim.x >= EYES.camX && input.aim.y <= EYES.camY) underCam++
    step(m, input)
    if (m.t < next) continue
    next += 1
    prev = makeReport(m, prev, true)
    perf += prev.status.kind === 'active' ? prev.perf : 0
    reports++
  }
  const t = m.totals
  return { kpm: (t.kills * 60) / sec, hits: t.hits / Math.max(1, t.shots), perf: perf / reports, underCam }
}

const SEEDS = [1, 2, 3, 4]
const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length

describe("a person's hands across the range", () => {
  // build-aim-w3k handperf.ts, seeds 1-8: careless 4.9, ordinary 7.6, good 9.2, practised 14.5, sharp 24.9, pro 28.8.
  it("kill about 15, 25 and 29 a minute past the play-test's three, more than the good hand on every seed", () => {
    type Day = ReturnType<typeof day>
    const runs = Object.fromEntries(HAND_KINDS.map((k) => [k, SEEDS.map((s) => day(k, s))])) as Record<HandKind, Day[]>
    SEEDS.forEach((seed, i) => {
      const k = (h: HandKind): number => runs[h][i]!.kpm
      const why = `seed ${seed}: ${HAND_KINDS.map((h) => `${h} ${k(h).toFixed(1)}`).join(', ')}`
      // The pro over the sharp hand is a magnitude (29 against 25, both near the loop's ceiling): asked of the pool.
      expect(k('practised'), why).toBeGreaterThan(k('good'))
      expect(k('sharp'), why).toBeGreaterThan(k('practised'))
      expect(k('pro'), why).toBeGreaterThan(k('practised'))
      for (const h of HAND_KINDS) expect(runs[h][i]!.underCam, `${h} clicked on the facecam, ${why}`).toBe(0)
    })
    const kpm = (h: HandKind): number => mean(runs[h].map((r) => r.kpm))
    expect(kpm('practised')).toBeGreaterThan(15 * 0.85)
    expect(kpm('practised')).toBeLessThan(15 * 1.15)
    expect(kpm('sharp')).toBeGreaterThan(25 * 0.85)
    expect(kpm('sharp')).toBeLessThan(25 * 1.15)
    expect(kpm('pro')).toBeGreaterThan(kpm('sharp'))
    expect(kpm('pro')).toBeLessThan(33)
    // The season bots weigh Deadwatch by DEADWATCH_PERF: each hand's own mean perf as the reports say it.
    for (const h of HAND_KINDS) {
      const perf = mean(runs[h].map((r) => r.perf))
      expect(perf, h).toBeGreaterThan(DEADWATCH_PERF[h] * 0.85)
      expect(perf, h).toBeLessThan(DEADWATCH_PERF[h] * 1.15)
    }
  }, 120_000)

  it('see only what the screen shows: the gang under the facecam is neither seen nor shot', () => {
    // With the facecam's corner clear the same hands kill more: those standing there were out of their sight.
    const corner = { camX: EYES.camX, camY: EYES.camY }
    const covered = mean(SEEDS.slice(0, 2).map((seed) => day('pro', seed, 120).kpm))
    try {
      Object.assign(EYES, { camX: 9_999, camY: -9_999 })
      const clear = mean(SEEDS.slice(0, 2).map((seed) => day('pro', seed, 120).kpm))
      expect(clear).toBeGreaterThan(covered)
    } finally {
      Object.assign(EYES, corner)
    }
  }, 60_000)
})


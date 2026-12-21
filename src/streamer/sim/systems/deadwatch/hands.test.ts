// A person's hands on Deadwatch across the range a person could have, careless to pro (hand.ts). (user, 2026-12-19) "we
// could have issues where the scripted players are either like perfect aimbots or really, really, really bad": the hands
// see only what the picture shows, react, turn over a time and miss. Their perf is what the season bots weigh Deadwatch
// by, and what each scored in the shooter this one replaced (notes/build-fps-w3s.md).
import { describe, expect, it } from 'vitest'
import { eyeOf, step } from '../../../deadwatch/engine'
import type { DeadwatchReport } from '../../../deadwatch/report'
import { inTheClear } from '../../../deadwatch/map'
import { DEADWATCH_PERF } from '../../bot'
import { EYES, HAND_KINDS, look } from './hand'
import type { HandKind } from './hand'
import { deadwatchHands, playDeadwatch } from './play'

/** A 360-s stream day with this hand, reported each second as the sim's bot does it. */
function day(kind: HandKind, seed: number) {
  const h = deadwatchHands(kind, seed)
  const reports: DeadwatchReport[] = playDeadwatch(h, 360).flatMap((a) => (a.type === 'deadwatch/report' ? [a.report] : []))
  const wrong = reports.filter((r) => r.status.kind !== 'active').map((r) => `${r.at.toFixed(0)} s ${JSON.stringify(r.status)}`)
  return { kpm: h.match.totals.kills / 6, perf: reports.reduce((a, r) => a + r.perf, 0) / reports.length, wrong }
}

const mean = (xs: number[]): number => xs.reduce((a, x) => a + x, 0) / xs.length

describe("a person's hands across the range", () => {
  // Seeds 1-40: careless 4.2 kills a minute, ordinary 7.9, good 8.9, practised 14.6, sharp 26.9, pro 31.9.
  it('kill at their own rate, each kind more than the last, and score the perf the season bots count on', () => {
    const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
    const runs = Object.fromEntries(HAND_KINDS.map((k) => [k, SEEDS.map((s) => day(k, s))])) as Record<HandKind, ReturnType<typeof day>[]>
    const kpm = HAND_KINDS.map((k) => mean(runs[k].map((r) => r.kpm)))
    const why = HAND_KINDS.map((k, i) => `${k} ${kpm[i]!.toFixed(1)}`).join(', ')
    kpm.slice(1).forEach((x, i) => expect(x, why).toBeGreaterThan(kpm[i]!))
    for (const k of HAND_KINDS) expect(Math.abs(mean(runs[k].map((r) => r.perf)) - DEADWATCH_PERF[k]), k).toBeLessThan(0.05)
    // On every seed, those a class apart: careless, a person who can play, one who can really play.
    SEEDS.forEach((seed, i) => {
      expect(runs.practised[i]!.kpm, `seed ${seed}`).toBeGreaterThan(runs.careless[i]!.kpm)
      expect(runs.pro[i]!.kpm, `seed ${seed}`).toBeGreaterThan(runs.practised[i]!.kpm)
    })
  }, 120_000)

  // (user, 2026-12-14) "if you're just playing on autopilot, people are just going to be so annoyed": and somebody who is
  // playing, however badly, between waves and on the floor included, is never told he is not.
  it.each(HAND_KINDS)('the %s hand is never called idle or autopilot, in 40 matches of a day each', (kind) => {
    for (let seed = 1; seed <= 40; seed++) expect(day(kind, seed).wrong, `seed ${seed}`).toEqual([])
  }, 120_000)

  it('see only what the picture shows: in the view, in the clear, and not under the facecam', () => {
    const h = deadwatchHands('sharp', 4)
    const s = h.match
    let hidden = 0
    while (s.t < 120) {
      step(s, h.player.input(s))
      if (s.steps % 10) continue
      const seen = look(s)
      for (const x of seen) for (const p of [x.head, x.body]) if (p) expect(inTheClear(eyeOf(s.player), p)).toBe(true)
      hidden += s.ghouls.length - seen.length
    }
    expect(hidden).toBeGreaterThan(100)
    // With the facecam's corner clear they see at least as many, and sometimes more.
    const cam = { camX: EYES.camX, camY: EYES.camY }
    const g = s.ghouls[0] ?? null
    if (!g) return
    s.player.yaw = Math.atan2(g.x - s.player.x, -(g.z - s.player.z)) - 0.35
    s.player.pitch = -0.4
    const covered = look(s).length
    try {
      Object.assign(EYES, { camX: 9_999, camY: -9_999 })
      expect(look(s).length).toBeGreaterThanOrEqual(covered)
    } finally {
      Object.assign(EYES, cam)
    }
  })
})

// (user, 2026-11-29) The boss's texts: short, one line each, several to a rung, and the last rung is the plan.
import { describe, expect, it } from 'vitest'
import { JOB_TUNING } from '../sim/systems/job'
import { BOSS, BOSS_TEXTS } from './boss'

const words = (line: string) => line.trim().split(/\s+/).length

describe("the boss's texts", () => {
  const all = Object.values(BOSS_TEXTS).flatMap((k) => [...k.first, ...k.again])

  it('are one line of a dozen words or fewer each, every one different', () => {
    for (const line of all) {
      expect(line).not.toMatch(/\n/)
      expect(words(line), line).toBeLessThanOrEqual(12)
    }
    expect(new Set(all).size).toBe(all.length)
  })

  it('come in several variants for every rung, before a PIP and after one', () => {
    for (const r of JOB_TUNING.boss.rungs) {
      expect(BOSS_TEXTS[r.kind].first.length).toBeGreaterThanOrEqual(3)
      expect(BOSS_TEXTS[r.kind].again.length).toBeGreaterThanOrEqual(2)
    }
    expect(BOSS_TEXTS.offPip.first.length).toBeGreaterThanOrEqual(3)
  })

  it('the last rung puts you on a performance improvement plan, and the first text off it says so', () => {
    expect(JOB_TUNING.boss.rungs.at(-1)!.kind).toBe('pip')
    for (const line of [...BOSS_TEXTS.pip.first, ...BOSS_TEXTS.pip.again, ...BOSS_TEXTS.offPip.first]) expect(line).toMatch(/performance improvement plan/i)
    for (const r of JOB_TUNING.boss.rungs.slice(0, -1)) for (const line of [...BOSS_TEXTS[r.kind].first, ...BOSS_TEXTS[r.kind].again]) expect(line).not.toMatch(/improvement plan/i)
  })

  it('the rungs go down, and the PIP sits at or above day 1 floor, so a wasted day 1 ends on it', () => {
    const ats = JOB_TUNING.boss.rungs.map((r) => r.at)
    expect([...ats].sort((a, b) => b - a)).toEqual(ats)
    expect(ats.at(-1)).toBeGreaterThanOrEqual(JOB_TUNING.firstDayFloor)
    expect(ats[0]).toBeLessThan(JOB_TUNING.startSecurity)
  })

  it('come from a made-up boss', () => {
    expect(BOSS).toEqual({ name: 'Harriet Tolliver', title: 'Deputy Secretary', initials: 'HT' })
  })
})

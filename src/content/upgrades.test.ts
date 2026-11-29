import { describe, expect, it } from 'vitest'
import { UPGRADES } from './upgrades'
import { FINAL_TIER, TIERS } from './tiers'
import { BREACH_ENDINGS, BROKE_ENDINGS, FIRED_ENDINGS, WON_ENDINGS, rankFor } from './endings'
import { BASE_MODS } from '../sim/systems/upgrades'

const byId = new Map(UPGRADES.map((u) => [u.id, u]))
const atTier = (t: number) => UPGRADES.filter((u) => u.tier === t)

describe('upgrades', () => {
  it('has about forty, each with a unique id and a one-line effect', () => {
    expect(UPGRADES.length).toBeGreaterThanOrEqual(38)
    expect(UPGRADES.length).toBeLessThanOrEqual(48)
    expect(byId.size).toBe(UPGRADES.length)
    for (const u of UPGRADES) {
      expect(u.name.length, u.id).toBeGreaterThan(0)
      expect(u.flavor.length, u.id).toBeGreaterThan(0)
      expect(u.effect, u.id).toMatch(/^[^\n]{8,100}$/)
    }
  })

  it('touches only mods that exist, with values of the right kind', () => {
    for (const u of UPGRADES) {
      expect(u.mods.length, u.id).toBeGreaterThan(0)
      for (const d of u.mods) {
        expect(d.key in BASE_MODS, `${u.id}: ${d.key}`).toBe(true)
        expect(typeof d.value, `${u.id}: ${d.key}`).toBe(typeof BASE_MODS[d.key])
        if (typeof d.value === 'boolean') expect(d.op, u.id).toBe('set')
        if (d.op === 'mul') expect(d.value as number, u.id).toBeGreaterThan(0)
      }
    }
  })

  it('requires only upgrades that exist and unlock no later', () => {
    for (const u of UPGRADES) {
      expect(u.tier, u.id).toBeGreaterThanOrEqual(0)
      expect(u.tier, u.id).toBeLessThan(FINAL_TIER)
      for (const r of u.requires) {
        expect(byId.has(r), `${u.id} requires ${r}`).toBe(true)
        expect(byId.get(r)!.tier, `${u.id} requires ${r}`).toBeLessThanOrEqual(u.tier)
        expect(byId.get(r)!.requires, `${u.id} requires ${r}`).not.toContain(u.id)
      }
    }
  })

  it('costs more, takes more clicks and more agent work as the tiers climb', () => {
    const cost = (t: number) => atTier(t).map((u) => u.cost)
    expect(Math.min(...cost(0))).toBeGreaterThanOrEqual(30)
    expect(Math.max(...cost(0))).toBeLessThanOrEqual(80)
    expect(Math.min(...cost(5))).toBeGreaterThanOrEqual(400)
    expect(Math.max(...cost(5))).toBeLessThanOrEqual(1200)
    for (let t = 0; t < FINAL_TIER; t++) {
      expect(atTier(t).length, `tier ${t}`).toBeGreaterThan(0)
      for (const u of atTier(t)) {
        expect(u.humanSteps, u.id).toBeGreaterThanOrEqual(3)
        expect(u.humanSteps, u.id).toBeLessThanOrEqual(12)
        // About 11% of the tier's need; tiers 4 and 5 need less work than they did (each unit of it costs more usage), so
        // their research is up to a quarter of it.
        expect(u.agentWork / TIERS[t]!.need, u.id).toBeGreaterThanOrEqual(0.1)
        expect(u.agentWork / TIERS[t]!.need, u.id).toBeLessThanOrEqual(0.25)
      }
      if (t > 0) {
        const avg = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length
        expect(avg(cost(t))).toBeGreaterThan(avg(cost(t - 1)))
        expect(avg(atTier(t).map((u) => u.humanSteps))).toBeGreaterThan(avg(atTier(t - 1).map((u) => u.humanSteps)))
      }
    }
  })

  it('covers every research line the design requires', () => {
    const required = [
      'claude-md', 'prompt-library', 'voice-dictation', // prompt quality
      'plan-mode', // run length
      'git-worktrees', 'orchestrator', // multi-agent efficiency
      'long-running', 'test-suite', 'hooks', 'reviewer-agent', // long-running mode and its mitigations
      'skip-permissions',
      'bigger-model',
      'status-line', 'notification-hooks', 'fleet-dashboard', 'cross-alerts', 'keyword-alerts', 'social-listening', // visibility
      'more-ram', 'spot-instances', 'account-router', // compute
      'second-email', 'llc', // accounts
      'private-repo', 'commit-accounts', 'timestamp-laundering', 'issue-templates', // opsec
      'mouse-jiggler', 'auto-reply', 'ai-notetaker', 'delegate-deputy', 'phish-filter', // work automation
      'coffee', 'standing-desk', 'meal-prep', // life
      'early-access', 'wishlist-campaign', // revenue
    ]
    for (const id of required) expect(byId.has(id), id).toBe(true)
    expect(byId.get('long-running')!.mods).toContainEqual({ key: 'autonomousUnlocked', op: 'set', value: true })
    expect(byId.get('skip-permissions')!.mods).toContainEqual({ key: 'skipPermissionsUnlocked', op: 'set', value: true })
    expect(byId.get('skip-permissions')!.mods.some((d) => d.key === 'offRailsRate' && (d.value as number) > 1)).toBe(true)
    const bigger = byId.get('bigger-model')!.mods
    expect(bigger.some((d) => d.key === 'modelMult' && (d.value as number) > 1)).toBe(true)
    expect(bigger.some((d) => d.key === 'usagePerOutput' && (d.value as number) > 1)).toBe(true)
  })
})

describe('tiers', () => {
  it('each needs more than the last, about 2.5x through tier 3, and bedtime only moves later', () => {
    for (let t = 1; t < FINAL_TIER; t++) {
      const ratio = TIERS[t]!.need / TIERS[t - 1]!.need
      expect(ratio, `tier ${t}`).toBeGreaterThan(t <= 3 ? 2 : 1)
      expect(ratio, `tier ${t}`).toBeLessThan(3.2)
      expect(TIERS[t]!.bedtimeBonusMin).toBeGreaterThanOrEqual(TIERS[t - 1]!.bedtimeBonusMin)
    }
    expect(TIERS[FINAL_TIER]!.need).toBe(0)
  })

  it('the usage an agent burns rises once, at Closed Beta, and the usage a tier takes keeps climbing', () => {
    // Tiers 4 and 5 need less work than 2.5x would give, but each second of it burns usageMult times the usage: the
    // late game is where your own accounts run out (docs/BALANCE.md, "The neighbours pay").
    for (let t = 0; t < TIERS.length; t++) expect(TIERS[t]!.usageMult, `tier ${t}`).toBe(t < 4 ? 1 : TIERS[4]!.usageMult)
    expect(TIERS[4]!.usageMult).toBeGreaterThan(2)
    const usage = (t: number) => TIERS[t]!.need * TIERS[t]!.usageMult
    for (let t = 1; t < FINAL_TIER; t++) expect(usage(t), `tier ${t}`).toBeGreaterThan(usage(t - 1))
    expect(TIERS.map((t) => t.tier)).toEqual(TIERS.map((_, i) => i))
  })
})

describe('endings', () => {
  it('every list has an ending that fits any run', () => {
    for (const list of [WON_ENDINGS, FIRED_ENDINGS, BREACH_ENDINGS, BROKE_ENDINGS]) {
      expect(list.some((e) => !e.when)).toBe(true)
    }
  })

  it('ranks faster wins higher', () => {
    const byDay = Array.from({ length: 60 }, (_, i) => rankFor(i + 1))
    const steps = byDay.filter((r, i) => i === 0 || r !== byDay[i - 1])
    expect(steps.length).toBe(8)
    expect(new Set(steps).size).toBe(steps.length) // a slower win never earns back a better rank
  })
})

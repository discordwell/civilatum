import { describe, expect, it } from 'vitest'
import { step } from './core'
import { fixtureState, type FixtureName } from './fixtures'
import { TICK_SEC } from './types'
import { HACKER_GROUPS, SOC_SYSTEMS } from '../content/incident'
import { PEOPLE } from '../content/neighbors'
import { FINAL_TIER, TIERS } from '../content/tiers'
import { UPGRADES } from '../content/upgrades'
import { agentSlots, selfAccountLimit } from './systems/compute'
import { nonFinite } from './testkit'

const NAMES: FixtureName[] = ['busy', 'brief', 'summary', 'won', 'lost', 'hallway', 'room', 'street', 'lobby', 'roof', 'laundry']

describe('fixtures', () => {
  for (const name of NAMES) {
    it(`${name} is built from the real content and ticks without throwing`, () => {
      const s = fixtureState(name)
      expect(s.incident.nodes.map((n) => n.id)).toEqual(SOC_SYSTEMS.map((d) => d.id))
      expect(HACKER_GROUPS.map((g) => g.name)).toContain(s.incident.attacker)
      expect(s.neighbors.list.map((n) => n.id).sort()).toEqual(PEOPLE.map((n) => n.id).sort())
      const convo = s.neighbors.convo
      if (convo) {
        const def = PEOPLE.find((n) => n.id === convo.neighborId)!
        for (const id of convo.pitchIds) expect(def.pitches.map((p) => p.id)).toContain(id)
      }
      for (const id of [...s.upgrades.owned, ...s.upgrades.active.map((r) => r.id)]) expect(UPGRADES.map((u) => u.id)).toContain(id)

      // Short of the next tier, so opening a fixture does not start with a tier-up fanfare over everything.
      if (s.project.tier < FINAL_TIER) expect(s.project.progress).toBeLessThan(TIERS[s.project.tier]!.need * 0.9)
      expect(s.agents.list.length).toBeLessThanOrEqual(agentSlots(s))
      for (const a of s.agents.list) {
        expect(s.compute.accounts.map((x) => x.id)).toContain(a.accountId)
        if (a.status === 'working' || a.status === 'drifting') expect(a.momentumStart).toBeGreaterThan(0)
        if (a.autonomous) expect(s.mods.autonomousUnlocked).toBe(true)
      }
      expect(s.compute.accounts.filter((a) => a.owner === 'self').length).toBeLessThanOrEqual(selfAccountLimit(s))
      for (const p of s.feed.posts) {
        expect(p.text).not.toMatch(/[{}]/)
        if (p.category === 'radar') expect(typeof p.tagged).toBe('boolean')
      }
      expect(nonFinite(s)).toEqual([])
      // Every email has a reply to mash into, its own or a decoy, as the sim gives them: an empty one would show
      // "Ready to send" with nothing typed and make Enter an instant wrong call.
      for (const e of s.work.emails) expect(e.replyText, e.id).not.toBe('')

      for (let i = 0; i < 300; i++) step(s, TICK_SEC)
      expect(nonFinite(s)).toEqual([])
      expect(s.agents.list.every((a) => a.status !== 'offline')).toBe(true)
    })
  }
})

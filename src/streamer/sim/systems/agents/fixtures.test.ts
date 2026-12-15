import { describe, expect, it } from 'vitest'
import { fixtureState } from '../../fixtures'
import { onAir } from '../desk'

describe('the coding fixtures', () => {
  it('agents: live on day 6 with three terminals and at least two jobs running on bought harnesses', () => {
    const s = fixtureState('agents')
    expect(s.clock).toMatchObject({ day: 6, phase: 'live' })
    expect(s.agents.terminals).toHaveLength(3)
    expect(s.agents.terminals.filter((t) => t.job && !t.job.wait).length).toBeGreaterThanOrEqual(2)
    expect(s.agents.harnesses.map((h) => h.spell)).toEqual(['COOK IT', 'SWARM IT', 'FIX IT'])
    expect(s.agents.terminals.every((t) => t.lines.length > 0)).toBe(true)
    expect(s.money.tokens).toBeGreaterThan(0)
  })

  it('playtest: the playtest stage, live, with the current build being played on stream', () => {
    const s = fixtureState('playtest')
    expect(s.clock.phase).toBe('live')
    expect(s.build.tier).toBe(5)
    expect(s.build.playtest).toMatchObject({ tier: 5 })
    const on = ['grandmaRoof', 'cargoYeet', 'stormAhead', 'fogWall']
    expect(s.build.playtest!.bugs).toEqual(expect.arrayContaining(on))
    expect(s.audience.inputs.playtesting).toBe(true)
    expect(onAir(s.desk).share.roblox).toBeGreaterThan(0.5)
  })
})

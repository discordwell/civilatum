// The workflow target of the round-3 agents brief, played out by the bot: a player who never runs a workflow does not
// keep up with the expert. Its own file, so its games run beside the other test files.
import { describe, expect, it } from 'vitest'
import { PROFILES } from './policies'
import { runGame, type GameResult } from './run'

const SEEDS = [1, 2, 3, 4, 5, 6, 7, 8]
const play = (name: 'expert' | 'noworkflow'): GameResult[] => SEEDS.map((seed) => runGame({ seed, profile: PROFILES[name], realism: 'standard', maxDays: 25 }))
const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length
const shipMin = (r: GameResult): number => r.milestones.tiers.find((t) => t.tier === 6)!.sec / 60

describe('workflows', () => {
  // Regression (checker, round 3, found twice): the expert's line without long-running mode, the orchestrator, prompt
  // caching and swarm shipped on the expert's day, so workflows were a cost with nothing to show for it. From Closed
  // Beta a working agent takes wrong turns twice as often (TierDef.turnMult): you cannot watch every stream, and the
  // orchestrator's catch is worth the workflow's usage.
  it('are part of the fastest line: the expert without them ships later (user, 2026-11-30: "ultimately to complete quickly you need to [use them]")', () => {
    const expert = play('expert')
    const without = play('noworkflow')
    for (const r of [...expert, ...without]) expect(r.outcome, `${r.profile} seed ${r.seed}`).toBe('won')
    expect(mean(without.map((r) => r.endDay))).toBeGreaterThan(mean(expert.map((r) => r.endDay)) + 0.25)
    expect(mean(without.map(shipMin))).toBeGreaterThan(mean(expert.map(shipMin)) + 2)
    expect(without.filter((r, i) => r.endDay < expert[i]!.endDay)).toHaveLength(0)
  })
})

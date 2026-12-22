// What one part of the simulation counts on another part for, played through the real parts.
import { expect, it } from 'vitest'
import { MAIL_BY_ID, ROSTER } from '../content/mail'
import { PROFILES } from './bot'
import { createGame, dispatch, step } from './core'
import { fixtureState } from './fixtures'
import { measureOption } from './options'
import { grant } from './systems/agents'
import { RAW } from './systems/agents/cards'
import { gauges } from './systems/agents/measure'
import { waiting } from './systems/inbox'

// The guests wait on the inbox to say how their email ended: a guest with no email, or an email gone without a word,
// and no guest ever comes again.
it("the guests keep coming, each in turn, however the inbox ends each one's email", () => {
  const s = createGame(5)
  const wrote: string[] = []
  const ends = ['lapse', 'archive', 'accept'] as const
  for (let i = 0; i < ROSTER.length * ends.length; i++) {
    const invite = () => waiting(s).find((m) => m.kind === 'invite')
    s.guests.meter = 100
    for (let n = 0; n < 20_000 && !invite(); n++) {
      if (s.clock.phase === 'summary') dispatch(s, { type: 'clock/nextDay' })
      if (s.clock.phase === 'bench') dispatch(s, { type: 'clock/goLive' })
      step(s)
    }
    const m = invite()
    expect(m, `email ${i + 1}, after one ended by ${ends[(i + 2) % 3]}`).toBeDefined()
    wrote.push(MAIL_BY_ID[m!.def]!.guest!)
    const end = ends[i % 3]!
    if (end !== 'lapse') {
      dispatch(s, { type: 'inbox/open', id: m!.id })
      const choice = MAIL_BY_ID[m!.def]!.choices.findIndex((c) => c.verb === end)
      dispatch(s, { type: 'inbox/choose', id: m!.id, choice })
      expect(s.guests.visit !== null).toBe(end === 'accept')
    }
    while (invite() || s.guests.visit) step(s)
  }
  expect(new Set(wrote)).toEqual(new Set(ROSTER.map((g) => g.id)))
})

// The gauges run their own copy of a job's rules (agents/measure.ts beside agents/jobs.ts): what the player is told a
// prompt costs on the bench is what the stream then charges.
it("a harness's cost on the bench's gauges is what its jobs cost on stream", () => {
  for (const spell of ['raw', 'COOK IT', 'SWARM IT'] as const) {
    const s = fixtureState('bench')
    for (const id of ['planner', 'tester', 'swarm', 'climbing', 'chestRig'] as const) grant(s, id)
    if (spell !== 'raw') dispatch(s, { type: 'agents/spell', harness: 1, spell, preset: true })
    const h = spell === 'raw' ? RAW : s.agents.harnesses[0]!
    const told = gauges(h, { cap: 8 }).costPerPoint
    const paid = measureOption(PROFILES.keys, { spell, fast: false }, 8, [1, 2, 3]).perPoint
    expect(paid / told, spell).toBeGreaterThan(0.75)
    expect(paid / told, spell).toBeLessThan(1.33)
  }
}, 60_000)

// The soak: the balance bot's average player plays up to 30 days in each realism mode, ten seeds each, with every
// system real, and the dutiful player (who never ships, so its runs last) plays all 30. Nothing may throw, go
// non-finite, run a timer negative or grow a list past its bound, and a game saved mid-run (JSON) and loaded must
// continue exactly as the live one when it gets the same inputs. One test file per realism mode, so they run in
// parallel: soak.<realism>.test.ts.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../sim/core'
import { TICK_SEC } from '../sim/types'
import type { Action, GameState, Realism } from '../sim/types'
import { stateProblems } from '../sim/testkit'
import { Player } from './player'
import { PROFILES, PriorityPolicy, type ProfileName } from './policies'
import { botSeed } from './run'

const DAYS = 30
const SEEDS = 10
const SAVE_DAY = 4 // the save is taken on this day at noon
const CHECK_EVERY = 25 // ticks between full state checks

interface Soak {
  live: GameState
  loaded: GameState | null // the saved game, played on with the live game's inputs
  problems: string[]
  ending: string
  days: number
}

/** The input the game got at one moment: `steps` ticks into the run, in order. */
interface Input {
  steps: number
  action: Action
}

function soak(realism: Realism, seed: number, name: ProfileName): Soak {
  const profile = PROFILES[name]
  const s = createGame(seed, realism)
  const policy = new PriorityPolicy(profile)
  const p = new Player(s, profile, botSeed(seed, profile.name), policy)
  const inputs: Input[] = []
  const problems: string[] = []
  let steps = 0
  p.onAction = (r) => {
    if (r.allowed) inputs.push({ steps, action: r.action })
  }
  const act = (a: Action): void => {
    inputs.push({ steps, action: a })
    dispatch(s, a)
  }
  const settle = (): void => {
    p.observe(s.outbox)
    s.outbox.length = 0
  }
  const check = (): void => {
    if (problems.length === 0) problems.push(...stateProblems(s).map((x) => `day ${s.clock.day} ${s.clock.minute.toFixed(1)}: ${x}`))
  }

  let save: { json: string; steps: number; inputs: number } | null = null
  for (;;) {
    const phase = s.clock.phase
    if (phase === 'day') {
      if (!save && s.clock.day === SAVE_DAY && s.clock.minute >= 12 * 60) save = { json: JSON.stringify(s), steps, inputs: inputs.length }
      p.update(TICK_SEC)
      step(s, TICK_SEC)
      steps++
      settle()
      if (steps % CHECK_EVERY === 0) check()
    } else if (phase === 'brief') {
      p.startDay()
      act({ type: 'clock/startDay' })
      settle()
    } else if (phase === 'summary') {
      check()
      if (s.clock.day >= DAYS) break
      policy.onSummary(p)
      act({ type: 'clock/nextDay' })
      settle()
    } else break
  }
  check()

  // Play the saved game on with exactly the inputs the live one got after the save.
  let loaded: GameState | null = null
  if (save) {
    loaded = JSON.parse(save.json) as GameState
    let i = save.inputs
    for (let n = save.steps; n <= steps; n++) {
      while (i < inputs.length && inputs[i]!.steps === n) dispatch(loaded, inputs[i++]!.action)
      if (n === steps) break
      step(loaded, TICK_SEC)
      loaded.outbox.length = 0
    }
    loaded.outbox.length = 0
  }
  return { live: s, loaded, problems, ending: s.ending?.kind ?? 'timeout', days: s.clock.day }
}

/** A state as a save file has it, with the UI's event outbox (already handed to the player) left out. */
const saveFile = (s: GameState): unknown => JSON.parse(JSON.stringify({ ...s, outbox: [] }))

/** The soak for one realism mode. */
export function soakSuite(realism: Realism): void {
  describe(`a ${DAYS}-day soak, ${realism}`, () => {
    it(`the average player, ${SEEDS} seeds: never throws, never goes non-finite, keeps every list bounded, and a mid-run save continues identically`, () => {
      const endings: string[] = []
      for (let seed = 1; seed <= SEEDS; seed++) {
        const run = soak(realism, seed, 'average')
        expect(run.problems, `seed ${seed}`).toEqual([])
        expect(run.loaded, `seed ${seed} never reached day ${SAVE_DAY}`).not.toBeNull()
        expect(saveFile(run.loaded!), `seed ${seed}: the loaded game drifted from the live one`).toEqual(saveFile(run.live))
        endings.push(`${run.ending}@${run.days}`)
      }
      // The average player ships: (nearly) every run reached its win well inside the soak.
      expect(endings.filter((e) => e.startsWith('won')).length, endings.join(' ')).toBeGreaterThanOrEqual(SEEDS - 1)
    })

    it(`the dutiful player plays all ${DAYS} days the same way`, () => {
      for (const seed of [1, 2]) {
        const run = soak(realism, seed, 'dutiful')
        expect(run.problems, `seed ${seed}`).toEqual([])
        expect(run.days).toBe(DAYS)
        expect(saveFile(run.loaded!)).toEqual(saveFile(run.live))
      }
    })
  })
}

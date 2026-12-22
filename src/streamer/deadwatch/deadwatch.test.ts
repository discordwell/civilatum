// What the rest of the game relies on in Deadwatch's engine, map and report, and could break without seeing it: a map
// anybody can cross, a match that replays, hands that see no more than the picture, and ways of not playing that never
// pass for play.
import { describe, expect, it } from 'vitest'
import { GHOULS } from './bodies'
import { BOT_KINDS, createBot } from './bot'
import { DT, INTRO_SEC, STILL, createDeadwatch, step } from './engine'
import type { DeadwatchEvent, DeadwatchState, Ghoul } from './engine'
import { COLS, OPENINGS, ROWS, SOLIDS, START, WALKABLE, cellOf, distances, NO_WAY } from './map'
import type { DeadwatchReport } from './report'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'

const run = (s: DeadwatchState, sec: number): DeadwatchEvent[] => {
  const out: DeadwatchEvent[] = []
  for (const end = s.t + sec - DT / 2; s.t < end; ) out.push(...step(s, STILL))
  return out
}

/** A match with nobody in it and nobody coming, the player at (x, z). */
function alone(x: number, z: number): DeadwatchState {
  const s = createDeadwatch({ seed: 1 })
  run(s, INTRO_SEC + 0.1)
  Object.assign(s, { ghouls: [], toCome: 1, nextSpawnAt: Infinity })
  Object.assign(s.player, { x, z, px: x, pz: z, yaw: 0, pitch: 0 })
  return s
}

/** One of the dead put on the floor at (x, z), walking. */
function put(s: DeadwatchState, x: number, z: number): Ghoul {
  const g: Ghoul = {
    ...{ id: s.nextId++, kind: 'runner', hp: GHOULS.runner.hp, x, z, px: x, pz: z, yaw: 0, pace: GHOULS.runner.pace[0] },
    ...{ act: 'walk', actAt: s.t, actEnd: Infinity, gait: 0, kx: 0, kz: 0, opening: 0, toX: x, toZ: z, lookAt: 0 },
    ...{ clear: true, hitAt: -99, look: 0.5, diedAt: null, headshot: false },
  }
  s.ghouls.push(g)
  return g
}

function reports(kind: Parameters<typeof deadwatchHands>[0], seed: number, sec: number): DeadwatchReport[] {
  return playDeadwatch(deadwatchHands(kind, seed), sec).flatMap((a) => (a.type === 'deadwatch/report' ? [a.report] : []))
}

describe('the place', () => {
  it('is shut but for the openings, and every opening and corner of the floor is a walk from the start', () => {
    const dist = distances(cellOf(START.x, START.z))
    WALKABLE.forEach((ok, i) => ok && expect(dist[i], `square ${i % COLS}, ${Math.floor(i / COLS)}`).toBeLessThan(NO_WAY))
    for (const o of OPENINGS) expect(WALKABLE[cellOf(o.in.x, o.in.z)], `opening ${o.id}`).toBe(true)
    for (let i = 0; i < COLS * ROWS; i++) {
      const [c, r] = [i % COLS, Math.floor(i / COLS)]
      if (c === 0 || r === 0 || c === COLS - 1 || r === ROWS - 1) expect(WALKABLE[i], `${c}, ${r}`).toBe(false)
    }
  })

  it('never lets a walk end inside a wall', () => {
    const bot = createBot('wander', 3)
    const s = createDeadwatch({ seed: 3 })
    while (s.t < 60) {
      step(s, { ...bot.input(s), run: true })
      const { x, z } = s.player
      const inside = SOLIDS.find((b) => b.y0 < 1 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1)
      if (inside) expect.fail(`inside a ${inside.kind} at ${x}, ${z}`)
    }
  })

  it('lets the dead reach a player who stands anywhere, from every opening', () => {
    for (const [x, z] of [[9.5, 11.5], [24, 6], [2.5, 2.5], [25, 17], [12, 4.5]] as const)
      for (const o of OPENINGS) {
        const s = alone(x, z)
        const g = put(s, o.in.x, o.in.z)
        const hurt = run(s, 25).some((e) => e.type === 'hurt')
        expect(hurt, `from opening ${o.id} to ${x}, ${z}: it stands at ${g.x.toFixed(1)}, ${g.z.toFixed(1)}`).toBe(true)
      }
  })
})

describe('a match', () => {
  it('replays exactly from its seed and inputs', () => {
    const play = (seed: number): string => {
      const h = deadwatchHands('practised', seed)
      playDeadwatch(h, 60)
      return JSON.stringify(h.match)
    }
    expect(play(41)).toBe(play(41))
    expect(play(42)).not.toBe(play(41))
  })

  it('never tells a hand where the dead are: with nothing to see it does the same whoever is behind the wall', () => {
    const inputs = (someone: boolean): string => {
      const h = deadwatchHands('pro', 9)
      const s = alone(24, 6)
      if (someone) put(s, 2.5, 2.5)
      const out: string[] = []
      for (let i = 0; i < 90; i++) {
        const input = h.player.input(s)
        out.push(JSON.stringify(input))
        step(s, input)
      }
      return out.join()
    }
    expect(inputs(true)).toBe(inputs(false))
  })
})

describe('the report', () => {
  // (user, 2026-12-14) "if you're just sitting around in Overlock or if you're just playing on autopilot, people are
  // just going to be so annoyed." Judged from 20 s in, with the wave on and the player up: the walk of the first ones
  // in and the seconds on the floor are no evidence either way.
  it.each(BOT_KINDS)('never takes %s for play for long', (kind) => {
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const judged = reports(kind, seed, 180).filter((r) => r.at >= 20 && r.phase === 'play')
      const passed = judged.filter((r) => r.status.kind === 'active').length / judged.length
      expect(passed, `seed ${seed}: read as play ${Math.round(100 * passed)}% of ${judged.length} s`).toBeLessThan(0.15)
    }
  })

  it('takes a call-out with the mouse at rest for play, and holds the wait to get up against nobody', () => {
    const s = createDeadwatch({ seed: 3 })
    run(s, 10)
    step(s, { ...STILL, talk: true })
    expect(s.player.stillSec).toBe(0)
    while (s.phase !== 'down') step(s, STILL)
    const still = s.player.stillSec
    while (s.phase === 'down') step(s, STILL)
    expect(s.player.stillSec).toBeCloseTo(still, 6)
  })

  it('adds up: the counts since each report sum to the totals', () => {
    const rs = reports('practised', 7, 120)
    const last = rs[rs.length - 1]!
    for (const k of ['kills', 'headshots', 'shots', 'hits', 'damageTaken', 'deaths'] as const)
      expect(rs.reduce((n, r) => n + r[k], 0), k).toBe(last.totals[k])
  })
})

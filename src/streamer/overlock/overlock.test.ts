import { describe, expect, it } from 'vitest'
import { createOverlock, step } from './engine'
import { createBot } from './bot'
import type { BotKind } from './bot'
import { IDLE_SEC, makeReport } from './report'
import type { OverlockReport } from './report'

/** Plays one round with a scripted player, reporting each second the way the view does. */
function play(kind: BotKind, seed: number, matchSec = 90, untilSec = Infinity) {
  const s = createOverlock({ seed, matchSec })
  const bot = createBot(kind, seed)
  const reports: OverlockReport[] = []
  let prev: OverlockReport | null = null
  let next = 1
  while (s.phase !== 'over' && s.t < untilSec) {
    step(s, bot.input(s))
    if (s.t >= next) {
      prev = makeReport(s, prev, true)
      reports.push(prev)
      next += 1
    }
  }
  return { s, reports }
}

/** Reports from the stretch where the gang is out and the round is on: what the audience judges. */
const judged = (reports: OverlockReport[]) => reports.filter((r) => r.at >= 10 && r.phase === 'play')

describe('Overlock', () => {
  it('replays a match exactly from its seed and inputs', () => {
    const a = play('skilled', 41, 90, 40).s
    const b = play('skilled', 41, 90, 40).s
    expect(JSON.stringify(b)).toBe(JSON.stringify(a))
    const c = play('skilled', 42, 90, 40).s
    expect(JSON.stringify(c)).not.toBe(JSON.stringify(a))
  })

  it('a skilled player scores well and reads as active', () => {
    for (const seed of [1, 2, 3]) {
      const { s, reports } = play('skilled', seed)
      const t = s.roundTotals
      expect(t.kills).toBeGreaterThanOrEqual(40)
      expect(t.hits / t.shots).toBeGreaterThan(0.8)
      expect(t.deaths).toBe(0)
      expect(s.score).toBeGreaterThan(50000)
      const play_ = judged(reports)
      const active = play_.filter((r) => r.status.kind === 'active').length
      expect(active / play_.length).toBeGreaterThanOrEqual(0.95)
      expect(play_.every((r) => r.perf > 0.3)).toBe(true)
    }
  })

  it('a player who never moves the aim reads as autopilot, and one who does nothing as idle', () => {
    for (const seed of [1, 2]) {
      // The crosshair parked mid-screen, the trigger pulled now and then: lucky kills do not make it play.
      const frozen = judged(play('frozen', seed).reports)
      expect(frozen.length).toBeGreaterThan(40)
      expect(frozen.every((r) => r.status.kind !== 'active')).toBe(true)
      const parked = frozen.filter((r) => r.status.kind === 'autopilot' && r.status.why === 'frozen-aim')
      expect(parked.length / frozen.length).toBeGreaterThan(0.8)
      const idle = judged(play('idle', seed).reports)
      expect(idle.every((r) => r.status.kind === 'idle' && r.status.why === 'no-input')).toBe(true)
      // Spraying at random is autopilot too.
      const spray = judged(play('spray', seed).reports)
      expect(spray.filter((r) => r.status.kind !== 'active').length / spray.length).toBeGreaterThan(0.9)
    }
  })

  it('a struggling player who aims and misses still reads as active, not autopilot', () => {
    const { s, reports } = play('novice', 4)
    expect(s.roundTotals.hits / s.roundTotals.shots).toBeLessThan(0.5)
    expect(judged(reports).every((r) => r.status.kind === 'active')).toBe(true)
  })

  it('an unfocused game reads as idle, whatever happens in it', () => {
    const s = createOverlock({ seed: 5 })
    const bot = createBot('skilled', 5)
    while (s.t < 12) step(s, bot.input(s))
    expect(makeReport(s, null, true).status.kind).toBe('active')
    expect(makeReport(s, null, false).status).toEqual({ kind: 'idle', why: 'unfocused' })
  })

  it('runs a 90 second round to its end with every number sane, and a new round on a click', () => {
    for (const kind of ['casual', 'idle'] as BotKind[]) {
      const { s, reports } = play(kind, 7)
      expect(s.phase).toBe('over')
      expect(s.t).toBeGreaterThanOrEqual(92)
      expect(s.t).toBeLessThan(93)
      const numbers = JSON.stringify(s).match(/-?\d+(\.\d+)?(e[-+]?\d+)?|null|NaN|Infinity/g) ?? []
      expect(numbers.filter((n) => n === 'NaN' || n === 'Infinity')).toEqual([])
      expect(s.player.hp).toBeGreaterThanOrEqual(0)
      expect(s.player.hp).toBeLessThanOrEqual(100)
      expect(reports.length).toBeGreaterThanOrEqual(90)
      // Reports add up: the counts since each report sum to the totals.
      const sum = reports.reduce((n, r) => n + r.kills, 0)
      expect(sum).toBe(reports[reports.length - 1]!.totals.kills)
      if (kind === 'idle') expect(s.roundTotals.deaths).toBeGreaterThan(3)
    }
    const s = play('casual', 7).s
    const aim = s.player.aim
    for (let i = 0; i < 90; i++) step(s, { aim, fire: false, cover: false, reload: false })
    step(s, { aim, fire: true, cover: false, reload: false })
    expect(s.phase).toBe('intro')
    expect(s.round).toBe(2)
    expect(s.score).toBe(0)
  })

  it('reports the moments chat reacts to: headshots, multikills and deaths', () => {
    const skilled = play('skilled', 3).reports.flatMap((r) => r.moments.map((m) => m.kind))
    expect(skilled).toContain('headshot')
    expect(skilled).toContain('multikill')
    const idle = play('idle', 3).reports.flatMap((r) => r.moments)
    expect(idle.filter((m) => m.kind === 'death').length).toBeGreaterThan(3)
    expect(idle.every((m) => m.kind !== 'death' || m.valence === -1)).toBe(true)
  })
})

// (play-w3f) Overlock read idle after 3 s without input: a player behind cover between squads, or pressing T to talk
// with the mouse at rest, was "idle", and idle is worse than an empty frame on stream.
describe('what reads as idle', () => {
  /** A casual player for `playSec`, then `rest` until `untilSec`; the status of every report in the rest. */
  function rests(rest: 'cover' | 'talk' | 'nothing', seed: number, playSec = 20, untilSec = 32): OverlockReport['status'][] {
    const s = createOverlock({ seed, matchSec: 0 })
    const bot = createBot('casual', seed)
    let prev: OverlockReport | null = null
    let next = 1
    const out: OverlockReport['status'][] = []
    let aim = { x: 0, y: -40 }
    let talkAt = -99
    while (s.t < untilSec) {
      const resting = s.t >= playSec
      const talk = rest === 'talk' && resting && s.t - talkAt >= 2
      if (talk) talkAt = s.t
      const input = resting ? { aim, fire: false, cover: rest === 'cover', reload: false, talk } : bot.input(s)
      if (!resting) aim = input.aim
      step(s, input)
      if (s.t >= next) {
        prev = makeReport(s, prev, true)
        if (resting && s.phase === 'play') out.push(prev.status)
        next += 1
      }
    }
    return out
  }

  it('holding cover is playing, and so is calling out with the mouse at rest', () => {
    for (const seed of [1, 2, 3]) {
      for (const rest of ['cover', 'talk'] as const)
        expect(rests(rest, seed).map((st) => st.kind), `${rest}, seed ${seed}`).not.toContain('idle')
    }
  })

  it('a lull with no input at all reads idle only past IDLE_SEC, longer than any lull a playing human has', () => {
    expect(IDLE_SEC).toBeGreaterThanOrEqual(6)
    const st = rests('nothing', 1, 20, 20 + IDLE_SEC + 3)
    expect(st.slice(0, IDLE_SEC - 1).map((x) => x.kind)).not.toContain('idle')
    expect(st.at(-1)).toEqual({ kind: 'idle', why: 'no-input' })
  })

  it("a respawn's wait is no lull of the player's: the still seconds stand while the player is down", () => {
    for (const seed of [1, 2, 3]) {
      const s = createOverlock({ seed, matchSec: 0 })
      const bot = createBot('idle', seed)
      while (s.t < 60 && s.phase !== 'down') step(s, bot.input(s))
      expect(s.phase, `seed ${seed}`).toBe('down')
      const still = s.player.stillSec
      const at = s.t
      while (s.phase === 'down') step(s, bot.input(s))
      expect(s.t - at, `seed ${seed}`).toBeGreaterThan(2.5)
      expect(s.player.stillSec, `seed ${seed}`).toBeCloseTo(still, 6)
    }
  })
})

import { describe, expect, it } from 'vitest'
import { createDeadwatch, step } from './engine'
import { createBot } from './bot'
import type { BotKind } from './bot'
import { FULL_MARKS_KPM, GLANCE_SEC, IDLE_SEC, WINDOW_SEC, killsAMinute, makeReport, perfOf } from './report'
import { roundHitRate, roundPlayedSec } from './report'
import type { DeadwatchReport } from './report'

/**
 * Plays one round with one of Deadwatch's scripted players (bot.ts: skilled, casual and novice are aimbots that read
 * the state, nobody's hands; frozen, spray and idle are ways of not playing), reporting each second the way the view
 * does.
 */
function play(kind: BotKind, seed: number, matchSec = 90, untilSec = Infinity) {
  const s = createDeadwatch({ seed, matchSec })
  const bot = createBot(kind, seed)
  const reports: DeadwatchReport[] = []
  let prev: DeadwatchReport | null = null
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
const judged = (reports: DeadwatchReport[]) => reports.filter((r) => r.at >= 10 && r.phase === 'play')

describe('Deadwatch', () => {
  it('replays a match exactly from its seed and inputs', () => {
    const a = play('skilled', 41, 90, 40).s
    const b = play('skilled', 41, 90, 40).s
    expect(JSON.stringify(b)).toBe(JSON.stringify(a))
    const c = play('skilled', 42, 90, 40).s
    expect(JSON.stringify(c)).not.toBe(JSON.stringify(a))
  })

  it('the skilled aimbot scores well and reads as active', () => {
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

  it('the novice aimbot, aiming and missing most shots, still reads as active, not autopilot', () => {
    const { s, reports } = play('novice', 4)
    expect(s.roundTotals.hits / s.roundTotals.shots).toBeLessThan(0.5)
    expect(judged(reports).every((r) => r.status.kind === 'active')).toBe(true)
  })

  // Its first GLANCE_SEC a glance, the match read as if the keys were on it (report.ts; verify-back-w3p-r1).
  it('an unfocused game reads as idle once the keys have been off it a glance, whatever happens in it', () => {
    const s = createDeadwatch({ seed: 5 })
    const bot = createBot('skilled', 5)
    while (s.t < 12) step(s, bot.input(s))
    expect(makeReport(s, null, true).status.kind).toBe('active')
    const left = makeReport(s, null, false)
    expect(left.status.kind).toBe('active')
    while (s.t < 12 + GLANCE_SEC + 0.1) step(s, bot.input(s))
    expect(makeReport(s, left, false).status).toEqual({ kind: 'idle', why: 'unfocused' })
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

// (play-w3f) Deadwatch read idle after 3 s without input: a player behind cover between squads, or pressing T to talk
// with the mouse at rest, was "idle", and idle is worse than an empty frame on stream.
describe('what reads as idle', () => {
  /** The casual aimbot for `playSec`, then `rest` until `untilSec`; the status of every report in the rest. */
  function rests(rest: 'cover' | 'talk' | 'nothing', seed: number, playSec = 20, untilSec = 32): DeadwatchReport['status'][] {
    const s = createDeadwatch({ seed, matchSec: 0 })
    const bot = createBot('casual', seed)
    let prev: DeadwatchReport | null = null
    let next = 1
    const out: DeadwatchReport['status'][] = []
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
      const s = createDeadwatch({ seed, matchSec: 0 })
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

describe("a person's own number", () => {
  // The round-over card states the round's kills a minute beside its hits, so a person's first round gives the number
  // FULL_MARKS_KPM is set by (build-aim-w3k item 4).
  it('is the round\'s kills x 60 / the seconds of it played: a whole round, one cut short, an endless match', () => {
    const whole = play('casual', 7).s
    expect(whole.phase).toBe('over')
    expect(roundPlayedSec(whole)).toBeCloseTo(90, 1)
    expect(killsAMinute(whole)).toBeCloseTo((whole.roundTotals.kills * 60) / 90, 1)
    expect(whole.roundTotals.kills).toBeGreaterThan(10)
    // The card stays up: the seconds played stop at the round's end, not at the clock.
    const aim = whole.player.aim
    const before = killsAMinute(whole)
    for (let i = 0; i < 120; i++) step(whole, { aim, fire: false, cover: false, reload: false })
    expect(killsAMinute(whole)).toBe(before)

    // Cut short at 30 s of play (32 s with the intro): the 30 s count, not the 90 the round would have run.
    const cut = play('casual', 7, 90, 32).s
    expect(cut.phase).not.toBe('over')
    expect(roundPlayedSec(cut)).toBeCloseTo(30, 1)
    expect(killsAMinute(cut)).toBeCloseTo((cut.roundTotals.kills * 60) / roundPlayedSec(cut), 6)
    expect(killsAMinute(cut)).toBeGreaterThan((cut.roundTotals.kills * 60) / 90)
    const endless = play('casual', 7, 0, 62).s
    expect(roundPlayedSec(endless)).toBeCloseTo(60, 1)
    expect(killsAMinute(endless)).toBeCloseTo(endless.roundTotals.kills, 1)

    // The intro counts nothing; the next round starts from nothing.
    expect(killsAMinute(createDeadwatch({ seed: 1 }))).toBe(0)
    step(whole, { aim, fire: true, cover: false, reload: false })
    expect(whole.phase).toBe('intro')
    expect(roundPlayedSec(whole)).toBe(0)
    expect(killsAMinute(whole)).toBe(0)
    expect(roundHitRate(whole)).toBeNull()
  })

  it('full marks to chat come at FULL_MARKS_KPM kills a minute, every shot a hit', () => {
    const up = { enemyUpSec: WINDOW_SEC, inputSec: WINDOW_SEC }
    const full = { sec: WINDOW_SEC, shots: 10, aimedShots: 10, aimTravel: 1, ...up }
    const at = (kpm: number, accuracy = 1): number =>
      perfOf({ ...full, kills: (kpm * WINDOW_SEC) / 60, hits: 10 * accuracy, accuracy })
    expect(at(FULL_MARKS_KPM)).toBe(1)
    expect(at(2 * FULL_MARKS_KPM)).toBe(1)
    expect(at(FULL_MARKS_KPM / 2)).toBeCloseTo(0.5, 9)
    expect(at(FULL_MARKS_KPM, 0)).toBeCloseTo(0.5, 9)
    expect(at(0)).toBe(0)
  })
})

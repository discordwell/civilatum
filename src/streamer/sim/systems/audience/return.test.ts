// The seconds after the hands come back from a trip that paused the game. Regression (verify-busy-w3l-r3, busy's open
// defect): the pause ended on the first tick the keys were back, while what tells chat the hands play still held the
// trip: Overlock's last report said "unfocused" for up to a second, then its 8 s window read the trip's seconds as
// autopilot for 3 to 4 s; Gacha Gamblor's 4 s drop rate took seconds to rebuild. A stream at 45 to 58 typed over for
// 12 s fell to 19.5-29.3 within 7 s of coming back to the practised hand's Overlock (6 of 7 seeds), and to 24.3 on
// Gacha Gamblor: coming back to the game was worth less than staying away.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'
import type { GameState } from '../../types'
import { DT, step as stepMatch } from '../../../overlock/engine'
import { makeReport, statusOf } from '../../../overlock/report'
import { overlockHands, playOverlock } from '../overlock/play'
import type { OverlockHands } from '../overlock/play'
import type { HandKind } from '../overlock/hand'
import { AUDIENCE, pausedGame, sourceValue } from '.'
import { WHY_TEXT } from '../../../content/screens'
import { stepWhy } from '../../../ui/live/WhyLine'
import { interestWhy } from './why'

type Game = 'gacha' | 'overlock'
/**
 * keys: no microphone; T every 3 s and = or - on each moment while on the game. talker: a microphone (talking while on
 * the game, quiet while typing), the camera (a big grin, a big frustrated face 1.2 s in every 12) and each ask answered
 * a second after it opens: what holds the ordinary hand's Overlock at 45 and more (no keys player's does: 25 to 47).
 */
type Player = 'keys' | 'talker'
/** Where the hands go after 60 s of play on day 2: a 12 s prompt typed (prompt), or nowhere (none, the baseline). */
type Trip = 'prompt' | 'none'

const TRIP_SEC = 12
const BACK_SEC = 20

/** When the keys leave the game on day 2 (`at`), and how long after they land in the terminal the first letter comes. */
interface Timing {
  at: number
  firstKey: number
}
/** The trip on Overlock's report beat, the first letter typed on the tick the keys land. */
const ON_BEAT: Timing = { at: 60, firstKey: 0 }
/** A person's prompt: the keys land between two Overlock reports, and the first letter comes a moment later. */
const A_PERSON: Timing = { at: 60.5, firstKey: 0.4 }

/** Day 1 as in pause.test: Gacha Gamblor spun a ball a second and called out; kept per seed, a copy for each run. */
const day1 = new Map<number, GameState>()
function afterDay1(seed: number): GameState {
  let s = day1.get(seed)
  if (!s) {
    s = createGame(seed)
    dispatch(s, { type: 'clock/goLive' })
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    while (s.clock.phase === 'live') {
      const last = s.gacha.machine.lastRelease
      if (last === null || s.clock.sec - last >= 1) dispatch(s, { type: 'gacha/spin', count: 1 })
      if (Math.round(s.clock.sec * 10) % 30 === 0) dispatch(s, { type: 'stream/callout' })
      step(s, TICK_SEC)
    }
    day1.set(seed, s)
  }
  return structuredClone(s)
}

/** The hands on the game for one tick, as the player plays it. */
function play(s: GameState, game: Game, player: Player, seen: Set<number>): void {
  const now = s.clock.sec
  if (game === 'gacha') {
    const last = s.gacha.machine.lastRelease
    if (last === null || now - last >= 1) dispatch(s, { type: 'gacha/spin', count: 1 })
  }
  if (Math.round(now * 10) % 30 === 0) dispatch(s, { type: 'stream/callout' })
  for (const m of s.audience.moments) {
    if (seen.has(m.id)) continue
    seen.add(m.id)
    dispatch(s, { type: 'stream/emote', expr: m.valence > 0 ? 'happy' : 'frustrated' })
  }
  if (player === 'talker')
    for (const ask of s.chat.asks)
      if (now - ask.at >= 1) dispatch(s, { type: 'chat/reply', id: ask.id, option: ask.wrong === 0 ? 1 : 0 })
}

/** What the line under the needle shows (held, as the top bar holds it), and the state it speaks of, each tick back. */
interface Shown {
  words: string | null
  paused: boolean
  worth: number
  expr: string
}

interface Run {
  open: number // interest when the trip starts (or would)
  low: number // the lowest interest in the BACK_SEC after the hands come back
  away: number // the game's worth on the last tick of the trip: what it was worth paused
  back: number[] // its worth each tick after the hands come back
  held: number // seconds the game stayed paused after the hands came back (pausedGame)
  shown: Shown[] // from the trip's start to the end
}

function run(seed: number, game: Game, hand: HandKind, player: Player, trip: Trip, timing = ON_BEAT): Run {
  const s = afterDay1(seed)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  if (player === 'talker') dispatch(s, { type: 'stream/senses', mic: 'level', camera: true })
  dispatch(s, { type: 'desk/show', pane: game })
  const ol: OverlockHands = overlockHands(hand, seed)
  const term = s.agents.terminals[0]!
  const seen = new Set<number>()
  const out: Run = { open: 0, low: 100, away: 0, back: [], held: 0, shown: [] }
  let from: number | null = null
  let back: number | null = null
  let key = 0
  let line: ReturnType<typeof stepWhy> | null = null
  while (s.clock.phase === 'live' && (back === null || s.clock.sec < back + BACK_SEC)) {
    const now = s.clock.sec
    if (from === null && now >= timing.at - 1e-9) {
      from = now
      key = now + timing.firstKey
      out.open = s.audience.interest
      if (trip === 'prompt') dispatch(s, { type: 'desk/focus', pane: `term:${term.id}` })
    }
    const away = trip === 'prompt' && from !== null && back === null && now < from + TRIP_SEC - 1e-9
    if (from !== null && back === null && now >= from + TRIP_SEC - 1e-9) {
      back = now
      out.away = sourceValue(s, game)
      if (trip === 'prompt') dispatch(s, { type: 'desk/show', pane: game })
    }
    if (away && now >= key - 1e-9) {
      key = now + 1 / 7
      const p = term.prompt
      dispatch(s, p.at >= p.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
    }
    if (!away) play(s, game, player, seen)
    if (player === 'talker') {
      dispatch(s, { type: 'stream/voice', speaking: !away, level: away ? 0.03 : 0.6, yell: false })
      const beat = (now - 60) % 12
      dispatch(s, { type: 'stream/face', expr: beat >= 0 && beat < 1.2 ? 'frustrated' : 'happy', strength: 1 })
    }
    if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC, away ? 'away' : 'play')) dispatch(s, a)
    step(s, TICK_SEC)
    line = stepWhy(line, s)
    if (back !== null) {
      out.low = Math.min(out.low, s.audience.interest)
      out.back.push(sourceValue(s, game))
      if (pausedGame(s, game)) out.held += TICK_SEC
    }
    if (from !== null)
      out.shown.push({ words: line.said?.words ?? null, paused: pausedGame(s, game), worth: sourceValue(s, game), expr: s.senses.expr })
  }
  return out
}

/** The first `n` seeds from 1 whose stream stands at 45 or more when the trip starts. */
function standing(n: number, game: Game, hand: HandKind, player: Player, timing = ON_BEAT): number[] {
  const seeds: number[] = []
  for (let seed = 1; seeds.length < n && seed <= 60; seed++)
    if (run(seed, game, hand, player, 'none', timing).open >= 45) seeds.push(seed)
  return seeds
}

/**
 * Gacha Gamblor's case is a guard: on these seeds its stream held 30 before the hold too (cf53a015), and what held its
 * return's regression is "playing it again is never worth less than it was paused" below.
 */
const CASES: { name: string; game: Game; hand: HandKind; player: Player }[] = [
  { name: "Overlock, the practised hand, a keys player", game: 'overlock', hand: 'practised', player: 'keys' },
  { name: 'Overlock, the ordinary hand, a player who talks', game: 'overlock', hand: 'ordinary', player: 'talker' },
  { name: 'Gacha Gamblor, a keys player', game: 'gacha', hand: 'practised', player: 'keys' },
]

describe('the hands come back from a trip that paused the game', () => {
  it.each(CASES)('$name: a stream that stands at 45 or more never reads under 30 in the 20 s after a 12 s prompt', (c) => {
    const seeds = standing(8, c.game, c.hand, c.player)
    expect(seeds).toHaveLength(8)
    for (const seed of seeds) expect(run(seed, c.game, c.hand, c.player, 'prompt').low, `seed ${seed}`).toBeGreaterThanOrEqual(30)
  })

  // Regression (verify-dip-w3o-r2): the way back ended on every tick the keys were off the game before the trip showed,
  // so a prompt whose first letter came a moment after the keys landed, or whose keys left between two Overlock reports,
  // armed no hold at all: on the page 0 of 10 returns held, and in the sim 31 of 55 practised keys streams at 45 or more
  // went under 30 in the 20 s back (held 0 s on 96 of 96 seeds), where a letter on the focus tick held 8 s.
  it.each(CASES)("$name: a person's prompt, the first letter a moment after the keys land, gets the same return", (c) => {
    const seeds = standing(8, c.game, c.hand, c.player, A_PERSON)
    expect(seeds).toHaveLength(8)
    for (const seed of seeds) {
      const r = run(seed, c.game, c.hand, c.player, 'prompt', A_PERSON)
      // Paused for the hold's seconds back, Gacha Gamblor from its second ball (AUDIENCE.resumeRate), and never worth
      // less than it was paused while they last.
      expect(r.held, `seed ${seed}`).toBeGreaterThanOrEqual(AUDIENCE.resumeSec - 1.5)
      const back = r.back.slice(Math.round((c.game === 'gacha' ? 1.5 : 0) / TICK_SEC), Math.round(AUDIENCE.resumeSec / TICK_SEC))
      expect(Math.min(...back), `seed ${seed}`).toBeGreaterThanOrEqual(r.away - 1e-9)
    }
  })

  // The cause: coming back to the game and playing it was worth less than staying away (Gacha Gamblor 0.89 paused, then
  // 0.44, 0.40, 0.60, 0.74 while the drop rate rebuilt; Overlock 0.65 paused, then 0 and -0.30 for 4 s).
  it.each(CASES.filter((c) => c.player === 'keys'))('$name: playing it again is never worth less than it was paused', (c) => {
    for (const seed of standing(8, c.game, c.hand, c.player)) {
      const r = run(seed, c.game, c.hand, c.player, 'prompt')
      // Over the 8 s Overlock's window and Gacha Gamblor's rate take to forget the trip; for the machine from its second
      // ball (a ball a second), since one ball alone is no return to it (AUDIENCE.resumeRate).
      const back = r.back.slice(Math.round((c.game === 'gacha' ? 1.5 : 0) / TICK_SEC), Math.round(8 / TICK_SEC))
      expect(back.length, `seed ${seed}`).toBeGreaterThan(60)
      expect(Math.min(...back), `seed ${seed}`).toBeGreaterThanOrEqual(r.away - 1e-9)
    }
  })

  // The same lag in senses: T calls out what the hands do in the game, and a match whose last report still says
  // "unfocused" read as nothing done, so a call-out the moment the keys came back said nothing.
  it('hears a call-out pressed the moment the keys come back to the match', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = afterDay1(seed)
      dispatch(s, { type: 'clock/nextDay' })
      dispatch(s, { type: 'clock/goLive' })
      dispatch(s, { type: 'desk/show', pane: 'overlock' })
      const ol = overlockHands('practised', seed)
      while (s.clock.sec < 60) {
        for (const a of playOverlock(ol, TICK_SEC)) dispatch(s, a)
        step(s, TICK_SEC)
      }
      dispatch(s, { type: 'desk/focus', pane: 'term:1' })
      const term = s.agents.terminals[0]!
      while (s.clock.sec < 72) {
        const q = term.prompt
        dispatch(s, q.at >= q.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
        for (const a of playOverlock(ol, TICK_SEC, 'away')) dispatch(s, a)
        step(s, TICK_SEC)
      }
      dispatch(s, { type: 'desk/show', pane: 'overlock' })
      dispatch(s, { type: 'stream/callout' })
      expect(s.senses.say.airUntil, `seed ${seed}`).toBeGreaterThan(s.clock.sec)
    }
  })

  // The line under the needle and the facecam's word through the trip and the return: a game is called idle or on
  // autopilot only while it is not paused and reads so; the face is called bored only while it is.
  it('says only what is true of the game and the face, every tick of the trip and of the return', () => {
    const fill = (t: string, g: string): string => t.replace('{game}', g)
    for (const c of CASES) {
      const name = c.game === 'gacha' ? 'Gacha Gamblor' : 'Overlock'
      const idle = [WHY_TEXT.idle, WHY_TEXT.idleAway, WHY_TEXT.autopilot, WHY_TEXT.typing].map((t) => fill(t, name))
      for (const seed of [1, 2, 3]) {
        const r = run(seed, c.game, c.hand, c.player, 'prompt')
        r.shown.forEach((x, i) => {
          const at = `${c.name}, seed ${seed}, ${(i * TICK_SEC).toFixed(1)} s from the trip`
          if (x.words && idle.includes(x.words)) {
            expect(x.paused, at).toBe(false)
            expect(x.worth, at).toBeLessThanOrEqual(AUDIENCE.overlockAway)
          }
          if (x.words === WHY_TEXT.bored) expect(x.expr, at).toBe('bored')
        })
      }
    }
  })
})

/** What the hands do on Overlock for a tick: play it, sit still on it, wave the mouse and fire nothing, or be away. */
type OnMatch = 'play' | 'still' | 'touch' | 'away'

/**
 * One tick of the match with the hands `at` it, stepped and reported as OverlockView does (playOverlock, for a person's
 * hands, who click the round card themselves); `legacy` sends each report as cf53a015's report.ts judged it, on the
 * whole window, before the seconds the keys were away were left out of the judging.
 */
function onMatch(s: GameState, ol: OverlockHands, at: OnMatch, legacy: boolean): void {
  for (ol.acc += TICK_SEC; ol.acc >= DT - 1e-9; ol.acc -= DT) {
    const m = ol.match
    const rest = { fire: false, cover: false, reload: false }
    const wave = { x: m.player.aim.x + (Math.round(m.t / DT) % 2 ? 9 : -9), y: m.player.aim.y }
    stepMatch(m, at === 'play' ? ol.player.input(m) : at === 'touch' ? { aim: wave, ...rest } : { aim: m.player.aim, ...rest })
    if (m.t < ol.nextReportAt) continue
    const r = makeReport(m, ol.prev, at !== 'away')
    ol.prev = r
    ol.nextReportAt += 1
    dispatch(s, { type: 'overlock/report', report: legacy ? { ...r, status: statusOf(m, r.window, r.focused) } : r })
  }
}

/**
 * How the hands are on the game between trips when they do not really play it: nothing pressed (still); a touch
 * (Gacha Gamblor: one ball as the stretch starts; Overlock: the mouse waved, nothing fired); or Gacha Gamblor spun at
 * half the rate, a ball every 2 s (slow; on Overlock a touch).
 */
type Idle = 'still' | 'touch' | 'slow'

/** A stretch of a cycle: the game played as the keys player plays it, sat on as `Idle`, or left for chat or a terminal. */
interface Stretch {
  what: 'play' | Idle | 'chat' | 'term'
  sec: number
}

/** Over the 120 s of a cycle: its mean interest, a stream chat left counting 0 for its missing seconds. */
interface Cheat {
  mean: number
  dead: boolean // chat left
  away: number // seconds the keys were off the game
  held: number // seconds the keys were on the game and it was paused (pausedGame)
}

/**
 * Day 2: the game played honestly for 60 s (the keys player's hands), then for 120 s the stretches of `cycle` over and
 * over: in chat nothing is typed, in a terminal a prompt key a tick. `legacy`: the game as cf53a015 had it, before the
 * return's hold (AUDIENCE.resumeSec 0: no hold is ever armed) and with its report (onMatch).
 */
function cheat(seed: number, game: Game, cycle: Stretch[], legacy: boolean): Cheat {
  const resumeSec = AUDIENCE.resumeSec
  if (legacy) AUDIENCE.resumeSec = 0
  try {
    const s = afterDay1(seed)
    dispatch(s, { type: 'clock/nextDay' })
    dispatch(s, { type: 'clock/goLive' })
    dispatch(s, { type: 'desk/show', pane: game })
    const ol = overlockHands('practised', seed)
    const term = s.agents.terminals[0]!
    const seen = new Set<number>()
    const period = cycle.reduce((x, c) => x + c.sec, 0)
    const stretchAt = (t: number): number => {
      let u = t % period
      for (let i = 0; i < cycle.length; i++) {
        if (u < cycle[i]!.sec - 1e-9) return i
        u -= cycle[i]!.sec
      }
      return cycle.length - 1
    }
    const out: Cheat = { mean: 0, dead: false, away: 0, held: 0 }
    let sum = 0
    let was: number | null = null
    let wasAway = false
    while (s.clock.phase === 'live' && s.clock.sec < 180) {
      const t = s.clock.sec - 60
      const at = t < 0 ? null : stretchAt(t)
      const what = at === null ? 'play' : cycle[at]!.what
      const first = at !== was
      was = at
      const away = what === 'chat' || what === 'term'
      if (away && !wasAway) dispatch(s, { type: 'desk/focus', pane: what === 'chat' ? 'chat' : `term:${term.id}` })
      if (!away && wasAway) dispatch(s, { type: 'desk/show', pane: game })
      wasAway = away
      if (what === 'play') play(s, game, 'keys', seen)
      else if (what === 'term') {
        const q = term.prompt
        dispatch(s, q.at >= q.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
      } else if (!away && game === 'gacha') {
        const last = s.gacha.machine.lastRelease
        const ball = what === 'touch' ? first : what === 'slow' && (last === null || s.clock.sec - last >= 2 - 1e-9)
        if (ball) dispatch(s, { type: 'gacha/spin', count: 1 })
      }
      if (game === 'overlock') onMatch(s, ol, away ? 'away' : what === 'slow' ? 'touch' : what, legacy)
      step(s, TICK_SEC)
      if (t < 0) continue
      sum += s.audience.interest
      if (away) out.away += TICK_SEC
      else if (pausedGame(s, game)) out.held += TICK_SEC
    }
    return { ...out, mean: sum / Math.round(120 / TICK_SEC), dead: s.clock.phase !== 'live' }
  } finally {
    AUDIENCE.resumeSec = resumeSec
  }
}

describe('the return is no way to cheat', () => {
  // (Item 2 of build-dip-w3o.) What the return holds is earned by playing: a player who only comes back to the game and
  // does not play it is idle once the grace is over, as he always was.
  it('loses the paused worth for a game the hands come back to and do not play, and reads idle after the grace', () => {
    for (const seed of [1, 2, 3]) {
      for (const game of ['gacha', 'overlock'] as const) {
        const s = afterDay1(seed)
        dispatch(s, { type: 'clock/nextDay' })
        dispatch(s, { type: 'clock/goLive' })
        dispatch(s, { type: 'desk/show', pane: game })
        const ol = overlockHands('practised', seed)
        const seen = new Set<number>()
        while (s.clock.sec < 60) {
          play(s, game, 'keys', seen)
          if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC)) dispatch(s, a)
          step(s, TICK_SEC)
        }
        dispatch(s, { type: 'desk/focus', pane: 'term:1' })
        const term = s.agents.terminals[0]!
        while (s.clock.sec < 72) {
          const q = term.prompt
          dispatch(s, q.at >= q.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
          if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC, 'away')) dispatch(s, a)
          step(s, TICK_SEC)
        }
        expect(pausedGame(s, game), `seed ${seed} ${game}: paused on the trip`).toBe(true)
        dispatch(s, { type: 'desk/show', pane: game })
        const back = s.clock.sec
        const paused: boolean[] = []
        const kinds: string[] = []
        while (s.clock.sec < back + 10) {
          if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC, 'still')) dispatch(s, a)
          step(s, TICK_SEC)
          paused.push(pausedGame(s, game))
          kinds.push(interestWhy(s)?.kind ?? '-')
        }
        // Overlock holds through its grace (its report a second, a hand finding the match); the machine not at all.
        const grace = game === 'overlock' ? AUDIENCE.resumeGraceSec : 0
        const after = paused.slice(Math.round((grace + 0.2) / TICK_SEC))
        expect(after.some((p) => p), `seed ${seed} ${game}`).toBe(false)
        expect(sourceValue(s, game), `seed ${seed} ${game}`).toBe(game === 'gacha' ? AUDIENCE.gachaIdle : AUDIENCE.overlockIdle)
        expect(kinds.slice(-Math.round(3 / TICK_SEC)), `seed ${seed} ${game}`).toContain('idle')
      }
    }
  })

  // The brief's own measure: a player who leaves every 19 s for a moment and never really plays earns no more than on
  // the code before the return's hold (cf53a015: cheat's legacy), within 2 points of interest on the mean of 8 seeds;
  // nor does busy's verifier's tap (18 s typed in every 20, back for one ball). Regression (verify-dip-w3o-r1): every
  // trip re-armed the hold, so flicking to chat every few seconds kept a game the hands did not play at the worth of
  // the play they had stopped: a still Overlock with 2 s of chat in every 5 never died, where every stream died before
  // (4.85 -> 9.24); a Gacha Gamblor spun at half the rate gained 2.85 by the flick, where it gained nothing. And a
  // stream of hands that press nothing, which chat left before the hold, chat leaves still. (A hand that waves the
  // mouse on the round's results card reads active play, before and now: such a stream hovers at interest 0 to 3, and
  // which of them chat leaves by 180 s turns on a tenth of a point, so for those the mean is the measure.)
  it('pays a player who comes back without playing no more than before, within 2 points of interest', () => {
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8]
    const off = (where: 'chat' | 'term', gone: number, how: Idle, on: number): Stretch[] => [
      { what: where, sec: gone },
      { what: how, sec: on },
    ]
    const patterns: { game: Game; cycle: Stretch[] }[] = [
      ...(['gacha', 'overlock'] as const).flatMap((game) => (['still', 'touch'] as const).map((how) => ({ game, cycle: off('chat', 1, how, 18) }))),
      { game: 'gacha', cycle: off('term', 18, 'touch', 2) },
      { game: 'overlock', cycle: off('chat', 2, 'still', 3) },
      { game: 'overlock', cycle: off('chat', 2, 'still', 9) },
      { game: 'overlock', cycle: off('chat', 1, 'touch', 2) },
      { game: 'overlock', cycle: off('chat', 2, 'touch', 9) },
      { game: 'gacha', cycle: off('chat', 1, 'slow', 3) },
      { game: 'gacha', cycle: off('chat', 1, 'slow', 9) },
    ]
    for (const p of patterns) {
      const at = `${p.game}: ${p.cycle.map((c) => `${c.what} ${c.sec} s`).join(', ')}`
      const now = seeds.map((seed) => cheat(seed, p.game, p.cycle, false))
      const was = seeds.map((seed) => cheat(seed, p.game, p.cycle, true))
      const mean = (runs: { mean: number }[]): number => runs.reduce((x, r) => x + r.mean, 0) / runs.length
      expect(mean(now), at).toBeLessThanOrEqual(mean(was) + 2)
      const still = p.cycle.every((c) => c.what === 'still' || c.what === 'chat' || c.what === 'term')
      if (still) was.forEach((r, i) => r.dead && expect(now[i]!.dead, `${at}, seed ${seeds[i]}`).toBe(true))
    }
  })

  // Regression (verify-dip-w3o-r2): the hold was resumeSec whatever the trip, so a second of chat after 8 s of play
  // bought 8 s of the full rate's worth for a machine spun at half the rate after it (mean interest +3.27 on seeds
  // 4701-4708, held 56 s of 120), where the same play with no flick earned the same before and after. Back from a
  // flick, the measure lags as long as the flick: the game is held no longer.
  it('holds a game no longer than the trips its measure still holds: a second away buys a second', () => {
    const seeds = [4701, 4702, 4703, 4704, 4705, 4706, 4707, 4708]
    const patterns: { game: Game; cycle: Stretch[] }[] = [
      { game: 'gacha', cycle: [{ what: 'play', sec: 8 }, { what: 'chat', sec: 1 }, { what: 'slow', sec: 8 }] },
      { game: 'gacha', cycle: [{ what: 'play', sec: 8 }, { what: 'chat', sec: 0.5 }, { what: 'slow', sec: 8 }] },
      { game: 'gacha', cycle: [{ what: 'play', sec: 8 }, { what: 'chat', sec: 1 }, { what: 'touch', sec: 8 }] },
      { game: 'overlock', cycle: [{ what: 'play', sec: 9 }, { what: 'chat', sec: 1 }, { what: 'touch', sec: 9 }] },
      { game: 'overlock', cycle: [{ what: 'play', sec: 8 }, { what: 'chat', sec: 1 }, { what: 'still', sec: 10 }] },
    ]
    for (const p of patterns) {
      const at = `${p.game}: ${p.cycle.map((c) => `${c.what} ${c.sec} s`).join(', ')}`
      const now = seeds.map((seed) => cheat(seed, p.game, p.cycle, false))
      const was = seeds.map((seed) => cheat(seed, p.game, p.cycle, true))
      const mean = (runs: { mean: number }[]): number => runs.reduce((x, r) => x + r.mean, 0) / runs.length
      expect(mean(now), at).toBeLessThanOrEqual(mean(was) + 1)
      // Overlock's measure sees the keys back at its next report, up to a second after they are.
      const returns = Math.ceil(120 / p.cycle.reduce((x, c) => x + c.sec, 0))
      for (const [i, r] of now.entries()) expect(r.held, `${at}, seed ${seeds[i]}`).toBeLessThanOrEqual(r.away + returns * 1.05)
    }
  })
})

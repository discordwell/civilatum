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
import { makeReport } from '../../../overlock/report'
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
  shown: Shown[] // from the trip's start to the end
}

function run(seed: number, game: Game, hand: HandKind, player: Player, trip: Trip): Run {
  const s = afterDay1(seed)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  if (player === 'talker') dispatch(s, { type: 'stream/senses', mic: 'level', camera: true })
  dispatch(s, { type: 'desk/show', pane: game })
  const ol: OverlockHands = overlockHands(hand, seed)
  const term = s.agents.terminals[0]!
  const seen = new Set<number>()
  const out: Run = { open: 0, low: 100, away: 0, back: [], shown: [] }
  let from: number | null = null
  let back: number | null = null
  let key = 0
  let line: ReturnType<typeof stepWhy> | null = null
  while (s.clock.phase === 'live' && (back === null || s.clock.sec < back + BACK_SEC)) {
    const now = s.clock.sec
    if (from === null && now >= 60) {
      from = now
      out.open = s.audience.interest
      if (trip === 'prompt') dispatch(s, { type: 'desk/focus', pane: `term:${term.id}` })
    }
    const away = trip === 'prompt' && from !== null && back === null && now < from + TRIP_SEC - 1e-9
    if (from !== null && back === null && now >= from + TRIP_SEC - 1e-9) {
      back = now
      out.away = sourceValue(s, game)
      if (trip === 'prompt') dispatch(s, { type: 'desk/show', pane: game })
    }
    if (away && now >= key) {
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
    }
    if (from !== null)
      out.shown.push({ words: line.said?.words ?? null, paused: pausedGame(s, game), worth: sourceValue(s, game), expr: s.senses.expr })
  }
  return out
}

/** The first `n` seeds from 1 whose stream stands at 45 or more when the trip starts. */
function standing(n: number, game: Game, hand: HandKind, player: Player): number[] {
  const seeds: number[] = []
  for (let seed = 1; seeds.length < n && seed <= 60; seed++) if (run(seed, game, hand, player, 'none').open >= 45) seeds.push(seed)
  return seeds
}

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

/**
 * The hands on `game` without playing it for one tick: nothing pressed (still), or a touch (Gacha Gamblor: one ball the
 * first tick back; Overlock: the mouse waved, nothing fired).
 */
function idleHands(s: GameState, game: Game, ol: OverlockHands, how: 'still' | 'touch', first: boolean): void {
  if (game === 'gacha') {
    if (how === 'touch' && first) dispatch(s, { type: 'gacha/spin', count: 1 })
    return
  }
  if (how === 'still') {
    for (const a of playOverlock(ol, TICK_SEC, 'still')) dispatch(s, a)
    return
  }
  for (ol.acc += TICK_SEC; ol.acc >= DT - 1e-9; ol.acc -= DT) {
    const m = ol.match
    stepMatch(m, { aim: { x: m.player.aim.x + (Math.round(m.t / DT) % 2 ? 9 : -9), y: m.player.aim.y }, fire: false, cover: false, reload: false })
    if (m.t < ol.nextReportAt) continue
    ol.prev = makeReport(m, ol.prev, true)
    ol.nextReportAt += 1
    dispatch(s, { type: 'overlock/report', report: ol.prev })
  }
}

/**
 * Day 2: the game played honestly for 60 s (the keys player's hands), then for 120 s the hands are away `gone` s in
 * every `every` (in chat, nothing typed) and on the game in between without playing it (`how`). The mean interest over
 * the 120 s, a stream chat left counting 0 for its missing seconds.
 */
function cheat(seed: number, game: Game, how: 'still' | 'touch', every: number, gone: number): number {
  const s = afterDay1(seed)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: game })
  const ol = overlockHands('practised', seed)
  const seen = new Set<number>()
  let sum = 0
  let wasAway = false
  let first = false
  while (s.clock.phase === 'live' && s.clock.sec < 180) {
    const t = s.clock.sec - 60
    const away = t >= 0 && t % every < gone
    if (away && !wasAway) dispatch(s, { type: 'desk/focus', pane: 'chat' })
    if (!away && wasAway) dispatch(s, { type: 'desk/show', pane: game })
    first = !away && wasAway
    wasAway = away
    if (t < 0) {
      play(s, game, 'keys', seen)
      if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC)) dispatch(s, a)
    } else if (away) {
      if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC, 'away')) dispatch(s, a)
    } else idleHands(s, game, ol, how, first)
    step(s, TICK_SEC)
    if (t >= 0) sum += s.audience.interest
  }
  return sum / Math.round(120 / TICK_SEC)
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

  // The brief's own measure: a player who leaves every 19 s for a moment and never really plays earns no more than with
  // the return held as it was before (AUDIENCE.resumeSec 0: the pause ends the tick the keys are back), within 2 points
  // of interest on the mean of 8 seeds; and nor does busy's verifier's tap (18 s away in every 20, back for one ball).
  it('pays a player who comes back without playing no more than before, within 2 points of interest', () => {
    const seeds = [1, 2, 3, 4, 5, 6, 7, 8]
    const mean = (f: (seed: number) => number): number => seeds.reduce((x, seed) => x + f(seed), 0) / seeds.length
    const patterns = [
      ...(['gacha', 'overlock'] as const).flatMap((game) => (['still', 'touch'] as const).map((how) => ({ game, how, every: 19, gone: 1 }))),
      { game: 'gacha' as const, how: 'touch' as const, every: 20, gone: 18 },
    ]
    const resumeSec = AUDIENCE.resumeSec
    for (const p of patterns) {
      const now = mean((seed) => cheat(seed, p.game, p.how, p.every, p.gone))
      AUDIENCE.resumeSec = 0
      try {
        const was = mean((seed) => cheat(seed, p.game, p.how, p.every, p.gone))
        expect(now, `${p.game} ${p.how}, away ${p.gone} s in every ${p.every}`).toBeLessThanOrEqual(was + 2)
      } finally {
        AUDIENCE.resumeSec = resumeSec
      }
    }
  })
})

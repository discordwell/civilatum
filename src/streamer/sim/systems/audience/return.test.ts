// The seconds after the hands come back from a trip that paused the game. Regression (verify-busy-w3l-r3, busy's open
// defect): the pause ended on the first tick the keys were back, while each game's measure of the hands' play still
// held the trip: Overlock's last report said "unfocused" for up to a second, then its 8 s window read the trip's seconds
// as autopilot for 3 to 4 s and its kills as none; Gacha Gamblor's 4 s drop rate took seconds to rebuild. A stream at
// 45 to 58 typed over for 12 s fell to 19.5-29.3 within 7 s of coming back. Three rounds of a timed hold on top of that
// (build-dip-w3o) each failed on a new hole; the last (verify-dip-w3o-r3): an ask answered 6 to 10 s before a prompt used
// the hold up, so the prompt's return fell off the old cliff on every seed. Now each measure counts only the seconds
// the keys were on the game (overlock/report makeReport, audience gachaRate), and there is no hold.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'
import type { GameState } from '../../types'
import { DT, step as stepMatch } from '../../../overlock/engine'
import { WINDOW_SEC, makeReport, perfOf, statusOf, windowOf } from '../../../overlock/report'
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
 * the game, quiet while away), the camera (a big grin, a big frustrated face 1.2 s in every 12) and each ask answered a
 * second after it opens.
 */
type Player = 'keys' | 'talker'

/**
 * Where the hands go on day 2, each trip [start, seconds, where]: a prompt typed (term), an ask answered or a Say line
 * typed (chat), a mail answered (inbox).
 */
type Trip = [number, number, 'term' | 'chat' | 'inbox']
/** A person's prompt: the keys land between two of Overlock's reports, the first letter 0.4 s later. */
const PROMPT: Trip[] = [[60.5, 12, 'term']]
/** An ask answered 9 s before the prompt (verify-dip-w3o-r3, defect A: the prompt's return held nothing on any seed). */
const ASK_FIRST: Trip[] = [[51.5, 1, 'chat'], [60.5, 12, 'term']]
/** A Say line typed 6 s before it, and two prompts 10 s apart. */
const SAY_FIRST: Trip[] = [[54.5, 2, 'chat'], [60.5, 12, 'term']]
const TWO_PROMPTS: Trip[] = [[60.5, 12, 'term'], [82.5, 12, 'term']]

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

function day2(seed: number, game: Game, player: Player): GameState {
  const s = afterDay1(seed)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  if (player === 'talker') dispatch(s, { type: 'stream/senses', mic: 'level', camera: true })
  dispatch(s, { type: 'desk/show', pane: game })
  return s
}

/** The hands on the game for one tick, as the player plays it; returns whether a ball was dropped. */
function play(s: GameState, game: Game, player: Player, seen: Set<number>): boolean {
  const now = s.clock.sec
  let ball = false
  if (game === 'gacha') {
    const last = s.gacha.machine.lastRelease
    if (last === null || now - last >= 1 - 1e-9) {
      dispatch(s, { type: 'gacha/spin', count: 1 })
      ball = true
    }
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
  return ball
}

/** A half second after a return, while the hands play the game again. */
interface Back {
  trip: number // which trip it followed
  since: number // seconds since the keys came back
  worth: number // the game's worth now (sourceValue)
  paused: number // the paused worth when the hands left on that trip: pausedShare x what it was worth played
  autopilot: boolean // Overlock's report reads autopilot: how the hands play by its own rule
  shooting: boolean // Overlock: the hands were shooting when they left, or have fired since they came back
}

interface Run {
  back: Back[]
  /** Chat's lines posted while a trip paused the game, or in the 2 s back while the hands played it. */
  chat: string[]
  /** Each tick from the first trip on: the line's words, whether the game is paused, its worth, the face, the match. */
  shown: { words: string | null; paused: boolean; worth: number; expr: string; phase: string; autopilot: boolean }[]
}

/**
 * Day 2: the player plays `game` from the start; the keys go on each trip of `trips` (the first prompt letter 0.4 s
 * after they land, then a letter every 1/7 s; an ask answered or a Say line typed in chat; a reply mashed in the inbox),
 * and come back to the game, which the hands play again at once. Each half second of the first WINDOW_SEC after a
 * return in which the hands play (Overlock: alive and an aim or fire input in the last 2 s; Gacha Gamblor: a ball by
 * hand in the last 2 s) is recorded with the paused worth of the trip it followed.
 */
function run(seed: number, game: Game, hand: HandKind, player: Player, trips: Trip[], hold = 20): Run {
  const s = day2(seed, game, player)
  const ol: OverlockHands = overlockHands(hand, seed)
  const term = s.agents.terminals[0]!
  const seen = new Set<number>()
  const out: Run = { back: [], chat: [], shown: [] }
  let logged = s.chat.log.length ? s.chat.log[s.chat.log.length - 1]!.id : -1
  const end = trips[trips.length - 1]![0] + trips[trips.length - 1]![1] + hold
  let cur = -1
  let key = 0
  let paused = 0
  let backAt: number | null = null
  let handBall = -Infinity
  let aimAt = -Infinity
  let aim = { ...ol.match.player.aim }
  let shots = ol.match.totals.shots
  let line: ReturnType<typeof stepWhy> | null = null
  while (s.clock.phase === 'live' && s.clock.sec < end - 1e-9) {
    const now = s.clock.sec
    const at = trips.findIndex(([from, sec]) => now >= from - 1e-9 && now < from + sec - 1e-9)
    if (at >= 0 && at !== cur) {
      cur = at
      paused = AUDIENCE.pausedShare * s.audience.played[game]
      const where = trips[at]![2]
      dispatch(s, { type: 'desk/focus', pane: where === 'term' ? `term:${term.id}` : where })
      key = now + (where === 'term' ? 0.4 : 0.3)
      backAt = null
    }
    if (at < 0 && cur >= 0 && backAt === null) {
      backAt = now
      dispatch(s, { type: 'desk/show', pane: game })
    }
    const away = at >= 0
    if (away && now >= key - 1e-9) {
      key = now + 1 / 7
      const where = trips[at]![2]
      if (where === 'term') {
        const p = term.prompt
        dispatch(s, p.at >= p.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
      } else if (where === 'chat') {
        const ask = s.chat.asks[0]
        if (ask) dispatch(s, { type: 'chat/reply', id: ask.id, option: ask.wrong === 0 ? 1 : 0 })
        else dispatch(s, { type: 'stream/say', keys: 1 })
      } else dispatch(s, { type: 'inbox/type', keys: 1 })
    }
    if (!away && play(s, game, player, seen)) handBall = now
    if (player === 'talker') {
      dispatch(s, { type: 'stream/voice', speaking: !away, level: away ? 0.03 : 0.6, yell: false })
      const beat = (now - 60) % 12
      dispatch(s, { type: 'stream/face', expr: beat >= 0 && beat < 1.2 ? 'frustrated' : 'happy', strength: 1 })
    }
    if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC, away ? 'away' : 'play')) dispatch(s, a)
    step(s, TICK_SEC)
    line = stepWhy(line, s)
    const t = s.clock.sec
    const m = ol.match
    if (Math.abs(m.player.aim.x - aim.x) > 0.5 || Math.abs(m.player.aim.y - aim.y) > 0.5 || m.totals.shots !== shots) aimAt = t
    aim = { ...m.player.aim }
    shots = m.totals.shots
    const autopilot = game === 'overlock' && s.audience.inputs.overlock.autopilot
    if (cur >= 0)
      out.shown.push({
        words: line.said?.words ?? null,
        paused: pausedGame(s, game),
        worth: sourceValue(s, game),
        expr: s.senses.expr,
        phase: m.phase,
        autopilot,
      })
    const fresh = s.chat.log.filter((l) => l.id > logged)
    if (fresh.length) logged = fresh[fresh.length - 1]!.id
    const said = fresh.flatMap((l) => (l.kind === 'msg' ? [l.text] : []))
    if ((away && pausedGame(s, game)) || (backAt !== null && t - backAt <= 2 && t - aimAt < 2 && !autopilot)) out.chat.push(...said)
    const half = Math.abs(t * 2 - Math.round(t * 2)) < 1e-6
    const playing = game === 'overlock' ? m.phase !== 'down' && t - aimAt < 2 : t - handBall < 2
    if (!away && backAt !== null && half && t - backAt < WINDOW_SEC - 1e-9 && playing)
      out.back.push({
        trip: cur,
        since: t - backAt,
        worth: sourceValue(s, game),
        paused,
        autopilot,
        shooting: game === 'gacha' || ol.prev === null || ol.prev.lent !== false || ol.prev.firedBack,
      })
  }
  return out
}

const CASES: { name: string; game: Game; hand: HandKind; player: Player }[] = [
  { name: 'Overlock, the practised hand, a keys player', game: 'overlock', hand: 'practised', player: 'keys' },
  { name: 'Overlock, the ordinary hand, a player who talks', game: 'overlock', hand: 'ordinary', player: 'talker' },
  { name: 'Gacha Gamblor, a keys player', game: 'gacha', hand: 'practised', player: 'keys' },
]
const SHAPES: { name: string; trips: Trip[] }[] = [
  { name: "a person's 12 s prompt", trips: PROMPT },
  { name: 'an ask 9 s before it', trips: ASK_FIRST },
  { name: 'a Say line 6 s before it', trips: SAY_FIRST },
  { name: 'two prompts 10 s apart', trips: TWO_PROMPTS },
]
const SEEDS = [1, 2, 3, 4, 5, 6]

describe('the hands come back from a trip that paused the game', () => {
  // (Item 1 of build-back-w3p.) The return costs nothing of its own: playing it again, the game is never worth less
  // than it was paused, until its own measure holds a full window of the new play. Left out, and counted so they stay
  // rare, are the half seconds that are how the hands play by the match's own rule, not the return: Overlock's report
  // reads autopilot (no shot with the gang out for 3 s this round, a frozen aim, a spray), or the hands were not shooting
  // when they left or have not fired in JUDGE_UP_SEC of the gang out since they came back (they are measured on the
  // match's every second then).
  it.each(CASES)('$name: playing it again is never worth less than it was paused', (c) => {
    let checked = 0
    let left = 0
    for (const shape of SHAPES)
      for (const seed of SEEDS)
        for (const b of run(seed, c.game, c.hand, c.player, shape.trips).back) {
          checked++
          if (b.autopilot || !b.shooting) left++
          else expect(b.worth, `${shape.name}, seed ${seed}, trip ${b.trip}, ${b.since.toFixed(1)} s back`).toBeGreaterThanOrEqual(b.paused - 1e-9)
        }
    expect(checked).toBeGreaterThan(SHAPES.length * SEEDS.length * 8)
    expect(left).toBeLessThan(checked / 10)
  })

  // The cause, on Overlock's report: back from 12 s away, the report read the trip's seconds, no kills; now the hands
  // come back to the play they left. Regression (verify-busy-w3l-r3; build-back-w3p): perf back was 0 on every seed.
  it("reads Overlock's play from before the trip once the hands play it again, not the trip", () => {
    const ratios: number[] = []
    for (let seed = 1; seed <= 12; seed++) {
      const h = overlockHands('practised', seed)
      let left = 0
      for (const a of playOverlock(h, 40)) if (a.type === 'overlock/report') left = a.report.perf
      playOverlock(h, 12, 'away')
      const back = playOverlock(h, 2).flatMap((a) => (a.type === 'overlock/report' && a.report.lent ? [a.report] : []))
      if (left < 0.4 || back.length === 0) continue
      // Its first second away counts as a second on the match with nothing pressed (overlock/report GLANCE_SEC).
      expect(back[0]!.perf, `seed ${seed}`).toBeGreaterThan(0)
      ratios.push(back[0]!.perf / left)
    }
    expect(ratios.length).toBeGreaterThanOrEqual(4)
    expect(ratios.reduce((a, b) => a + b, 0) / ratios.length).toBeGreaterThan(0.6)
  })

  // The same lag in senses: T calls out what the hands do in the game, and a match whose report had not seen them back
  // yet read as nothing done, so a call-out the moment the keys came back said nothing (verify-busy-w3l-r3).
  it('hears a call-out pressed the moment the keys come back to the match', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = day2(seed, 'overlock', 'keys')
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
        const r = run(seed, c.game, c.hand, c.player, ASK_FIRST)
        r.shown.forEach((x, i) => {
          const at = `${c.name}, seed ${seed}, tick ${i} from the first trip`
          if (x.words && idle.includes(x.words)) {
            expect(x.paused, at).toBe(false)
            expect(x.worth, at).toBeLessThanOrEqual(AUDIENCE.overlockAway)
          }
          if (x.words === WHY_TEXT.bored) expect(x.expr, at).toBe('bored')
        })
      }
    }
  })

  // (Item 5 of build-back-w3p.) Chat never calls the player AFK, idle or asleep while a trip with its keys pauses the
  // match, nor in the seconds back while he plays it. Regression (verify-busy-w3l-r3, verify-dip-w3o-r1..r3): chat's
  // overlockIdle scene ("he's AFK", "AFK", "wake up", "hes not even playing") ran through every trip, 160 such lines in
  // 16 trips, and still stood in the column 2 s after the return.
  it("never calls a player AFK, idle or asleep while a trip pauses the match, nor while he plays it again", () => {
    const untrue = /\bafk\b|wake up|not even playing|idle shooter|left the shooter/i
    let lines = 0
    for (const seed of [1, 2, 3, 4, 5, 6])
      for (const trips of [PROMPT, ASK_FIRST]) {
        const r = run(seed, 'overlock', 'practised', 'keys', trips, 4)
        lines += r.chat.length
        for (const text of r.chat) expect(text, `seed ${seed}`).not.toMatch(untrue)
      }
    expect(lines).toBeGreaterThan(30)
  })

  // (Item 6 of build-back-w3p.) Down is not autopilot. Regression (verify-dip-w3o-r3, seeds 4831 and 4889, the talker's
  // ordinary hand after a 12 s prompt): the hand hid behind the wall at 11 hp and died, and the report judged the seconds
  // before the death "not shooting" for all of the countdown: worth -0.30, "shoot at them" under the needle while no
  // shot could be fired, interest 38 -> 9.
  it('never reads a player who is down as autopilot, nor asks for a shot nobody can fire', () => {
    const shoot = WHY_TEXT.autopilot.replace('{game}', 'Overlock')
    let down = 0
    for (const seed of [4831, 4889]) {
      const r = run(seed, 'overlock', 'ordinary', 'talker', [[60, 12, 'term']])
      for (const [i, x] of r.shown.entries()) {
        if (x.phase !== 'down') continue
        down++
        expect(x.autopilot, `seed ${seed}, tick ${i}`).toBe(false)
        expect(x.worth, `seed ${seed}, tick ${i}`).not.toBe(AUDIENCE.overlockAutopilot)
        expect(x.words, `seed ${seed}, tick ${i}`).not.toBe(shoot)
      }
    }
    expect(down).toBeGreaterThan(20)
  })
})

/** What the hands do on Overlock for a tick: play it, sit still on it, wave the mouse and fire nothing, or be away. */
type OnMatch = 'play' | 'still' | 'touch' | 'away'

/**
 * One tick of the match with the hands `at` it, stepped and reported once a second as dip's verifiers' drivers did;
 * `legacy` sends each report as cf53a015's report.ts made it: the window the match's every second, no kept window and
 * no return to hold.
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
    const w = windowOf(m)
    const old = { ...r, window: w, perf: perfOf(w), status: statusOf(w, r.focused, m.player.stillSec), lent: false, backSec: WINDOW_SEC }
    dispatch(s, { type: 'overlock/report', report: legacy ? old : r })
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

/**
 * Day 2: the game played honestly for 60 s (the keys player's hands), then for 120 s the stretches of `cycle` over and
 * over: in chat nothing is typed, in a terminal a prompt key a tick. `legacy`: the game as cf53a015 had it, before any
 * return was held: Overlock's reports on the match's every second (onMatch), Gacha Gamblor's machine rate as it is.
 * Returns the mean interest over the 120 s, a stream chat left counting 0 for its missing seconds.
 */
function cheat(seed: number, game: Game, cycle: Stretch[], legacy: boolean): number {
  const s = day2(seed, game, 'keys')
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
      // A prompt key every 0.2 s, Enter when full (as v3cheat).
      if (Math.round(s.clock.sec * 10) % 2 === 0) {
        const q = term.prompt
        dispatch(s, q.at >= q.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
      }
    } else if (!away && game === 'gacha') {
      const last = s.gacha.machine.lastRelease
      const ball = what === 'touch' ? first : what === 'slow' && (last === null || s.clock.sec - last >= 2 - 1e-9)
      if (ball) dispatch(s, { type: 'gacha/spin', count: 1 })
    }
    if (game === 'overlock') onMatch(s, ol, away ? 'away' : what === 'slow' ? 'touch' : what, legacy)
    // cf53a015's machine rate: nothing the trips' seconds took is ever put back.
    if (legacy) s.audience.kept = { rate: 0, machine: s.audience.inputs.gacha.rate, leftAt: null, offAt: null, backRate: 0 }
    step(s, TICK_SEC)
    if (t >= 0) sum += s.audience.interest
  }
  return sum / Math.round(120 / TICK_SEC)
}

describe('the return is no way to cheat', () => {
  // A game the hands come back to and do not play is measured on its every second, as it always was: the trip was no
  // play, so a match left still reads idle and a machine left alone idle, with no grace.
  it('reads a game the hands come back to and do not play as it always did, idle', () => {
    for (const seed of [1, 2, 3]) {
      for (const game of ['gacha', 'overlock'] as const) {
        const s = day2(seed, game, 'keys')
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
        const kinds: string[] = []
        while (s.clock.sec < back + 10) {
          if (game === 'overlock') for (const a of playOverlock(ol, TICK_SEC, 'still')) dispatch(s, a)
          step(s, TICK_SEC)
          expect(pausedGame(s, game), `seed ${seed} ${game} ${(s.clock.sec - back).toFixed(1)} s back`).toBe(false)
          kinds.push(interestWhy(s)?.kind ?? '-')
        }
        expect(sourceValue(s, game), `seed ${seed} ${game}`).toBe(game === 'gacha' ? AUDIENCE.gachaIdle : AUDIENCE.overlockIdle)
        expect(kinds.slice(-Math.round(3 / TICK_SEC)), `seed ${seed} ${game}`).toContain('idle')
      }
    }
  })

  // (Item 3 of build-back-w3p.) Every pattern of dip's three verifiers (verify-dip-w3o-r1 vcheat, -r2 r2cheat, -r3
  // v3cheat) and dip's brief's own (1 s away in every 19): a player who leaves and comes back without really playing
  // earns no more than 2 points of interest (mean of 8 seeds) over the better of the same pattern on cf53a015 (cheat's
  // legacy) and the same play without leaving (each stretch away made the stretch that follows it). A flick that
  // changes nothing reads as the play without it; cf53a015 charged the flick's second to the seconds after it. Left
  // out, with the reason measured in notes/build-back-w3p.md: a wave of the mouse right after a typed prompt (r3's
  // "play, term, touch"): it reads as play for the JUDGE_UP_SEC of the gang out that any hand that was shooting gets
  // to fire again, and after a death in the trip the countdown is not autopilot (item 6); cf53a015 judged both on the
  // trip's seconds, and the play without leaving pays the typed seconds less. Regressions: verify-dip-w3o-r1 (a flicker
  // to chat every few seconds kept a still Overlock at the worth of the play it stopped: 4.85 -> 9.24),
  // verify-dip-w3o-r2 (a second of chat bought 8 s of the full rate for a machine spun at half of it: +3.27), and this
  // unit's own first version (a glance of 0.5 s to chat between still seconds held Overlock's measure: +8.3 over both;
  // a ball a second then (chat 1, slow 1) x 4 on Gacha Gamblor: +3.3; the mouse waved between seconds of chat: +2.7).
  it('pays a player who comes back without playing no more than cf53a015 or the same play without leaving', () => {
    const seeds = [4801, 4802, 4803, 4804, 4805, 4806, 4807, 4808]
    const parse = (c: string, stay: boolean): Stretch[] => {
      const all = c.split(',').map((x) => {
        const [what, sec] = x.split(':')
        return { what: what as Stretch['what'], sec: Number(sec) }
      })
      const off = (w: string): boolean => w === 'chat' || w === 'term'
      // The same play without leaving: a stretch away becomes the on-game stretch after it.
      return all.map((x, i) => (stay && off(x.what) ? { ...x, what: [...all.slice(i + 1), ...all].find((y) => !off(y.what))?.what ?? 'still' } : x))
    }
    const patterns: [Game, string][] = [
      ['overlock', 'chat:1,still:18'],
      ['overlock', 'chat:1,touch:18'],
      ['gacha', 'chat:1,still:18'],
      ['gacha', 'chat:1,touch:18'],
      ['overlock', 'chat:2,still:3'],
      ['overlock', 'chat:1,touch:2'],
      ['overlock', 'chat:2,touch:9'],
      ['gacha', 'term:18,touch:2'],
      ['gacha', 'chat:1,slow:3'],
      ['overlock', 'play:9,chat:1,touch:9'],
      ['overlock', 'play:8,chat:1,still:10'],
      ['gacha', 'play:8,chat:1,slow:8'],
      ['gacha', 'play:8,term:12,still:8'],
      ['gacha', 'play:8,term:8,touch:8'],
      ['overlock', 'play:8,term:8,still:8'],
      ['overlock', 'play:9,chat:4,still:4'],
      ['overlock', 'play:9,chat:1,still:1,chat:1,still:1,chat:1,still:1,chat:1,still:1'],
      ['overlock', 'play:9,chat:1,touch:1,chat:1,touch:1,chat:1,touch:1,chat:1,touch:1'],
      ['gacha', 'play:8,chat:1,slow:1,chat:1,slow:1,chat:1,slow:1,chat:1,slow:1'],
    ]
    const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length
    for (const [game, c] of patterns) {
      const now = mean(seeds.map((seed) => cheat(seed, game, parse(c, false), false)))
      const was = mean(seeds.map((seed) => cheat(seed, game, parse(c, false), true)))
      const stayed = mean(seeds.map((seed) => cheat(seed, game, parse(c, true), false)))
      expect(now, `${game} ${c}: cf53a015 ${was.toFixed(2)}, without leaving ${stayed.toFixed(2)}`).toBeLessThanOrEqual(Math.max(was, stayed) + 2)
    }
  })
})

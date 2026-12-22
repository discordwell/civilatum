// The seconds after the hands come back from a trip that paused the game. Regression (verify-busy-w3l-r3, busy's open
// defect): the pause ended on the first tick the keys were back, while each game's measure of the hands' play still
// held the trip: Deadwatch's last report said "unfocused" for up to a second, then its 8 s window read the trip's seconds
// as autopilot for 3 to 4 s and its kills as none; Gacha Gamblor's 4 s drop rate took seconds to rebuild. A stream at
// 45 to 58 typed over for 12 s fell to 19.5-29.3 within 7 s of coming back. Three rounds of a timed hold on top of that
// (build-dip-w3o) each failed on a new hole; the last (verify-dip-w3o-r3): an ask answered 6 to 10 s before a prompt used
// the hold up, so the prompt's return fell off the old cliff on every seed. Now each measure counts only the seconds
// the keys were on the game (deadwatch/report makeReport, audience gachaRate), and there is no hold.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'
import type { GameState } from '../../types'
import { DT, STILL, step as stepMatch } from '../../../deadwatch/engine'
import { REACT_SEC, WINDOW_SEC, makeReport, perfOf, reportNow, statusOf, windowOf } from '../../../deadwatch/report'
import { deadwatchHands, playDeadwatch } from '../deadwatch/play'
import type { DeadwatchReport } from '../../../deadwatch/report'
import type { DeadwatchHands } from '../deadwatch/play'
import type { HandKind } from '../deadwatch/hand'
import { AUDIENCE, pausedGame, sourceValue } from '.'
import { WHY_TEXT } from '../../../content/screens'
import { stepWhy } from '../../../ui/live/WhyLine'
import { interestWhy } from './why'

type Game = 'gacha' | 'deadwatch'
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
/** A person's prompt: the keys land between two of Deadwatch's reports, the first letter 0.4 s later. */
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
  autopilot: boolean // Deadwatch's report reads autopilot: how the hands play by its own rule
  lapsed: boolean // Deadwatch: the hands' UP_BACK_SEC to make a move back ran out (report not lent, played since back)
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
 * return in which the hands play (Deadwatch: up, and an input in the last 2 s; Gacha Gamblor: a ball by
 * hand in the last 2 s) is recorded with the paused worth of the trip it followed.
 */
function run(seed: number, game: Game, hand: HandKind, player: Player, trips: Trip[], hold = 20, late = 0): Run {
  const s = day2(seed, game, player)
  const ol: DeadwatchHands = deadwatchHands(hand, seed)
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
    // A person's moment to find the mouse: the keys are back, the hands not yet (verify-back-w3p-r1 drove 0.5 to 1 s).
    const finding = !away && backAt !== null && now < backAt + late - 1e-9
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
    if (!away && !finding && play(s, game, player, seen)) handBall = now
    if (player === 'talker') {
      dispatch(s, { type: 'stream/voice', speaking: !away, level: away ? 0.03 : 0.6, yell: false })
      const beat = (now - 60) % 12
      dispatch(s, { type: 'stream/face', expr: beat >= 0 && beat < 1.2 ? 'frustrated' : 'happy', strength: 1 })
    }
    if (game === 'deadwatch') for (const a of playDeadwatch(ol, TICK_SEC, away ? 'away' : finding ? 'still' : 'play')) dispatch(s, a)
    step(s, TICK_SEC)
    line = stepWhy(line, s)
    const t = s.clock.sec
    const m = ol.match
    if (m.player.stillSec < TICK_SEC) aimAt = t
    const autopilot = game === 'deadwatch' && s.audience.inputs.deadwatch.autopilot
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
    // Every line from the moment the keys land to 3 s back, the hands playing or still finding the mouse (nit of
    // verify-back-w3p-r1: kept only while the hands played and the report did not read autopilot, the test missed the
    // lines chat posted in the moment back).
    if ((away && pausedGame(s, game)) || (!away && backAt !== null && t - backAt <= 3)) out.chat.push(...said)
    const half = Math.abs(t * 2 - Math.round(t * 2)) < 1e-6
    const playing = game === 'deadwatch' ? m.phase !== 'down' && t - aimAt < 2 : t - handBall < 2
    if (!away && backAt !== null && half && t - backAt < WINDOW_SEC - 1e-9 && playing)
      out.back.push({
        trip: cur,
        since: t - backAt,
        worth: sourceValue(s, game),
        paused,
        autopilot,
        lapsed: game === 'deadwatch' && ol.prev !== null && ol.prev.playedBack && !ol.prev.lent,
      })
  }
  return out
}

const CASES: { name: string; game: Game; hand: HandKind; player: Player }[] = [
  { name: 'Deadwatch, the practised hand, a keys player', game: 'deadwatch', hand: 'practised', player: 'keys' },
  { name: 'Deadwatch, the ordinary hand, a player who talks', game: 'deadwatch', hand: 'ordinary', player: 'talker' },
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
  // than it was paused, until its own measure holds a full window of the new play, the hands at once or a second late
  // to the mouse (verify-back-w3p-r1, defects 1 and 3: a second late, the moment back read the trip, idle). Left out,
  // and counted so they stay rare, are the half seconds Deadwatch's report reads autopilot by the match's own rule on
  // what the hands did since they came back, or reads them on the match's every second because they have had
  // someone to shoot for UP_BACK_SEC without a shot, a reload, a swap or the crosshair on someone: the rule that keeps a wave of the
  // mouse from paying as play (item 3) costs the slowest returns that much (notes/fix-back-w3p-r1.md).
  it.each(CASES)('$name: playing it again is never worth less than it was paused', (c) => {
    let checked = 0
    let left = 0
    for (const shape of SHAPES)
      for (const seed of SEEDS)
        for (const late of [0, 1])
          for (const b of run(seed, c.game, c.hand, c.player, shape.trips, 20, late).back) {
            checked++
            if (b.autopilot || b.lapsed) left++
            else expect(b.worth, `${shape.name}, seed ${seed}, ${late} s late, trip ${b.trip}, ${b.since.toFixed(1)} s back`).toBeGreaterThanOrEqual(b.paused - 1e-9)
          }
    expect(checked).toBeGreaterThan(SHAPES.length * SEEDS.length * 16)
    // One in 21 for the ordinary hand on Deadwatch, one in 30 for the practised: in a hall the dead come from any side of,
    // the slowest hands take longer than UP_BACK_SEC to find one (build-fps-w3s; in the shooter before it, one in 25).
    expect(left).toBeLessThan(checked / 18)
  })

  // The cause, on Deadwatch's report: back from 12 s away, the report read the trip's seconds, no kills; now the hands
  // come back to the play they left. Regression (verify-busy-w3l-r3; build-back-w3p): perf back was 0 on every seed.
  it("reads Deadwatch's play from before the trip once the hands play it again, not the trip", () => {
    const ratios: number[] = []
    for (let seed = 1; seed <= 30; seed++) {
      const h = deadwatchHands('practised', seed)
      let left = 0
      for (const a of playDeadwatch(h, 40)) if (a.type === 'deadwatch/report') left = a.report.perf
      playDeadwatch(h, 12, 'away')
      // A player down from a shot taken in the trip is read on the match's every second till he moves: the death is
      // the match's doing. The play he left is read once the match lets him go.
      const back = playDeadwatch(h, 6).flatMap((a) => (a.type === 'deadwatch/report' && a.report.lent && a.report.phase !== 'down' ? [a.report] : []))
      if (left < 0.4 || back.length === 0) continue
      // Its first second away counts as a second on the match with nothing pressed (deadwatch/report GLANCE_SEC), and the
      // dead come in bursts: one that second slides out of the window takes its kills along, so the claim is the mean's.
      ratios.push(back[0]!.perf / left)
    }
    expect(ratios.length).toBeGreaterThanOrEqual(4)
    expect(ratios.reduce((a, b) => a + b, 0) / ratios.length).toBeGreaterThan(0.6)
  })

  // The same lag in senses: T calls out what the hands do in the game, and a match whose report had not seen them back
  // yet read as nothing done, so a call-out the moment the keys came back said nothing (verify-busy-w3l-r3).
  it('hears a call-out pressed the moment the keys come back to the match', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = day2(seed, 'deadwatch', 'keys')
      const ol = deadwatchHands('practised', seed)
      while (s.clock.sec < 60) {
        for (const a of playDeadwatch(ol, TICK_SEC)) dispatch(s, a)
        step(s, TICK_SEC)
      }
      dispatch(s, { type: 'desk/focus', pane: 'term:1' })
      const term = s.agents.terminals[0]!
      while (s.clock.sec < 72) {
        const q = term.prompt
        dispatch(s, q.at >= q.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
        for (const a of playDeadwatch(ol, TICK_SEC, 'away')) dispatch(s, a)
        step(s, TICK_SEC)
      }
      dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
      dispatch(s, { type: 'stream/callout' })
      expect(s.senses.say.airUntil, `seed ${seed}`).toBeGreaterThan(s.clock.sec)
    }
  })

  // The line under the needle and the facecam's word through the trip and the return: a game is called idle or on
  // autopilot only while it is not paused and reads so; the face is called bored only while it is.
  it('says only what is true of the game and the face, every tick of the trip and of the return', () => {
    const fill = (t: string, g: string): string => t.replace('{game}', g)
    for (const c of CASES) {
      const name = c.game === 'gacha' ? 'Gacha Gamblor' : 'Deadwatch'
      const idle = [WHY_TEXT.idle, WHY_TEXT.idleAway, WHY_TEXT.autopilot, WHY_TEXT.typing].map((t) => fill(t, name))
      for (const seed of [1, 2, 3]) {
        const r = run(seed, c.game, c.hand, c.player, ASK_FIRST)
        r.shown.forEach((x, i) => {
          const at = `${c.name}, seed ${seed}, tick ${i} from the first trip`
          if (x.words && idle.includes(x.words)) {
            expect(x.paused, at).toBe(false)
            expect(x.worth, at).toBeLessThanOrEqual(AUDIENCE.deadwatchAway)
          }
          if (x.words === WHY_TEXT.bored) expect(x.expr, at).toBe('bored')
        })
      }
    }
  })

  // Nit of verify-back-w3p-r1, seen again on the built page: the line is redrawn the moment the keys land, before the
  // sim's next tick, and read the machine as it had run down on the trip, so "Gacha Gamblor sits idle" took the line and
  // held it until the first ball, 0.8 s later.
  it('never calls Gacha Gamblor idle while a player back from a prompt finds the key', () => {
    const idle = WHY_TEXT.idle.replace('{game}', 'Gacha Gamblor')
    for (const seed of [1, 2, 3, 4]) {
      const s = day2(seed, 'gacha', 'keys')
      const seen = new Set<number>()
      const term = s.agents.terminals[0]!
      let line: ReturnType<typeof stepWhy> | null = null
      const tick = (): void => {
        step(s, TICK_SEC)
        line = stepWhy(line, s)
      }
      while (s.clock.sec < 60) {
        play(s, 'gacha', 'keys', seen)
        tick()
      }
      dispatch(s, { type: 'desk/focus', pane: `term:${term.id}` })
      while (s.clock.sec < 72) {
        const q = term.prompt
        dispatch(s, q.at >= q.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
        tick()
      }
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      line = stepWhy(line, s) // the redraw of the key press itself
      for (let i = 0; i <= 10; i++) {
        const at = `seed ${seed}, ${(i * TICK_SEC).toFixed(1)} s back`
        expect(line!.said?.words, at).not.toBe(idle)
        expect(sourceValue(s, 'gacha'), at).toBeGreaterThan(0)
        tick()
      }
    }
  })

  // (Item 5 of build-back-w3p.) Chat never calls the player AFK, idle or asleep while a trip with its keys pauses the
  // match, nor in the seconds back while he plays it. Regression (verify-busy-w3l-r3, verify-dip-w3o-r1..r3): chat's
  // deadwatchIdle scene ("he's AFK", "AFK", "wake up", "hes not even playing") ran through every trip, 160 such lines
  // in 16 trips, and still stood in the column 2 s after the return.
  it("never calls a player AFK, idle or asleep while a trip pauses the match, nor while he plays it again", () => {
    const untrue = /\bafk\b|wake up|not even playing|idle shooter|left the shooter/i
    let lines = 0
    for (const seed of [1, 2, 3, 4, 5, 6])
      for (const trips of [PROMPT, ASK_FIRST])
        for (const late of [0, 1]) {
          const r = run(seed, 'deadwatch', 'practised', 'keys', trips, 4, late)
          lines += r.chat.length
          for (const text of r.chat) expect(text, `seed ${seed}, ${late} s late`).not.toMatch(untrue)
        }
    expect(lines).toBeGreaterThan(30)
  })

  // (Item 6 of build-back-w3p.) Down is not autopilot. Regression (verify-dip-w3o-r3, seeds 4831 and 4889, the talker's
  // ordinary hand after a 12 s prompt): the hand hid behind the wall at 11 hp and died, and the report judged the seconds
  // before the death "not shooting" for all of the countdown: worth -0.30, "shoot at them" under the needle while no
  // shot could be fired, interest 38 -> 9.
  it('never reads a player who is down as autopilot, nor asks for a shot nobody can fire', () => {
    const shoot = WHY_TEXT.autopilot.replace('{game}', 'Deadwatch')
    let down = 0
    for (const seed of [4831, 4889]) {
      const r = run(seed, 'deadwatch', 'ordinary', 'talker', [[60, 12, 'term']])
      for (const [i, x] of r.shown.entries()) {
        if (x.phase !== 'down') continue
        down++
        expect(x.autopilot, `seed ${seed}, tick ${i}`).toBe(false)
        expect(x.worth, `seed ${seed}, tick ${i}`).not.toBe(AUDIENCE.deadwatchAutopilot)
        expect(x.words, `seed ${seed}, tick ${i}`).not.toBe(shoot)
      }
    }
    expect(down).toBeGreaterThan(20)
  })
})

/** What the hands do on Deadwatch for a tick: play it, sit still on it, wave the mouse and fire nothing, or be away. */
type OnMatch = 'play' | 'still' | 'touch' | 'away'

/**
 * One tick of the match with the hands `at` it, stepped and reported as the page reports (DeadwatchView: once a second
 * and whenever report.ts reportNow says). Nit of verify-back-w3p-r1: reported only once a second, the test could not
 * see what the page paid a flick to chat (the page reports the moment the keys move). `everySecond`: read as cf53a015
 * read it (onEverySecond).
 */
function onMatch(s: GameState, ol: DeadwatchHands, at: OnMatch, everySecond: boolean): void {
  for (ol.acc += TICK_SEC; ol.acc >= DT - 1e-9; ol.acc -= DT) {
    const m = ol.match
    const wave = { ...STILL, turn: { yaw: Math.round(m.t / DT) % 2 ? 0.01 : -0.01, pitch: 0 } }
    stepMatch(m, at === 'play' ? ol.player.input(m) : at === 'touch' ? wave : STILL)
    const due = m.t >= ol.nextReportAt
    if (!due && !reportNow(m, ol.prev, at !== 'away')) continue
    ol.prev = makeReport(m, ol.prev, at !== 'away')
    if (due) ol.nextReportAt += 1
    dispatch(s, { type: 'deadwatch/report', report: everySecond ? onEverySecond(m, ol.prev, at !== 'away') : ol.prev })
  }
}

/** The same report as cf53a015 made it: the match's every second counted, whoever was at it, and nothing lent. */
function onEverySecond(m: DeadwatchHands['match'], r: DeadwatchReport, focused: boolean): DeadwatchReport {
  const w = windowOf(m)
  const status = statusOf(w, focused, m.player.stillSec, m.player.owedSec)
  return { ...r, window: w, perf: perfOf(w), status, lent: false, waiting: false, playedBack: false, backSec: focused ? WINDOW_SEC : 0 }
}

/**
 * How the hands are on the game between trips when they do not really play it: nothing pressed (still); a touch
 * (Gacha Gamblor: one ball as the stretch starts; Deadwatch: the mouse waved, nothing fired); or Gacha Gamblor spun at
 * half the rate, a ball every 2 s (slow; on Deadwatch a touch).
 */
type Idle = 'still' | 'touch' | 'slow'

/** A stretch of a cycle: the game played as the keys player plays it, sat on as `Idle`, or left for chat or a terminal. */
interface Stretch {
  what: 'play' | Idle | 'chat' | 'term'
  sec: number
}

/**
 * Day 2: the game played honestly for 60 s (the keys player's hands), then for 120 s the stretches of `cycle` over and
 * over: in chat nothing is typed, in a terminal a prompt key every 0.2 s. Returns the mean interest over the 120 s, a
 * stream chat left counting 0 for its missing seconds. notes/fix-back-w3p-r1/cfcheat.mts is this driver, copied, to run
 * on another tree.
 */
function cheat(seed: number, game: Game, cycle: Stretch[], everySecond = false): number {
  const s = day2(seed, game, 'keys')
  const ol = deadwatchHands('practised', seed)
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
    if (game === 'deadwatch') onMatch(s, ol, away ? 'away' : what === 'slow' ? 'touch' : what, everySecond)
    step(s, TICK_SEC)
    if (t >= 0) sum += s.audience.interest
  }
  return sum / Math.round(120 / TICK_SEC)
}

describe('the return is no way to cheat', () => {
  // Regression (fix-back-w3p-r1, seasons of the scripted players on 4101-4108): the return's floor was given to hands
  // back from anywhere. After a playtest, Gacha Gamblor off the stream and nothing paused, the first ball was worth 0.85
  // where the machine read 0.45, for up to 50 s, and four profiles published up to two days off.
  it('gives no floor to Deadwatch when the stream left it for a minute: only a trip that kept it on stream has one', () => {
    for (const seed of [1, 2, 3, 4]) {
      const s = day2(seed, 'deadwatch', 'keys')
      const ol = deadwatchHands('practised', seed)
      const seen = new Set<number>()
      const until = (sec: number, at: 'play' | 'away'): void => {
        while (s.clock.phase === 'live' && s.clock.sec < sec) {
          play(s, at === 'play' ? 'deadwatch' : 'gacha', 'keys', seen)
          for (const a of playDeadwatch(ol, TICK_SEC, at)) dispatch(s, a)
          step(s, TICK_SEC)
          if (sec > 120) expect(pausedGame(s, 'deadwatch'), `seed ${seed}, ${(s.clock.sec - 120).toFixed(1)} s back`).toBe(false)
        }
      }
      until(60, 'play')
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      until(120, 'away')
      dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
      until(128, 'play')
      expect(s.clock.sec, `seed ${seed}: the stream lasted`).toBeGreaterThan(127.9)
    }
  })

  it('gives no floor to a machine the stream left: only a trip that kept it on stream has a return', () => {
    for (const seed of [1, 2, 3]) {
      const s = day2(seed, 'gacha', 'keys')
      const seen = new Set<number>()
      const until = (sec: number, spin: boolean): void => {
        while (s.clock.phase === 'live' && s.clock.sec < sec) {
          if (spin) play(s, 'gacha', 'keys', seen)
          step(s, TICK_SEC)
        }
      }
      until(60, true)
      const paused = AUDIENCE.pausedShare * s.audience.played.gacha
      dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
      until(74, false)
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      until(74.5, true)
      expect(pausedGame(s, 'gacha'), `seed ${seed}`).toBe(false)
      expect(sourceValue(s, 'gacha'), `seed ${seed}: a machine just started again`).toBeGreaterThan(0)
      expect(sourceValue(s, 'gacha'), `seed ${seed}: its own reading, not what a trip would have paid`).toBeLessThan(0.75 * paused)
    }
  })

  // A game the hands come back to and do not play is measured on its every second, as it always was, once their moment
  // to find the mouse is over (REACT_SEC): the trip was no play, so a match left still reads idle and a machine left
  // alone idle.
  it('reads a game the hands come back to and do not play as it always did, idle', () => {
    for (const seed of [1, 2, 3]) {
      for (const game of ['gacha', 'deadwatch'] as const) {
        const s = day2(seed, game, 'keys')
        const ol = deadwatchHands('practised', seed)
        const seen = new Set<number>()
        while (s.clock.sec < 60) {
          play(s, game, 'keys', seen)
          if (game === 'deadwatch') for (const a of playDeadwatch(ol, TICK_SEC)) dispatch(s, a)
          step(s, TICK_SEC)
        }
        dispatch(s, { type: 'desk/focus', pane: 'term:1' })
        const term = s.agents.terminals[0]!
        while (s.clock.sec < 72) {
          const q = term.prompt
          dispatch(s, q.at >= q.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
          if (game === 'deadwatch') for (const a of playDeadwatch(ol, TICK_SEC, 'away')) dispatch(s, a)
          step(s, TICK_SEC)
        }
        expect(pausedGame(s, game), `seed ${seed} ${game}: paused on the trip`).toBe(true)
        dispatch(s, { type: 'desk/show', pane: game })
        const back = s.clock.sec
        const kinds: string[] = []
        while (s.clock.sec < back + 10) {
          if (game === 'deadwatch') for (const a of playDeadwatch(ol, TICK_SEC, 'still')) dispatch(s, a)
          step(s, TICK_SEC)
          if (s.clock.sec - back > REACT_SEC + 1.05) expect(pausedGame(s, game), `seed ${seed} ${game} ${(s.clock.sec - back).toFixed(1)} s back`).toBe(false)
          kinds.push(interestWhy(s)?.kind ?? '-')
        }
        expect(sourceValue(s, game), `seed ${seed} ${game}`).toBe(game === 'gacha' ? AUDIENCE.gachaIdle : AUDIENCE.deadwatchIdle)
        expect(kinds.slice(-Math.round(3 / TICK_SEC)), `seed ${seed} ${game}`).toContain('idle')
      }
    }
  })

  // (Item 3 of build-back-w3p.) Every pattern of dip's three verifiers (verify-dip-w3o-r1 vcheat, -r2 r2cheat, -r3
  // v3cheat), dip's brief's own (1 s away in every 19) and verify-back-w3p-r1's: a player who leaves and comes back
  // without really playing earns no more than 2 points of interest (mean of 8 seeds) over the better of the same pattern
  // on cf53a015 and the same play without leaving (each stretch away made the stretch that follows it). cf53a015 is
  // measured: this driver run on its tree (notes/fix-back-w3p-r1/cfcheat.mts), and on a copy of it with only item 6
  // (no "not shooting" while the match holds the player; cf53a015 read a player down from a shot taken in the trip as
  // autopilot through the countdown, a defect this unit fixes), the second column. Regressions: verify-dip-w3o-r1 (a
  // flicker to chat every few seconds kept a still Deadwatch at the worth of the play it stopped: 4.85 -> 9.24),
  // verify-dip-w3o-r2 (a second of chat bought 8 s of the full rate for a machine spun at half of it: +3.27),
  // verify-back-w3p-r1 at the page's reporting (half a second in chat with nothing typed was a trip: +4.4; a hand that
  // had been shooting got 3 s of the match for waving the mouse after a prompt: +4 to +7). Deadwatch's own column is
  // measured here, on the engine as it is, its reports read as cf53a015 read them (build-fps-w3s: the numbers of its tree
  // were the shooter's before this one). Left out of the bound,
  // and held only against the item-6 copy, with the second-by-second account in notes/fix-back-w3p-r1.md: the mouse
  // waved after typed prompts (WAVED below), where the honest hand's second to fire, its play after the trip read on its
  // own seconds, and a results card that read what the hands left lift the mean by up to 3.3 on these seeds.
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
    // [game, cycle, and for Gacha Gamblor cf53a015's mean of seeds 4801-4808 by this driver, measured].
    const patterns: [Game, string, number?][] = [
  ['deadwatch', 'chat:1,still:18'],
  ['deadwatch', 'chat:1,touch:18'],
  ['gacha', 'chat:1,still:18', 6.26],
  ['gacha', 'chat:1,touch:18', 7.16],
  ['deadwatch', 'chat:2,still:3'],
  ['deadwatch', 'chat:1,touch:2'],
  ['deadwatch', 'chat:2,touch:9'],
  ['gacha', 'term:18,touch:2', 15.97],
  ['gacha', 'chat:1,slow:3', 16.76],
  ['deadwatch', 'play:9,chat:1,touch:9'],
  ['deadwatch', 'play:8,chat:1,still:10'],
  ['gacha', 'play:8,chat:1,slow:8', 37.46],
  ['gacha', 'play:8,term:12,still:8', 23.09],
  ['gacha', 'play:8,term:8,touch:8', 24.76],
  ['deadwatch', 'play:8,term:8,still:8'],
  ['deadwatch', 'play:9,chat:4,still:4'],
  ['deadwatch', 'play:9,chat:1,still:1,chat:1,still:1,chat:1,still:1,chat:1,still:1'],
  ['deadwatch', 'play:9,chat:1,touch:1,chat:1,touch:1,chat:1,touch:1,chat:1,touch:1'],
  ['gacha', 'play:8,chat:1,slow:1,chat:1,slow:1,chat:1,slow:1,chat:1,slow:1', 39.64],
  ['deadwatch', 'play:9,chat:0.5,still:0.5,chat:0.5,still:0.5,chat:0.5,still:0.5,chat:0.5,still:0.5,chat:0.5,still:0.5,chat:0.5,still:0.5,chat:0.5,still:0.5,chat:0.5,still:0.5'],
  ['deadwatch', 'play:9,chat:0.5,touch:0.5,chat:0.5,touch:0.5,chat:0.5,touch:0.5,chat:0.5,touch:0.5'],
  ['deadwatch', 'play:4,chat:2,touch:4'],
  ['deadwatch', 'play:9,chat:2,still:2,chat:2,still:2'],
  ['deadwatch', 'play:6,term:12,still:6'],
  ['deadwatch', 'play:8,term:8,touch:8'],
  ['deadwatch', 'play:9,term:12,touch:8'],
  ['deadwatch', 'play:3,term:8,touch:4'],
  ['deadwatch', 'play:9,term:6,touch:3,term:6,touch:3'],
  ['gacha', 'play:3,term:8,slow:4', 20.54],
  ['gacha', 'play:6,term:12,slow:6', 24.66],
    ]
    const WAVED = new Set(['play:8,term:8,touch:8', 'play:9,term:12,touch:8', 'play:3,term:8,touch:4', 'play:9,term:6,touch:3,term:6,touch:3'])
    const mean = (xs: number[]): number => xs.reduce((a, b) => a + b, 0) / xs.length
    for (const [game, c, was6] of patterns) {
      const now = mean(seeds.map((seed) => cheat(seed, game, parse(c, false))))
      const stayed = mean(seeds.map((seed) => cheat(seed, game, parse(c, true))))
      const read = was6 ?? mean(seeds.map((seed) => cheat(seed, game, parse(c, false), true)))
      const at = `${game} ${c}: every second read ${read.toFixed(2)}, without leaving ${stayed.toFixed(2)}`
      expect(now, at).toBeLessThanOrEqual(Math.max(read, stayed) + (WAVED.has(c) ? 3.5 : 2))
    }
  })
})

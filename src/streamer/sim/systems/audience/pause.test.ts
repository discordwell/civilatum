// A game left on stream while the hands are on a short trip is paused, not dead (audience pausedGame). Regression
// (play3-first, its one major): with Gacha Gamblor on stream, 12 s of a prompt typed took interest from 48.8 to 18.6,
// because a machine nobody spins was an abandoned game at once, while the same 12 s with the code on stream gained 3;
// a keys player who did as the screen said spent about a third of day 1 under 20. Deadwatch's away (a paused match,
// worth nothing) took 45 to 15 in the same 12 s.
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../core'
import { TICK_SEC } from '../../types'
import type { GameState } from '../../types'
import { deadwatchHands, playDeadwatch } from '../deadwatch/play'
import type { DeadwatchHands } from '../deadwatch/play'
import { DEADWATCH } from '../deadwatch/tuning'
import { GLANCE_SEC } from '../../../deadwatch/report'
import { AUDIENCE, pausedGame, sourceValue } from '.'
import { interestWhy } from './why'
import { WHY_TEXT } from '../../../content/screens'
import { stepWhy, whySaid } from '../../../ui/live/WhyLine'

const fill = (t: string, v: Record<string, string>): string => t.replace(/\{(\w+)\}/g, (a, k: string) => v[k] ?? a)

type Game = 'gacha' | 'deadwatch'
/**
 * Where the hands go: a prompt typed (7 keys a second, sent when full, the next one typed), the same typed as a person
 * does (1.5 s reading it first, 4 s typing, 4 s reading it back, then typing on), chat, or nowhere.
 */
type Trip = 'prompt' | 'human' | 'ask' | 'still'

/** A keys player's hands on `game`: a ball a second or the practised hand's match, T every 3 s, = at each moment. */
function playing(s: GameState, game: Game, ol: DeadwatchHands, seen: Set<number>): void {
  const now = s.clock.sec
  if (game === 'gacha') {
    const last = s.gacha.machine.lastRelease
    if (last === null || now - last >= 1) dispatch(s, { type: 'gacha/spin', count: 1 })
  } else for (const a of playDeadwatch(ol, TICK_SEC)) dispatch(s, a)
  if (Math.round(now * 10) % 30 === 0) dispatch(s, { type: 'stream/callout' })
  for (const m of s.audience.moments) {
    if (seen.has(m.id)) continue
    seen.add(m.id)
    dispatch(s, { type: 'stream/emote', expr: m.valence > 0 ? 'happy' : 'frustrated' })
  }
}

interface Away {
  open: number // interest the trip started at
  end: number // and ended at
  kinds: string[] // the reason the line under the needle gave, by tick
  words: string[] // and the words it said for it
  paused: boolean[] // whether the game read paused, by tick
}

/**
 * Day 2, `game` played on stream for 60 s (day 1 was Gacha Gamblor, spun and called out); then the hands go on `trip`
 * for `sec` seconds, the game left on stream (its match running with nobody at it), interest set to `at` when given.
 */
function away(seed: number, game: Game, trip: Trip, sec: number, at?: number): Away {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: 'gacha' })
  while (s.clock.phase === 'live') {
    const last = s.gacha.machine.lastRelease
    if (last === null || s.clock.sec - last >= 1) dispatch(s, { type: 'gacha/spin', count: 1 })
    if (Math.round(s.clock.sec * 10) % 30 === 0) dispatch(s, { type: 'stream/callout' })
    step(s, TICK_SEC)
  }
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/show', pane: game })
  const ol = deadwatchHands('practised', seed)
  const seen = new Set<number>()
  while (s.clock.sec < 60) {
    playing(s, game, ol, seen)
    step(s, TICK_SEC)
  }
  if (at !== undefined) s.audience.interest = at
  const open = s.audience.interest
  const term = s.agents.terminals[0]!
  if (trip === 'prompt' || trip === 'human') dispatch(s, { type: 'desk/focus', pane: `term:${term.id}` })
  if (trip === 'ask') dispatch(s, { type: 'desk/focus', pane: 'chat' })
  const out: Away = { open, end: open, kinds: [], words: [], paused: [] }
  let key = 0
  const from = s.clock.sec
  const typing = (t: number): boolean => trip === 'prompt' || (trip === 'human' && ((t >= 1.5 && t < 5.5) || t >= 9.5))
  for (const until = s.clock.sec + sec; s.clock.sec < until - TICK_SEC / 2; ) {
    if (game === 'deadwatch') for (const a of playDeadwatch(ol, TICK_SEC, trip === 'still' ? 'still' : 'away')) dispatch(s, a)
    if (typing(s.clock.sec - from) && s.clock.sec >= key) {
      key = s.clock.sec + 1 / 7
      const p = term.prompt
      dispatch(s, p.at >= p.text.length ? { type: 'agents/send', term: term.id } : { type: 'agents/mash', term: term.id, keys: 1 })
    }
    step(s, TICK_SEC)
    const w = interestWhy(s)
    out.kinds.push(w?.kind ?? '-')
    out.words.push(w ? whySaid(s, w).words : '')
    out.paused.push(pausedGame(s, game))
  }
  out.end = s.audience.interest
  return out
}

const SEEDS = [1, 2, 3, 4, 5, 6]

describe('a game left on stream while the hands are on a short trip', () => {
  it('is paused through a 12 s prompt: a healthy stream at 45 keeps 30 and more, far over a machine left alone', () => {
    const ends: number[] = []
    for (const seed of SEEDS) {
      const typed = away(seed, 'gacha', 'prompt', 12, 45)
      const left = away(seed, 'gacha', 'still', 12, 45) // the keys stay on the machine and do nothing: abandoned
      expect(typed.end, `seed ${seed}`).toBeGreaterThanOrEqual(30)
      expect(typed.end, `seed ${seed}`).toBeGreaterThan(left.end + 5)
      ends.push(typed.end - left.end)
    }
    expect(ends.reduce((x, y) => x + y) / ends.length).toBeGreaterThan(10)
  })

  it('holds Deadwatch as well: a stream that its play keeps at 45 or more keeps 30 through a 12 s prompt or an ask', () => {
    let healthy = 0
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      for (const trip of ['prompt', 'ask'] as const) {
        const a = away(seed, 'deadwatch', trip, 12)
        if (a.open < 45) continue // the practised hand's stream stands near 45: asked of the seeds where it stands there
        healthy++
        expect(a.end, `seed ${seed}, ${trip}`).toBeGreaterThanOrEqual(30)
      }
    }
    expect(healthy).toBeGreaterThanOrEqual(6)
  })

  it('never reads idle on the line under the needle while it is paused, and does once the grace is over', () => {
    for (const seed of [1, 2, 3]) {
      for (const game of ['gacha', 'deadwatch'] as const) {
        const a = away(seed, game, 'prompt', 30, 45)
        a.kinds.forEach((k, i) => {
          if (!a.paused[i]) return
          expect(k, `seed ${seed} ${game} at ${(i * TICK_SEC).toFixed(1)} s`).not.toBe('idle')
          expect(a.words[i], `seed ${seed} ${game} at ${(i * TICK_SEC).toFixed(1)} s`).not.toMatch(/idle/)
        })
        // A 12 s prompt is well inside the grace: the line never says idle in it (play3-first: it said so at 10 s).
        expect(a.kinds.slice(0, Math.round(12 / TICK_SEC)), `seed ${seed} ${game}`).not.toContain('idle')
        // The grace runs out: from then the game is left, as it always was.
        expect(a.paused.slice(-Math.round(5 / TICK_SEC)).some((p) => p), `seed ${seed} ${game}`).toBe(false)
        expect(a.kinds.slice(-Math.round(2 / TICK_SEC)), `seed ${seed} ${game}`).toContain('idle')
      }
    }
  })

  // verify-busy-w3l-r1: a key every 3 s or less kept the trip, so a person reading the prompt before typing or reading
  // back what he typed broke the pause each time: the line read idle and Deadwatch's practised hand fell 46.8 -> 30.3.
  it("holds through a person's pauses inside a prompt as through steady typing", () => {
    for (const seed of [1, 2, 6]) {
      for (const game of ['gacha', 'deadwatch'] as const) {
        const human = away(seed, game, 'human', 12)
        const steady = away(seed, game, 'prompt', 12)
        expect(human.kinds, `seed ${seed} ${game}`).not.toContain('idle')
        // A trip's first GLANCE_SEC is a glance, a second on the match with nothing pressed (deadwatch/report); from then
        // the match is paused through the person's pauses.
        if (game === 'deadwatch') expect(human.paused.slice(Math.round(GLANCE_SEC / TICK_SEC)).every((p) => p), `seed ${seed} ${game}`).toBe(true)
        expect(human.end, `seed ${seed} ${game}`).toBeGreaterThan(steady.end - 1.5)
      }
    }
  })

  // verify-busy-w3l-r1: "Deadwatch looks like autopilot" held 0.7-2.4 s into a trip, the match already paused: the
  // line's hold kept a reason the trip had made untrue.
  it('takes back a held line that calls the game idle the moment a short trip pauses it', () => {
    const idle = fill(WHY_TEXT.idle, { game: 'Gacha Gamblor' })
    for (const seed of [1, 2, 3]) {
      const s = createGame(seed)
      dispatch(s, { type: 'clock/goLive' })
      dispatch(s, { type: 'desk/show', pane: 'gacha' })
      let h: ReturnType<typeof stepWhy> | null = null
      for (let i = 0; i < 600 && h?.said?.words !== idle; i++) {
        if (i < 100 && i % 10 === 0) dispatch(s, { type: 'gacha/spin', count: 1 }) // spun, then the hands stop
        step(s, TICK_SEC)
        h = stepWhy(h, s)
      }
      expect(h?.said?.words, `seed ${seed}: the still machine is called idle`).toBe(idle)
      dispatch(s, { type: 'gacha/spin', count: 1 }) // one more ball, and Alt+4: a prompt typed
      dispatch(s, { type: 'desk/focus', pane: 'term:1' })
      for (let i = 0; i < 50; i++) {
        dispatch(s, { type: 'agents/mash', term: 1, keys: 1 })
        step(s, TICK_SEC)
        h = stepWhy(h, s)
        // Its first GLANCE_SEC the machine is read as it runs (a glance is no trip); from then the trip pauses it, and
        // the line takes the idle reason back at once.
        if (i < Math.round(GLANCE_SEC / TICK_SEC)) continue
        expect(pausedGame(s, 'gacha')).toBe(true)
        expect(h.said?.words, `seed ${seed} at ${s.clock.sec.toFixed(1)} s`).not.toBe(idle)
      }
    }
  })

  it('is no pause while the keys sit in a terminal typing nothing, nor once the grace is over', () => {
    const s = createGame(1)
    dispatch(s, { type: 'clock/goLive' })
    dispatch(s, { type: 'desk/show', pane: 'gacha' })
    for (let i = 0; i < 100; i++) {
      if (i % 10 === 0) dispatch(s, { type: 'gacha/spin', count: 1 })
      step(s, TICK_SEC)
    }
    dispatch(s, { type: 'desk/focus', pane: 'term:1' })
    for (let i = 0; i < 40; i++) step(s, TICK_SEC)
    expect(pausedGame(s, 'gacha')).toBe(false) // in a terminal 4 s, and nothing typed
    dispatch(s, { type: 'agents/mash', term: 1, keys: 1 })
    expect(pausedGame(s, 'gacha')).toBe(true)
    for (let i = 0; i < Math.round(DEADWATCH.awaySec / TICK_SEC); i++) {
      dispatch(s, { type: 'agents/mash', term: 1, keys: 1 })
      step(s, TICK_SEC)
    }
    expect(pausedGame(s, 'gacha')).toBe(false) // the last ball is a grace ago: the machine is left
    expect(sourceValue(s, 'gacha')).toBe(AUDIENCE.gachaIdle)
  })

  // Nothing rewards leaving a game: what is paused is a share of what the hands made of it, so a game the hands never
  // played (never spun, a Deadwatch nobody plays) has nothing to pause, and a stream of it typed over all day is the
  // stream it was before pauses (the share at 0).
  it('gives a game the hands never played nothing: a day typed over it is the day it was without pauses', () => {
    const day = (seed: number, game: Game): number => {
      const s = createGame(seed)
      dispatch(s, { type: 'clock/goLive' })
      dispatch(s, { type: 'desk/show', pane: game })
      dispatch(s, { type: 'desk/focus', pane: 'term:1' })
      const ol = deadwatchHands('practised', seed)
      while (s.clock.phase === 'live') {
        if (game === 'deadwatch') for (const a of playDeadwatch(ol, TICK_SEC, 'away')) dispatch(s, a)
        if (Math.round(s.clock.sec * 10) % 2 === 0) dispatch(s, { type: 'agents/mash', term: 1, keys: 1 })
        if (s.agents.terminals[0]!.prompt.at >= s.agents.terminals[0]!.prompt.text.length)
          dispatch(s, { type: 'agents/send', term: 1 })
        step(s, TICK_SEC)
      }
      return s.audience.today.interestSec + s.audience.fans
    }
    const share = AUDIENCE.pausedShare
    for (const seed of [1, 2]) {
      for (const game of ['gacha', 'deadwatch'] as const) {
        const now = day(seed, game)
        AUDIENCE.pausedShare = 0
        try {
          expect(now, `seed ${seed} ${game}`).toBe(day(seed, game))
        } finally {
          AUDIENCE.pausedShare = share
        }
      }
    }
  })
})

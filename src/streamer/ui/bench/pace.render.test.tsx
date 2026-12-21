// The forecast where the player reads it: the bench's pace panel, the night summary and the top bar's build meter all
// print the same day and its word (play-w3f: nothing said a careful player's pace was slow), with no alarm colour and
// no last day (user, 2026-12-19: "let's not have a time limit or fail state").
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildTo } from '../../sim/systems/build'
import { act, newGame, playStream } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { ProjectMeter } from '../live/ProjectMeter'
import { SummaryScreen } from '../screens/SummaryScreen'
import { loadState } from '../store'
import { BenchScreen } from './BenchScreen'
import { advice } from './levers'
import { OPENING_KEY, openingOf, todayRatio } from './opening'
import { scaleLine } from './pace'
import { PacePanel } from './Panels'

const text = (html: string): string =>
  html.replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/&amp;/g, '&').replace(/\s+/g, ' ')

/** Day `n`'s bench at `points`, `made` of them yesterday. */
function bench(n: number, points: number, made: number): GameState {
  const s = newGame(8)
  buildTo(s, points)
  s.clock.day = n
  s.build.yesterday = { points: made, filed: 0, fixed: 0, stamped: 0, playtests: 0, testSec: 0, tierFrom: 2, tierTo: 2 }
  return s
}

describe('the pace on screen', () => {
  // (user, 2026-12-21) "my vision is that, fundamentally, it's sort of a more relaxed experience": past On time the bench,
  // the night and the top bar say the day alone. Regression (build-money-w3t): each said "Late" beside it.
  it('the bench says the day, a word only for Early and On time, and the score\'s line; day 1 says nothing', () => {
    expect(renderToStaticMarkup(<PacePanel s={newGame(8)} />)).toBe('')
    const slow = text(renderToStaticMarkup(<PacePanel s={bench(3, 600, 300)} />))
    expect(slow).toContain('At this pace')
    expect(slow).toContain('Published on day 34.')
    expect(slow).toContain(scaleLine())
    expect(slow.replace(scaleLine(), '')).not.toMatch(/late|season|never|past/i)
    const ok = text(renderToStaticMarkup(<PacePanel s={bench(7, 6000, 1300)} />))
    expect(ok).toContain('Published on day 10.')
    expect(ok).toContain('On time')
    const none = text(renderToStaticMarkup(<PacePanel s={bench(3, 0, 0)} />))
    expect(none).toContain('No pace yet: nothing is built.')
  })

  it('the night summary prints the sentence, and the top bar the same day while live', () => {
    const s = bench(3, 600, 300)
    playStream(s)
    s.build.today.points = 300 // as if today had gone like yesterday
    loadState(s)
    const summary = text(renderToStaticMarkup(<SummaryScreen />))
    expect(summary).toContain('At this pace: published on day 35.')
    expect(summary).not.toMatch(/\blate\b|season|never/i)
    const live = bench(3, 600, 300)
    live.clock.phase = 'live'
    live.clock.sec = 90 // a quarter of the stream at yesterday's pace: the bench's day 34 holds
    buildTo(live, 675)
    live.build.today.points = 75
    const meter = renderToStaticMarkup(<ProjectMeter s={live} />)
    expect(meter).toContain('data-pace="late"')
    expect(text(meter)).toContain('at this pace: day 34')
    expect(meter).toContain('At this pace: published on day 34.')
    expect(text(meter)).not.toMatch(/late/i)
    // verify-screens-w3i-r1: the top bar gave the day, and its word only as a colour.
    const good = renderToStaticMarkup(<ProjectMeter s={bench(7, 6000, 1300)} />)
    expect(text(good)).toContain('at this pace: day 10, On time')
    expect(good).toContain('At this pace: published on day 10, On time.')
  })

  // verify-teach-w3g-r2: the bench said "With today's changes: about day 13"; live, the top bar said "at this pace: day
  // 39" in red, yesterday's pace, and came down to 13 only five minutes into the stream.
  it('live right after a lever, the top bar says the day the bench promised with it', () => {
    const s = bench(3, 600, 300)
    const from = openingOf(s) // the bench opens
    const before = text(renderToStaticMarkup(<ProjectMeter s={s} />))
    act(s, { type: 'agents/open' }, { type: 'agents/fast', on: true })
    const today = advice(s, from)!.today!
    expect(today.day!).toBeLessThan(34) // the lever helps: yesterday's pace said day 34
    expect(text(renderToStaticMarkup(<PacePanel s={s} from={from} />))).toContain(
      `With today's changes: about day ${today.day}.`,
    )
    act(s, { type: 'clock/goLive' })
    const meter = text(renderToStaticMarkup(<ProjectMeter s={s} />))
    expect(meter).toMatch(new RegExp(`at this pace: day ${today.day}\\b`))
    expect(before).not.toContain(`day ${today.day}`)
  })

  // verify-bench-w3o-r1: the desk the bench opened with held the live harness, so a card moved in a sleeve moved it too.
  // One ArrowDown made all four gauges worse and the panel still said yesterday's day, with no "With today's changes";
  // only a reload (a copy from storage) showed it. A preset fill, Fast or a terminal did show.
  it('a card moved in a sleeve reaches today\'s forecast in the same session', () => {
    const s = bench(3, 600, 300)
    s.agents.harnesses[0]!.slots = ['builder', 'builder']
    const from = openingOf(s) // the bench opens; BenchScreen keeps this object for the session
    act(s, { type: 'agents/slot', harness: 1, slot: 1, card: null })
    expect(from.h.slots).toEqual(['builder', 'builder'])
    expect(todayRatio(s)).not.toBeCloseTo(1, 3)
    const today = advice(s, from)!.today!
    expect(today).not.toBeNull()
    expect(text(renderToStaticMarkup(<PacePanel s={s} from={from} />))).toContain(
      `With today's changes: about day ${today.day}.`,
    )
  })

  // verify-teach-w3g-r2: reloaded after a lever, the bench took the lever's desk for yesterday's: no "today's changes",
  // yesterday's day 39 again, and a third terminal advised.
  it('a bench reloaded after a lever still counts it as today\'s change', () => {
    const kept = new Map<string, string>()
    vi.stubGlobal('window', {})
    vi.stubGlobal('localStorage', {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
      removeItem: (k: string) => void kept.delete(k),
    })
    vi.stubGlobal('location', { search: '' })
    const s = bench(3, 600, 300)
    loadState(s)
    renderToStaticMarkup(<BenchScreen sections={[]} />) // the bench opens
    expect(kept.has(OPENING_KEY)).toBe(true)
    act(s, { type: 'agents/open' }, { type: 'agents/fast', on: true })
    const reloaded: GameState = structuredClone(s) // what a reload reads back from the save
    loadState(reloaded)
    const bench2 = text(renderToStaticMarkup(<BenchScreen sections={[]} />))
    expect(bench2).toContain(`With today's changes: about day ${advice(s, openingOf(s))!.today!.day}.`)
    expect(openingOf(reloaded).terms).toBe(1)
    expect(openingOf(reloaded).fast).toBe(false)
  })
})

afterEach(() => vi.unstubAllGlobals())

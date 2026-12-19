// Day 1 does not call the run a failure (play-first10: "at this pace: never" in red one minute into the first stream,
// then "published on day 54-74 ... Past the season" in red on every first summary, with no lever named). Live, day 1
// says how far the next build is; its night says the forecast with the lever the next bench names, and no verdict.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PACE_TEXT } from '../../content/screens'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { CLOCK } from '../../sim/systems/clock'
import { goLive, newGame, playSec } from '../../sim/testkit'
import { PacePanel } from '../bench/Panels'
import { forecast } from '../bench/pace'
import { setupOf } from '../bench/levers'
import { ProjectMeter } from '../live/ProjectMeter'
import { firstNight, nextBench } from './SummaryScreen'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

describe('day 1 and its pace', () => {
  it('live, the build meter says how far the next build is, never a forecast', () => {
    const s = newGame(3)
    goLive(s)
    for (const sec of [1, 60, 90, 150, 300]) {
      playSec(s, sec - s.clock.sec)
      expect(forecast(s)).toBeNull()
      const meter = text(renderToStaticMarkup(<ProjectMeter s={s} />))
      expect(meter).not.toMatch(/at this pace|never/)
      expect(meter).toMatch(/\d+ points to (CAR GAME \(1\)|Cone Rally)/)
    }
  })

  // land-day1-w3h: since money binds (the unit money) most careful first days can afford no lever on day 2's bench, and
  // the bench names none. The next test holds the nights whose bench names none. land-offers-w3i: since mail pays on a
  // curve of the stream's viewers (the unit offers), which careful seeds can afford one moved (of seeds 1-20, before:
  // 5, 17, 18, 19; after: 3, 17); seed 17's names one on both. fix-rules-w3i-r1: the unit rules moved them again
  // (seed 17's first day earned $15,155, against $28,610, and names none); seed 3's names one on both.
  it('its night gives the forecast with the next bench\'s lever, and no "Past the season"', () => {
    const s = newGame(3)
    playDay(s, makeBot(PROFILES.careful, 3)) // a careful new player: one terminal, Regular
    expect(s.clock.phase).toBe('summary')
    const night = firstNight(s)!
    const next = nextBench(s)
    const f = forecast(next)!
    expect(f.word).toBe('past') // a default first day runs past the season at its pace
    expect(night.line).toContain(`At this pace: day ${f.day}.`)
    expect(night.line).not.toContain(PACE_TEXT.past)
    // The lever is the one the next bench's pace panel shows.
    const bench = text(renderToStaticMarkup(<PacePanel s={next} from={setupOf(next)} />))
    const lever = /(Cheapest way inside the season:|Nothing you can afford brings it inside\. Closest:) (.+?\.)\s*$/.exec(bench)
    expect(lever).not.toBeNull()
    expect(night.line).toContain(`${lever![1]} ${lever![2]}`)
  })

  it('names no lever where the next bench names none: the forecast and the season, and no "Past the season"', () => {
    let none = 0
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const s = newGame(seed)
      playDay(s, makeBot(PROFILES.careful, seed))
      const next = nextBench(s)
      const bench = text(renderToStaticMarkup(<PacePanel s={next} from={setupOf(next)} />))
      if (/Cheapest way inside the season:|Closest:/.test(bench)) continue
      none++
      const f = forecast(next)!
      expect(firstNight(s), `seed ${seed}`).toEqual({
        line: PACE_TEXT.first.replace('{day}', String(f.day)).replace('{last}', String(CLOCK.lastDay)),
        word: f.word,
      })
    }
    expect(none).toBeGreaterThan(0)
  }, 30_000)
})

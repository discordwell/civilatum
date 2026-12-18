// The forecast where the player reads it: the bench's pace panel, the night summary and the top bar's build meter all
// print the same day (play-w3f: nothing said a careful player's pace would not publish in the season).
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { buildTo } from '../../sim/systems/build'
import { newGame, playStream } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { ProjectMeter } from '../live/ProjectMeter'
import { SummaryScreen } from '../screens/SummaryScreen'
import { loadState } from '../store'
import { PacePanel } from './Panels'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')

/** Day `n`'s bench at `points`, `made` of them yesterday. */
function bench(n: number, points: number, made: number): GameState {
  const s = newGame(8)
  buildTo(s, points)
  s.clock.day = n
  s.build.yesterday = { points: made, filed: 0, fixed: 0, stamped: 0, playtests: 0, tierFrom: 2, tierTo: 2 }
  return s
}

describe('the pace on screen', () => {
  it('the bench says the day, its word and the season\'s end; day 1 says nothing', () => {
    expect(renderToStaticMarkup(<PacePanel s={newGame(8)} />)).toBe('')
    const slow = text(renderToStaticMarkup(<PacePanel s={bench(3, 1000, 300)} />))
    expect(slow).toContain('At this pace')
    expect(slow).toContain('Published on day 32.')
    expect(slow).toContain('Past the season')
    expect(slow).toContain('The season ends on day 20.')
    const ok = text(renderToStaticMarkup(<PacePanel s={bench(4, 6000, 1000)} />))
    expect(ok).toContain('Published on day 7.')
    expect(ok).toContain('On time')
  })

  it('the night summary prints the sentence, and the top bar the same day while live', () => {
    const s = bench(3, 1000, 300)
    playStream(s)
    s.build.today.points = 300 // as if today had gone like yesterday
    loadState(s)
    const summary = text(renderToStaticMarkup(<SummaryScreen />))
    expect(summary).toContain('At this pace: published on day 33. The season ends on day 20.')
    const live = bench(3, 1000, 300)
    live.clock.phase = 'live'
    live.clock.sec = 90 // a quarter of the stream at yesterday's pace: the bench's day 32 holds
    buildTo(live, 1075)
    live.build.today.points = 75
    const meter = renderToStaticMarkup(<ProjectMeter s={live} />)
    expect(meter).toContain('data-pace="past"')
    expect(text(meter)).toContain('day 32')
    expect(meter).toContain('At this pace: published on day 32.')
  })
})

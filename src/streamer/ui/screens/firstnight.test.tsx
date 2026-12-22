// Day 1 does not call the run a failure (play-first10: "at this pace: never" in red one minute into the first stream,
// then "published on day 54-74 ... Past the season" in red on every first summary, with no lever named). Live, day 1
// says how far the next build is; its night says the forecast with the lever the next bench names, and no verdict
// (user, 2026-12-19: "let's not have a time limit or fail state").
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { LEVER_TEXT, PACE_TEXT } from '../../content/screens'
import { PROFILES, makeBot, playDay } from '../../sim/bot'
import { goLive, newGame, playSec } from '../../sim/testkit'
import { PacePanel } from '../bench/Panels'
import { forecast } from '../bench/pace'
import { setupOf } from '../bench/levers'
import { ProjectMeter } from '../live/ProjectMeter'
import { firstNight, nextBench } from './SummaryScreen'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
// The line that names the levers that each add typing (LEVER_TEXT.costly, costlyUnpaid), whatever they are.
const COSTLY = /[A-Z][^.]*? would bring the day sooner(, but| once chat pays for (them|it), but) (each|it) adds prompts to type while chat waits\./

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

  // land-offers-w3i: since mail pays on a curve of the stream's viewers (the unit offers), which careful seeds can
  // afford a lever on day 2 moved (of seeds 1-20, before: 5, 17, 18, 19; after: 3, 17); seed 17's names one on both.
  // fix-rules-w3i-r1: the unit rules moved them again (seed 17's first day earned $15,155, against $28,610). With the
  // levers billed at the run's pace (the unit screens) all of seeds 1-20 name one (land-screens-w3i), seed 17 the one it
  // lacks money for; seed 3's names one it can pay for, before and after either unit.
  it('its night gives the forecast with the lever the next bench names, and no season or verdict', () => {
    const s = newGame(3)
    playDay(s, makeBot(PROFILES.careful, 3)) // a careful new player: one terminal, Regular
    expect(s.clock.phase).toBe('summary')
    const night = firstNight(s)!
    const next = nextBench(s)
    const f = forecast(next)!
    expect(f.word).toBe('late') // a default first day publishes late at its pace
    // build-lever-w3q: the day at today's pace on this desk, with no word for it: the player has not yet had a bench that
    // weighs a lever, and "Late" read as a verdict.
    expect(night.line).toContain(PACE_TEXT.first.replace('{day}', String(f.day)))
    expect(night.line).not.toMatch(/season|never|past|Late/i)
    // The lever is the one the next bench's pace panel shows, said of tomorrow's bench.
    const bench = text(renderToStaticMarkup(<PacePanel s={next} from={setupOf(next)} />))
    const lever = new RegExp(`(${LEVER_TEXT.sooner}|${LEVER_TEXT.wanting}) (.+?\\.)\\s`).exec(bench)
    const said = lever ? lever[2]! : COSTLY.exec(bench)![0]
    expect(bench).toContain(said)
    expect(night.line).toContain(said)
    if (lever) expect(night.line).toContain(lever[1] === LEVER_TEXT.sooner ? LEVER_TEXT.nightSooner : LEVER_TEXT.nightWanting)
  })

  // land-day1-w3h: since money binds, most careful first days can afford no lever on day 2's bench, and the bench and the
  // night named none. The brief (2026-12-19): when it is Late and nothing is affordable, name the cheapest lever, what
  // it costs, how much is missing, and what earns it; never empty on day 1's night or day 2's bench. build-bench-w3o and
  // verify-bench-w3o-r1: a lever that adds typing (a second terminal, Fast, the Swarm on two Builders) costs one pair of
  // hands its stream, so none is named; the night and the bench say so in its place, and the bench what a day sooner
  // needs.
  it('on a Late first night, the night and day 2\'s bench always name a lever, the one it lacks money for, or that each adds typing', () => {
    const said = { sooner: 0, wanting: 0, costly: 0 }
    for (const profile of [PROFILES.careful, PROFILES.average])
      for (const seed of [1, 2, 3, 4, 5, 6])
        for (const left of [null, 50]) {
          const s = newGame(seed)
          playDay(s, makeBot(profile, seed))
          if (left !== null) s.money.balance = left // a first day that spent all it had
          const next = nextBench(s)
          const f = forecast(next)
          if (f?.word !== 'late') continue
          const where = `${profile.name} seed ${seed}${left === null ? '' : ` left with ${left} dollars`}`
          const night = firstNight(s)!.line
          const bench = text(renderToStaticMarkup(<PacePanel s={next} from={setupOf(next)} />))
          const heads = [LEVER_TEXT.sooner, LEVER_TEXT.wanting, LEVER_TEXT.nightSooner, LEVER_TEXT.nightWanting]
          for (const line of [night, bench]) {
            expect(line, where).toMatch(new RegExp(`${heads.join('|')}|${COSTLY.source}`))
            expect(line, where).not.toMatch(/season|never|past/i)
          }
          // verify-lever-w3q-r1: broke with Fast on, the night was five dense sentences; it says what the lever needs and
          // what earns it, and leaves the shortfall and Fast's cheaper point to the bench.
          if (night.includes(LEVER_TEXT.nightWanting)) {
            expect(night, where).toMatch(/It needs \$[\d,]+ in hand so the money lasts the day\. Chat earns it: the last stream earned \$[\d,]+\.$/)
            expect(night, where).not.toMatch(/ short\.|Fast is on/)
          }
          if (bench.includes(LEVER_TEXT.wanting)) {
            said.wanting++
            expect(bench, where).toMatch(/It needs \$[\d,]+ in hand so the money lasts the day: \$[\d,]+ short\./)
            expect(bench, where).toMatch(/Chat earns it: the last stream earned \$[\d,]+\./)
          } else if (COSTLY.test(bench)) {
            said.costly++
            expect(bench, where).toMatch(/Day \d+ needs/)
          } else said.sooner++
        }
    expect(said.sooner + said.wanting + said.costly).toBeGreaterThan(0)
  }, 120_000)
})

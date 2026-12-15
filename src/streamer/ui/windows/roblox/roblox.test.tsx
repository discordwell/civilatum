// The Roblox window as the stream sees it: Play between playtests, the playtest's own controls while one runs, the
// report as the sim filed it afterwards, and Publish once every point is in.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUGS, FEATURES, FEATURE_IDS, botPlaytest } from '../../../builds'
import { fixtureState } from '../../../sim/fixtures'
import { TOTAL_POINTS, buildTo, stamp } from '../../../sim/systems/build'
import { act } from '../../../sim/testkit'
import type { GameEvent, GameState } from '../../../sim/types'
import { loadState } from '../../store'
import RobloxBody from './body'
import { lastReport, onBuildEvent } from './events'

const draw = (s: GameState, w = 7, h = 5): string => {
  loadState(s)
  return renderToStaticMarkup(<RobloxBody pane="roblox" cells={{ w, h }} onAir focused />)
}

describe('the Roblox window', () => {
  it('between playtests: the build plays itself, with Play and how many features are stamped', () => {
    const s = fixtureState('lateRun')
    s.build.playtest = null
    const html = draw(s)
    expect(html).toContain('Play')
    expect(html).toMatch(/\d+ of \d+ stamped/)
    expect(html).not.toContain('Report a bug')
  })

  it('in a playtest: the report key and Stop, and no Play', () => {
    const s = fixtureState('playtest')
    expect(s.build.playtest).not.toBeNull()
    const html = draw(s)
    expect(html).toContain('Report a bug')
    expect(html).toContain('Stop')
    expect(html).not.toContain('rb-play')
  })

  it('after a playtest: what the sim filed, by name, until the next one starts', () => {
    const s = fixtureState('playtest')
    const pt = s.build.playtest!
    const events: GameEvent[] = []
    act(s, { type: 'build/report', report: botPlaytest({ tier: pt.tier, seed: pt.seed, bugs: pt.bugs }) })
    events.push(...s.outbox.splice(0))
    for (const ev of events) onBuildEvent(ev, s)
    const filed = events.find((e): e is Extract<GameEvent, { type: 'build/report' }> => e.type === 'build/report')!
    expect(filed.found.length).toBeGreaterThan(0)
    expect(lastReport(s)?.found).toEqual(filed.found)
    const html = draw(s)
    expect(html).toContain('Playtest report')
    for (const b of filed.found.slice(0, 3)) expect(html).toContain(BUGS[b].name)
    for (const f of filed.stamped.slice(0, 3)) expect(html).toContain(FEATURES[f].name)
    act(s, { type: 'build/playtest' })
    for (const ev of s.outbox.splice(0)) onBuildEvent(ev, s)
    expect(lastReport(s)).toBeNull()
  })

  it('Publish shows at 10,000 points, and is ready only when every feature carries a stamp', () => {
    const s = fixtureState('lateRun')
    s.build.playtest = null
    buildTo(s, TOTAL_POINTS)
    stamp(s, FEATURE_IDS.slice(0, -1))
    expect(draw(s)).toMatch(/class="rb-publish"[^>]*aria-disabled="true"/)
    stamp(s, FEATURE_IDS)
    expect(draw(s)).toMatch(/class="rb-publish ready"[^>]*aria-disabled="false"/)
  })
})

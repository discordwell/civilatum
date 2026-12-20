// The Roblox window as the stream sees it: Play between playtests, the playtest's own controls while one runs, the
// report as the sim filed it afterwards, and Publish once every point is in.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { BUGS, FEATURES, FEATURE_IDS, botPlaytest } from '../../../builds'
import { fixtureState } from '../../../sim/fixtures'
import { TOTAL_POINTS, buildTo, landPoints, stamp } from '../../../sim/systems/build'
import { act, goLive, newGame, playSec } from '../../../sim/testkit'
import type { GameEvent, GameState } from '../../../sim/types'
import { ProjectMeter } from '../../live/ProjectMeter'
import { liveKey } from '../../keys'
import { loadState } from '../../store'
import RobloxBody, { autopilotKey, playtestHasKeys } from './body'
import { NEWS_SEC, lastReport, onBuildEvent } from './events'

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

  // play-w3d: after a Last Exit playtest the window's autopilot sat in its packing minute, and the dock and the report
  // were drawn over its Pack the car panel, the panel's text poking out round them.
  it('between playtests on Last Exit: the build plays itself from the road, with no packing panel under the dock', () => {
    const s = fixtureState('lateRun')
    s.build.playtest = null
    expect(s.build.tier).toBeGreaterThanOrEqual(5)
    const html = draw(s)
    expect(html).toContain('rb-dock')
    expect(html).toContain('data-phase="drive"')
    expect(html).not.toContain('Pack the car')
  })

  // play-w3f defect 6: after a Last Exit 1.0 playtest ended, the autopilot drove on under the full live HUD (distance
  // running, the timer, REAR CAM, the family chips), and the player steered on for a minute believing it was the
  // playtest.
  it('between playtests the autopilot says it is no playtest, and draws none of a live run’s HUD', () => {
    const s = fixtureState('lateRun')
    s.build.playtest = null
    const idle = draw(s)
    expect(idle).toContain('AUTOPILOT')
    expect(idle).toContain('Not a playtest')
    for (const live of ['bv-exit-dist', 'm from home', 'rear cam', 'bv-exit-family', 'bv-exit-gauges']) expect(idle).not.toContain(live)
    const playing = draw(fixtureState('playtest'))
    expect(playing).not.toContain('AUTOPILOT')
  })

  // play-first10: on autopilot W does nothing until Enter, and nothing said so; a player held W, A and D for 28 s.
  it('on autopilot: says Enter starts a playtest, and a drive key answers with that line', () => {
    const s = fixtureState('lateRun')
    s.build.playtest = null
    expect(draw(s)).toMatch(/<kbd class="sm-key">↵<\/kbd> starts a playtest: you drive\./)
    // play3-first: the line sat over the dock, and the eye was on the picture's AUTOPILOT tag: the tag says it too.
    expect(draw(s)).toMatch(/<span class="bv-demo-key"><kbd>↵<\/kbd> starts a playtest<\/span>/)
    for (const code of ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp'])
      expect(autopilotKey({ code, key: code }, s)).toBe('how')
    expect(autopilotKey({ code: 'Enter', key: 'Enter' }, s)).toBe('play')
    expect(autopilotKey({ code: 'KeyW', key: 'w' }, fixtureState('playtest'))).toBeNull()
  })

  // verify-hands-w3h-r1: a run starts on the Baseplate, whose playtest is an empty plate with no car to drive.
  it('on the Baseplate: says there is no car yet, not that you drive', () => {
    const s = newGame(3)
    goLive(s)
    expect(s.build.tier).toBe(0)
    const html = draw(s)
    expect(html).toContain('An empty plate: no car yet.')
    expect(html).not.toContain('you drive')
  })

  it('in a playtest: the report key and Stop, and no Play', () => {
    const s = fixtureState('playtest')
    expect(s.build.playtest).not.toBeNull()
    const html = draw(s)
    expect(html).toContain('Report a bug')
    expect(html).toContain('Stop')
    expect(html).not.toContain('rb-play')
  })

  // Regression (verify-shell-w3e-r2, 2026-12-17): after a reload during a playtest the pause card said "Resume Esc",
  // but the playtest's window took the Esc, ended the playtest ("Nothing filed, nothing stamped.") and left the stream
  // paused.
  it('while the stream is paused, Esc is the desk’s: it resumes the stream and the playtest goes on', () => {
    const s = fixtureState('playtest')
    act(s, { type: 'clock/pause', paused: true })
    expect(playtestHasKeys(s, true)).toBe(false)
    const esc = liveKey({ code: 'Escape', key: 'Escape' }, s)
    expect(esc).toEqual([{ type: 'clock/pause', paused: false }])
    for (const a of esc!) act(s, a)
    expect(s.clock.paused).toBe(false)
    expect(s.build.playtest).not.toBeNull()
    // Streaming again, the focused window's Esc is the playtest's own: it ends the playtest, not the stream.
    expect(playtestHasKeys(s, true)).toBe(true)
    expect(playtestHasKeys(s, false)).toBe(false)
  })

  it('after a playtest: what the sim filed, by name, until the next one starts', () => {
    const s = fixtureState('playtest')
    const pt = s.build.playtest!
    const events: GameEvent[] = []
    s.outbox.splice(0) // what the fixture's own stream left for the UI: only this report is under test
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

  // verify-project-w2-r1: a tier-up changed only the top bar's build name; nothing marked the moment.
  it('a new build: the window and the top bar’s meter mark it for a while, and Play says NEW until played', () => {
    const s = newGame(4)
    buildTo(s, 290)
    goLive(s)
    landPoints(s, 'car', 20, 0.6) // an agent's points cross 300: CAR GAME (1)
    for (const ev of playSec(s, 0.1)) onBuildEvent(ev, s)
    expect(s.build.tier).toBe(1)
    const html = draw(s)
    expect(html).toMatch(/class="rb-new"[^>]*>.*New build.*CAR GAME \(1\)/)
    expect(html).toContain('rb-unseen')
    expect(renderToStaticMarkup(<ProjectMeter s={s} />)).toContain('sm-build news')
    s.clock.sec += NEWS_SEC
    expect(draw(s)).not.toContain('rb-new"')
    expect(renderToStaticMarkup(<ProjectMeter s={s} />)).not.toContain('news')
    act(s, { type: 'build/playtest' })
    s.build.playtest = null
    expect(draw(s)).not.toContain('rb-unseen')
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

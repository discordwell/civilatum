import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { agentsUrgency } from '../../sim/systems/agents'
import { JOB_TUNING } from '../../sim/systems/job'
import { BASE_MODS } from '../../sim/systems/upgrades'
import { workLocked, workUrgency } from '../../sim/systems/work'
import { TICK_SEC } from '../../sim/types'
import type { GameEvent, GameState } from '../../sim/types'
import { FINAL_TIER, TIERS } from '../../content/tiers'
import { fxFor, fxSeen } from './juice'
import { alertText, clockParts, dayBar, heatWords, hungerWord, shellToastSides, sideAlerts, sideGlow, skyAt, TIER_WEIGHTS, tierBonusMinutes, tierView } from './model'

// States are built from a fresh game and set up by hand, so these tests follow the real sim, not a fixture.
function day(): GameState {
  const s = createGame(1)
  s.clock.phase = 'day'
  return s
}
function ringing(s: GameState): void {
  const m = s.work.meetings[0]!
  m.state = 'ringing'
  m.ringLeft = 9
}

describe('toasts: one side each', () => {
  it('on a laptop the shell draws only the room, since the laptop draws its own (home toasts once, not twice)', () => {
    const s = day()
    s.player.view = 'home'
    expect(shellToastSides(s)).toEqual(['room'])
    s.player.view = 'work'
    expect(shellToastSides(s)).toEqual(['room'])
  })

  it("draws the other laptop's toasts only once cross-laptop alerts are researched", () => {
    const s = day()
    s.mods.crossAlerts = true
    s.player.view = 'home'
    expect(shellToastSides(s)).toEqual(['work', 'room'])
    s.player.view = 'work'
    expect(shellToastSides(s)).toEqual(['home', 'room'])
  })

  it('draws every side on your feet in your apartment, where you see both laptops', () => {
    const s = day()
    s.player.view = 'room'
    expect(shellToastSides(s).sort()).toEqual(['home', 'room', 'work'])
  })

  // world.md: "Anywhere outside your apartment you see neither." Cross-laptop alerts reach you like a phone.
  it('draws only the room out of your apartment, and the laptops again with cross-laptop alerts', () => {
    const s = day()
    for (const view of ['hallway', 'roof', 'lobby', 'laundry', 'street'] as const) {
      s.player.view = view
      s.mods.crossAlerts = false
      expect(shellToastSides(s), view).toEqual(['room'])
      s.mods.crossAlerts = true
      expect(shellToastSides(s).sort(), view).toEqual(['home', 'room', 'work'])
    }
  })
})

describe('peripheral vision', () => {
  it("is as bright as the sim's urgency for that laptop, and rings red for a meeting", () => {
    const s = day()
    expect(sideGlow(s, 'work')).toEqual({ level: 0, tone: 'calm' })
    ringing(s)
    expect(sideGlow(s, 'work')).toEqual({ level: workUrgency(s), tone: 'alarm' })
  })

  it('brightens the home light when an agent stops, and turns it coral when one goes off the rails', () => {
    const s = day()
    const a = s.agents.list[0]!
    a.status = 'working'
    a.runLeft = a.runTotal = 20
    const working = sideGlow(s, 'home')
    a.status = 'idle'
    const stopped = sideGlow(s, 'home')
    expect(stopped.level).toBe(agentsUrgency(s))
    expect(stopped.level).toBeGreaterThan(working.level)
    expect(stopped.tone).toBe('wants')
    a.status = 'drifting'
    a.drift = 0.5
    a.momentum = -0.2
    expect(sideGlow(s, 'home')).toEqual({ level: agentsUrgency(s), tone: 'bad' })
  })

  it('calls a long-running agent off the rails only once its output is negative, as the home laptop does', () => {
    const s = day()
    const a = s.agents.list[0]!
    a.status = 'drifting'
    a.drift = 0.5
    a.momentum = 0.3
    expect(sideGlow(s, 'home').tone).not.toBe('bad')
    expect(sideAlerts(s, 'home').map(alertText)).toEqual([])
    a.momentum = -0.1
    expect(sideGlow(s, 'home').tone).toBe('bad')
    expect(sideAlerts(s, 'home').map(alertText)).toEqual(['1 off the rails'])
  })

  it('labels the loudest work trouble first, with its count in the pip', () => {
    const s = day()
    ringing(s)
    s.incident.nodes[0]!.state = 'compromised'
    s.incident.nodes[1]!.state = 'probed'
    const alerts = sideAlerts(s, 'work')
    expect(alerts[0]!.label).toMatch(/^Meeting ringing /)
    expect(alerts[0]!.count).toBeUndefined()
    expect(alertText(alerts[1]!)).toBe('2 systems under attack')
  })

  it('counts every agent that waits for you', () => {
    const s = day()
    s.agents.list[0]!.status = 'blocked'
    expect(sideAlerts(s, 'home').map(alertText)).toEqual(['1 agent waiting'])
  })

  it('has nothing to say about an empty desk', () => {
    const s = day()
    s.agents.list = []
    expect(sideAlerts(s, 'work')).toEqual([])
    expect(sideAlerts(s, 'home')).toEqual([])
  })

})

describe('the locked work laptop (user, 2026-11-27)', () => {
  /** Played to the lock: day 1 at the home laptop past the Away grace, then everything at work on fire. */
  function lockedAndBurning(): GameState {
    const s = createGame(1)
    s.mods.probeRate = 0
    s.mods.workLoad = 0
    dispatch(s, { type: 'clock/startDay' })
    dispatch(s, { type: 'player/look', view: 'home' })
    for (let t = 0; t <= BASE_MODS.awayGraceSec + 1; t += TICK_SEC) step(s, TICK_SEC)
    expect(workLocked(s)).toBe(true)
    ringing(s)
    s.incident.nodes[0]!.state = 'compromised'
    s.incident.nodes[1]!.state = 'probed'
    expect(workUrgency(s)).toBe(1) // it is ringing behind the lock screen
    return s
  }
  const compromised: GameEvent = { type: 'nodeCompromised', nodeId: 'n1' }
  const calloutMissed: GameEvent = { type: 'calloutMissed', meetingId: 'm' }

  it('is dark and steady from every view, whatever is burning', () => {
    const s = lockedAndBurning()
    expect(sideGlow(s, 'work')).toEqual({ level: 0, tone: 'locked' })
  })

  it('still sends its labelled alerts with cross-laptop alerts, like a phone; the light stays dark', () => {
    const s = lockedAndBurning()
    s.mods.crossAlerts = true
    expect(sideGlow(s, 'work').tone).toBe('locked')
    expect(sideAlerts(s, 'work').map(alertText)[0]).toMatch(/^Meeting ringing /)
  })

  it('draws none of its toasts or flashes from elsewhere unless cross-laptop alerts are researched', () => {
    const s = lockedAndBurning()
    s.player.view = 'room'
    expect(shellToastSides(s).sort()).toEqual(['home', 'room'])
    expect(fxSeen(compromised, s)).toBeNull()
    // A meeting you already joined calls your name through the lock.
    expect(fxSeen(calloutMissed, s)).toEqual(fxFor(calloutMissed))
    s.mods.crossAlerts = true
    expect(shellToastSides(s).sort()).toEqual(['home', 'room', 'work'])
    expect(fxSeen(compromised, s)).toEqual(fxFor(compromised))
  })
})

describe('out of your apartment (world.md: "Anywhere outside your apartment you see neither")', () => {
  it('no laptop flashes or shakes reach you, unless cross-laptop alerts bring them; news of your own does', () => {
    const s = day()
    const compromised: GameEvent = { type: 'nodeCompromised', nodeId: 'n1' }
    const offRails: GameEvent = { type: 'agentOffRails', agentId: 'a', contentId: 'c', title: 't', severity: 3 }
    const lost: GameEvent = { type: 'accountLost', accountId: 'a' }
    s.player.view = 'room'
    expect(fxSeen(compromised, s)).toEqual(fxFor(compromised))
    for (const view of ['hallway', 'roof', 'street'] as const) {
      s.player.view = view
      expect(fxSeen(compromised, s), view).toBeNull()
      expect(fxSeen(offRails, s), view).toBeNull()
      expect(fxSeen(lost, s), view).toEqual(fxFor(lost))
    }
    s.mods.crossAlerts = true
    expect(fxSeen(compromised, s)).toEqual(fxFor(compromised))
  })
})

describe('HUD', () => {
  it("places now, 5 PM and the bonus time on today's bar", () => {
    const s = createGame(1)
    s.clock.bedtime = 19 * 60
    s.clock.minute = 9 * 60
    expect(dayBar(s)).toEqual({ now: 0, workEnd: 0.8, bonusFrom: 0.9 })
    s.clock.minute = 30 * 60
    expect(dayBar(s).now).toBe(1)
  })

  it('reads the clock past midnight', () => {
    expect(clockParts(13 * 60 + 5)).toEqual({ time: '1:05', unit: 'pm' })
    expect(clockParts(24 * 60 + 30)).toEqual({ time: '12:30', unit: 'am' })
  })

  it("names every heat stage and where the job's next one starts", () => {
    expect(heatWords(0)).toEqual({ word: 'Nobody', next: `Lurkers at ${JOB_TUNING.stageAt[0]}` })
    expect(heatWords(JOB_TUNING.stageAt.length)).toEqual({ word: 'Congress', next: `A letter at ${JOB_TUNING.congressAt}` })
  })

  it('fills the tier ladder from what the tier needs, and the final tier is full', () => {
    const s = createGame(1)
    s.project.tier = 2
    s.project.progress = TIERS[2]!.need / 4
    expect(tierView(s)).toMatchObject({ era: TIERS[2]!.era, filled: 2.25 })
    s.project.tier = FINAL_TIER
    expect(tierView(s)).toMatchObject({ final: true, frac: 1, filled: FINAL_TIER })
  })

  it('draws one longer block per tier', () => {
    expect(TIER_WEIGHTS).toHaveLength(FINAL_TIER)
    for (let i = 1; i < TIER_WEIGHTS.length; i++) expect(TIER_WEIGHTS[i]!).toBeGreaterThan(TIER_WEIGHTS[i - 1]!)
  })

  it('knows how much longer tonight a new tier makes', () => {
    expect(tierBonusMinutes(1)).toBe(TIERS[1]!.bedtimeBonusMin - TIERS[0]!.bedtimeBonusMin)
    expect(tierBonusMinutes(0)).toBe(0)
  })

  it('calls you hangry below 25', () => {
    expect(hungerWord(24.9).word).toBe('Hangry')
    expect(hungerWord(25).word).toBe('Peckish')
  })
})

describe('the bedroom window', () => {
  it('shows the sun at noon and the moon at night', () => {
    const noon = skyAt(12 * 60)
    expect(noon.body.kind).toBe('sun')
    expect(noon.daylight).toBe(1)
    const late = skyAt(23 * 60)
    expect(late.body.kind).toBe('moon')
    expect(late.night).toBe(1)
    expect(late.top).toMatch(/^#[0-9a-f]{6}$/)
  })
})

describe('event juice', () => {
  it('flashes and shakes for what went wrong, and stays quiet for what went right', () => {
    expect(fxFor({ type: 'nodeCompromised', nodeId: 'n1' })).toEqual({ from: 'work', tone: 'alarm', shake: 2 })
    expect(fxFor({ type: 'agentOffRails', agentId: 'a', contentId: 'c', title: 't', severity: 3 })?.shake).toBe(3)
    expect(fxFor({ type: 'emailHandled', emailId: 'e', action: 'respond', by: 'you', result: 'right' })).toBeNull()
    expect(fxFor({ type: 'emailHandled', emailId: 'e', action: 'respond', by: 'you', result: 'unneeded' })).toBeNull()
    expect(fxFor({ type: 'emailHandled', emailId: 'e', action: 'archive', by: 'you', result: 'wrong' })?.tone).toBe('bad')
  })
})

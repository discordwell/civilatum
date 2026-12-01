// The home laptop as a player sees it: rendered from the state, the way the shell draws it.
import { renderToStaticMarkup } from 'react-dom/server'
import { CARDS } from '../../content/cards'
import { WRONG_TURNS } from '../../content/chatter'
import { AGENT_TUNING } from '../../sim/systems/agents'
import { recomputeMods } from '../../sim/systems/upgrades'
import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../../sim/core'
import { TICK_SEC } from '../../sim/types'
import { viewTripSec } from '../../sim/world'
import type { GameState, HomeTab } from '../../sim/types'
import { toast } from '../../sim/util'
import { loadState } from '../store'
import { HomeScreen } from './HomeScreen'
import { AgentPane } from './agents/AgentPane'
import { FleetStrip } from './agents/FleetStrip'
import { progressNumbers, UsagePanel } from './agents/SidePanels'
import { CloudTab } from './tabs/CloudTab'
import { ResearchTab } from './tabs/ResearchTab'

function atHome(tab: HomeTab = 'agents'): GameState {
  const s = createGame(3, 'standard')
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'home' })
  if (tab !== 'agents') dispatch(s, { type: 'player/homeTab', tab })
  loadState(s)
  return s
}

describe('home toasts', () => {
  // Regression (first-timer and home-fleet playtests): the shell leaves each laptop's toasts to its screen, and the
  // home screen drew none, so a short prompt, a refused close, research started and the cause of a job-security drop
  // all failed silently while you looked at the home laptop.
  it('draws the home side toasts on every tab, the full-screen feed included, newest last', () => {
    for (const tab of ['agents', 'research', 'cloud', 'feed'] as const) {
      const s = atHome(tab)
      toast(s, 'first home note', 'info', 'home')
      toast(s, 'a work note', 'info', 'work')
      toast(s, 'second home note', 'bad', 'home')
      const html = renderToStaticMarkup(<HomeScreen />)
      expect(html, tab).toContain('first home note')
      expect(html.indexOf('first home note'), tab).toBeLessThan(html.indexOf('second home note'))
      expect(html, tab).not.toContain('a work note')
    }
  })

  // Regression (fix verifier): on the full-screen feed the toasts sat over the top of the issues column, hiding its
  // open count, the output notice and the first issue's title.
  it('on the full-screen feed sit in the rail under your account, never over the timeline or the issues', () => {
    const s = atHome('feed')
    toast(s, 'a home note', 'info', 'home')
    const html = renderToStaticMarkup(<HomeScreen />)
    const note = html.indexOf('a home note')
    expect(note).toBeGreaterThan(html.indexOf('class="ft-rail"'))
    expect(note).toBeLessThan(html.indexOf('class="ft-timeline"'))
  })

  // Regression (fix verifier): over a decision card the toasts stacked above it in the same centred column, so each
  // one that came or went moved the options 20 to 50 px, and a click aimed at option 2 landed on option 1.
  it('over a decision card sit in the space above it, which an equal space below balances, so the card never moves', () => {
    const s = atHome()
    const a = s.agents.list[0]!
    a.status = 'deciding'
    a.decision = { cardId: CARDS[0]!.id, waited: 0 }
    toast(s, 'a home note', 'info', 'home')
    const html = renderToStaticMarkup(<HomeScreen />)
    const above = html.indexOf('class="do-above"')
    expect(above).toBeGreaterThan(-1)
    expect(html.indexOf('a home note')).toBeGreaterThan(above)
    expect(html.indexOf('a home note')).toBeLessThan(html.indexOf('class="do-card'))
    expect(html.indexOf('class="do-below"')).toBeGreaterThan(html.indexOf('class="do-card'))
  })
})

describe('the next Claude account', () => {
  // Regression (home-fleet playtest): the usage panel said "acct 2 needs a neighbour, go knock" while the Cloud tab
  // said research gets you one. Both give the Cloud tab's route now.
  it('is offered the same way by the usage panel and the Cloud tab', () => {
    const s = atHome('cloud')
    const usage = renderToStaticMarkup(<UsagePanel s={s} />)
    const cloud = renderToStaticMarkup(<CloudTab />)
    expect(cloud).toContain('Second Email')
    expect(usage).toContain('Second Email')
    expect(usage).not.toContain('neighbour')
    s.mods.maxSelfAccounts = 2
    expect(renderToStaticMarkup(<UsagePanel s={s} />)).toContain('+ add account')
  })
})

describe('the cloud tab', () => {
  // Regression (checker, round 3): the bars drew multiAgentFalloff^i while the sim gave the orchestrator's long-running
  // agents a share of their own, so three of them made 100% 90% 81% under bars of 100% 70% 49%.
  it('draws the same-target shares the sim gives, workflows included', () => {
    const s = atHome('cloud')
    s.upgrades.owned = ['long-running', 'git-worktrees', 'orchestrator']
    recomputeMods(s)
    s.mods.permissionRate = 0
    s.mods.wrongTurnRate = 0
    s.compute.cloudBoxes = 2
    s.compute.accounts[0]!.cap = 1e9
    for (let t = 0; t < viewTripSec('work', 'home') + 0.2; t += TICK_SEC) step(s, TICK_SEC) // the walk to the home laptop
    dispatch(s, { type: 'agents/spawn' })
    dispatch(s, { type: 'agents/spawn' })
    for (const a of s.agents.list) {
      dispatch(s, { type: 'agents/setAutonomous', agentId: a.id, on: true })
      dispatch(s, { type: 'agents/type', agentId: a.id, keys: 40 })
      dispatch(s, { type: 'agents/send', agentId: a.id })
    }
    for (let t = 0; t < AGENT_TUNING.coldReadSec + 0.2; t += TICK_SEC) step(s, TICK_SEC)
    const [first, ...rest] = s.agents.list
    const sim = [first!, ...rest].map((a) => `${Math.round((a.rate / first!.rate) * 100)}%`)
    const html = renderToStaticMarkup(<CloudTab />)
    const bars = [...html.matchAll(/<em>(\d+)%<\/em>/g)].map((m) => `${m[1]}%`)
    expect(bars.slice(0, 3)).toEqual(sim)
    expect([...html.matchAll(/ct-fo ct-fo-on/g)]).toHaveLength(3)
  })
})

describe('progress numbers', () => {
  // Regression (home-fleet playtest): the preview read "35 / 35 to the Classical Era" at 34.6, before the tier.
  it('never show a full bar before the tier is reached', () => {
    expect(progressNumbers(34.6, 35)).toBe('34 / 35')
    expect(progressNumbers(89.7, 90)).toBe('89 / 90')
    expect(progressNumbers(35, 35)).toBe('35 / 35')
    expect(progressNumbers(1249.99, 1250)).toBe('1,249 / 1,250')
  })

  // (user, 2026-11-30) "requiring manual clicks on research options doesn't add much. It's also somewhat
  // confusing." A research in progress shows the agent work, and asks you for nothing but an agent.
  it('of a research is the agent work alone: no steps, no step button', () => {
    const s = atHome('research')
    s.upgrades.active = [{ id: 'llc', agentDone: 7 }]
    const html = renderToStaticMarkup(<ResearchTab />)
    expect(html).toContain('7<small>/25</small>')
    expect(html).toContain('Needs an agent')
    expect(html).not.toMatch(/next step|rt-step/i)
  })
})

describe('the fleet strip', () => {
  // Regression (fix verifier): its chip said "on its own" in info blue while its summary counted that agent in
  // "1 need you". An agent on its own needs nobody; one off the rails, making slop, does.
  it('counts an agent on its own as busy, and one off the rails as needing you', () => {
    const s = atHome()
    s.mods.agentVisibility = 3
    const a = s.agents.list[0]!
    a.status = 'drifting'
    a.momentum = 0.12
    expect(renderToStaticMarkup(<FleetStrip s={s} />)).toContain('all busy')
    a.momentum = -0.1
    expect(renderToStaticMarkup(<FleetStrip s={s} />)).toContain('1 need you')
  })
})

// (user, 2026-11-30) "If you're carefully watching the CoT and prompting a lot you're going to get some increase in
// efficiency ... So there should be an 'agent efficiency' metric (I can do research to see it)."
describe('prompting like real programming', () => {
  /** At the home laptop with the first agent working, on a wrong turn its stream shows. */
  function offCourse(): GameState {
    const s = atHome()
    const a = s.agents.list[0]!
    Object.assign(a, { status: 'working', momentum: 0.8, momentumStart: 1, runLeft: 12, runTotal: 22 })
    const w = WRONG_TURNS[0]!
    a.course = { turnId: w.id, sec: 1 }
    a.lines.push({ text: w.turn, tone: 'warn' }, { text: w.follow[0]!, tone: 'warn' })
    return s
  }

  it('shows a wrong turn in the stream, in the warning colour, with no status line at all', () => {
    const s = offCourse()
    expect(s.mods.agentVisibility).toBe(0)
    const html = renderToStaticMarkup(<HomeScreen />)
    const w = WRONG_TURNS[0]!
    expect(html).toMatch(new RegExp(`class="tl tl-warn[^"]*">${w.turn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`))
    expect(html).not.toContain('off course') // no chip, no count: only the stream says it
    s.mods.agentVisibility = 1
    expect(renderToStaticMarkup(<HomeScreen />)).toContain('off course') // the status line says it louder
  })

  it('shows no efficiency before Token Meter, and the agent\'s and the fleet\'s after it', () => {
    const s = offCourse()
    s.agents.list[0]!.effOut = 3
    s.agents.list[0]!.effUse = 4
    s.agents.effOut = 3
    s.agents.effUse = 4
    s.mods.agentVisibility = 2
    const before = renderToStaticMarkup(<HomeScreen />)
    expect(before).not.toContain('hs-eff')
    expect(before).not.toMatch(/class="ap-eff[^"]*">\d/)
    s.upgrades.owned.push('token-meter')
    recomputeMods(s)
    const after = renderToStaticMarkup(<HomeScreen />)
    const pct = Math.round((3 / 4 / ((1 + AGENT_TUNING.momentumEndShare) / 2)) * 100)
    expect(after).toMatch(new RegExp(`class="ap-eff[^"]*"[^>]*>${pct}<small>%</small>`))
    expect(after).toContain(`eff <b>${pct}%</b>`)
  })

  it('keeps the long-running mark on an agent while it finishes an orchestrator ticket with the mode turned off', () => {
    const s = offCourse()
    const a = s.agents.list[0]!
    const mark = () => /class="ap-auto"/.test(renderToStaticMarkup(<HomeScreen />))
    expect(mark()).toBe(false)
    a.runFrom = 'ticket' // still burning the workflow's usage (inWorkflow)
    expect(mark()).toBe(true)
    a.runLeft = 0
    expect(mark()).toBe(false)
  })

  // Regression (checker, round 3): with Token Meter at visibility 0 the "+100%" a prompt bought popped inside the
  // efficiency number ("99%+100%"): two measures side by side, and a pop that belongs to visibility 2.
  it('pops what a prompt bought only from visibility 2', () => {
    const s = offCourse()
    s.upgrades.owned.push('token-meter')
    recomputeMods(s)
    const a = s.agents.list[0]!
    a.effOut = 3
    a.effUse = 4
    const pane = () =>
      renderToStaticMarkup(
        <AgentPane s={s} agent={a} focused yn={null} index={1} juice={{ pop: { id: 1, at: 0, text: '+18% output' } }} onOpenCard={() => {}} />,
      )
    for (const vis of [0, 1]) {
      s.mods.agentVisibility = vis
      expect(pane(), `visibility ${vis}`).not.toContain('+18% output')
      expect(pane(), `visibility ${vis}`).toMatch(/class="ap-eff[^"]*"[^>]*>\d+<small>%<\/small><\/span>/) // the meter alone
    }
    s.mods.agentVisibility = 2
    expect(pane()).toContain('+18% output')
  })
})

// (user, 2026-11-30) "I'd like to try a system where you have to type the words instead of keyboard mashing."
describe('typing the words', () => {
  it('shows the prompt to type from its first letter, the one the sim will add, and no hold-to-type button', () => {
    const s = atHome()
    loadState(s, 'type')
    const a = s.agents.list[0]!
    const pane = renderToStaticMarkup(<AgentPane s={s} agent={a} focused yn={null} index={0} juice={{}} onOpenCard={() => {}} />)
    expect(pane).not.toContain('mash any letter')
    expect(pane).not.toContain('hold to type')
    const ahead = pane.slice(pane.indexOf('class="tt ap-ahead">') + 'class="tt ap-ahead">'.length).replace(/<[^>]+>/g, '')
    dispatch(s, { type: 'agents/typeText', agentId: a.id, chars: 30 })
    expect(ahead.startsWith(a.draft)).toBe(true) // what it showed is what typing wrote
    loadState(s, 'mash')
  })

  // Regression (round 3 check): the permission prompt said y and n in type mode, where those letters type.
  it('names 1 and 2 on a permission prompt, in its box and in the terminal', () => {
    const s = atHome()
    const a = s.agents.list[0]!
    a.status = 'blocked'
    a.permission = { command: 'npm test', risky: false, waited: 0 }
    a.lines = [...a.lines, { text: 'Allow Bash(npm test)? [y/n]', tone: 'warn' }]
    const pane = () => renderToStaticMarkup(<AgentPane s={s} agent={a} focused yn="armed" index={0} juice={{}} onOpenCard={() => {}} />)
    loadState(s, 'type')
    const typed = pane()
    expect(typed).toContain('Allow Bash(npm test)? [1/2]')
    expect(typed).not.toContain('[y/n]')
    expect(typed).toMatch(/allow<\/span><kbd[^>]*>1<\/kbd>/)
    expect(typed).toMatch(/deny<\/span><kbd[^>]*>2<\/kbd>/)
    loadState(s, 'mash')
    expect(pane()).toContain('Allow Bash(npm test)? [y/n]')
  })
})

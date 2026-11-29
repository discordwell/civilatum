import { describe, expect, it } from 'vitest'
import { CARDS } from '../../../content/cards'
import { createGame, dispatch } from '../../../sim/core'
import type { Agent, AgentStatus, GameState } from '../../../sim/types'
import { cardBlocks, fleetLine, gridLayout, inlineCode, isCodeLine, parseToolLine, slotUse, statusView, switchBlock } from './model'

/** A day with `statuses.length` panes in those statuses, at visibility `vis`. */
function fleet(statuses: AgentStatus[], vis = 1): GameState {
  const s = createGame(2, 'standard')
  dispatch(s, { type: 'clock/startDay' })
  s.mods.agentVisibility = vis
  s.agents.list = statuses.map((status, i) => ({ ...s.agents.list[0]!, id: `a${i}`, name: `claude-${i + 1}`, status }))
  return s
}

describe('fleetLine', () => {
  // Regression (first-timer playtest): the menu bar said "2 agents running" while every agent sat on a usage limit.
  it('says the agents are stopped, and why, when no account has usage left', () => {
    for (const vis of [0, 1]) {
      const s = fleet(['limited', 'limited'], vis)
      for (const a of s.compute.accounts) a.used = a.cap
      expect(fleetLine(s)).toBe('2 agents stopped: out of usage until the 9:00 AM reset')
      s.compute.overage = true // overage pays for them: not stopped
      expect(fleetLine(s)).not.toMatch(/stopped/)
    }
  })
  it('counts what is working, and what waits on you, once there is a status line', () => {
    expect(fleetLine(fleet(['working', 'drifting', 'idle', 'deciding', 'limited', 'offline']))).toBe('2 working · 2 waiting on you · 1 out of usage · 1 offline, no slot')
    expect(fleetLine(fleet(['idle']))).toBe('none working · 1 waiting on you')
  })
  // Regression (fix verifier): the menu bar still said "1 working" of an agent off the rails and making slop.
  it('counts an agent off the rails apart from the working, and one on its own as working', () => {
    const s = fleet(['working', 'drifting', 'drifting'])
    s.agents.list[1]!.momentum = 0.3
    s.agents.list[2]!.momentum = -0.2
    expect(fleetLine(s)).toBe('2 working · 1 off the rails')
  })
  it('without a status line says only what the rest of the screen shows', () => {
    expect(fleetLine(fleet(['working', 'idle', 'offline'], 0))).toBe('2 agents open · 1 offline, no slot')
    expect(fleetLine(fleet([], 0))).toBe('no agents')
  })
})

describe('switchBlock', () => {
  // Regression (first-timer playtest): "switch account" was a silent no-op when there was nothing to switch to.
  it('says why the switch would do nothing, and nothing when it would move the agent', () => {
    const s = fleet(['limited'])
    const a = s.agents.list[0]!
    expect(switchBlock(s, a)).toBe('acct 1 still has usage left')
    s.compute.accounts[0]!.used = s.compute.accounts[0]!.cap
    expect(switchBlock(s, a)).toBe('every account is spent until 9:00 AM')
    s.compute.accounts.push({ ...s.compute.accounts[0]!, id: 'acct9', used: 0 })
    expect(switchBlock(s, a)).toBeNull()
  })
})

describe('statusView', () => {
  // Regression (home-fleet playtest): a long-running agent read "off the rails" in red at drift 0% and +16% output.
  it('calls a drifting agent off the rails only once its output has gone negative', () => {
    const a = { status: 'drifting', momentum: 0.4, drift: 0 } as Agent
    expect(statusView(a)).toMatchObject({ label: 'on its own', tone: 'info' })
    expect(statusView(a).tilt).toBeFalsy()
    expect(statusView({ ...a, momentum: 0 })).toMatchObject({ label: 'on its own' })
    expect(statusView({ ...a, momentum: -0.1, drift: 0.12 })).toMatchObject({ label: 'off the rails', tone: 'bad', tilt: true })
    expect(statusView({ ...a, status: 'working' }).label).toBe('working')
  })
})

describe('gridLayout', () => {
  it('fills every cell exactly, from 1 to 12 panes', () => {
    for (let n = 1; n <= 12; n++) {
      const { cols, rows, firstSpan } = gridLayout(n)
      expect(firstSpan).toBeGreaterThanOrEqual(1)
      expect(firstSpan).toBeLessThanOrEqual(cols)
      expect(n - 1 + firstSpan).toBe(cols * rows)
    }
  })
  it('never goes past four columns or three rows', () => {
    for (let n = 1; n <= 12; n++) {
      const { cols, rows } = gridLayout(n)
      expect(cols).toBeLessThanOrEqual(4)
      expect(rows).toBeLessThanOrEqual(3)
    }
  })
  it('stacks two terminals and puts one wide pane over two for three', () => {
    expect(gridLayout(2)).toEqual({ cols: 1, rows: 2, firstSpan: 1 })
    expect(gridLayout(3)).toEqual({ cols: 2, rows: 2, firstSpan: 2 })
  })
})

describe('slotUse', () => {
  const agent = (status: AgentStatus) => ({ status }) as Agent
  it('counts the agents the sim put offline', () => {
    expect(slotUse([agent('working'), agent('idle'), agent('limited'), agent('offline')])).toEqual({ used: 3, offline: 1 })
  })
  it('handles no agents', () => {
    expect(slotUse([])).toEqual({ used: 0, offline: 0 })
  })
})

describe('parseToolLine', () => {
  it('splits the agents\' "Tool(arg) result" lines', () => {
    expect(parseToolLine('Edit(src/map/fog.ts) fog of war applied.')).toEqual({ tool: 'Edit', arg: 'src/map/fog.ts', rest: 'fog of war applied.' })
    expect(parseToolLine('Bash(npm run build)')).toEqual({ tool: 'Bash', arg: 'npm run build', rest: '' })
  })
  it('leaves prose alone', () => {
    expect(parseToolLine('Hills now block line of sight (mostly).')).toBeNull()
    expect(parseToolLine('Should I proceed?')).toBeNull()
  })
})

describe('decision card text', () => {
  it('keeps prose, shell commands with their output, and indented code apart', () => {
    const blocks = cardBlocks('Zoom is in!\nIt works.\n\n$ pnpm add omnimath-pro\n+ 52 packages\n\nThe code:\n  const x = clamp(z)\n  return x\nDone.')
    expect(blocks).toEqual([
      { kind: 'prose', lines: ['Zoom is in!', 'It works.'] },
      { kind: 'cmd', cmd: 'pnpm add omnimath-pro', output: ['+ 52 packages'] },
      { kind: 'prose', lines: ['The code:'] },
      { kind: 'code', lines: ['  const x = clamp(z)', '  return x'] },
      { kind: 'prose', lines: ['Done.'] },
    ])
  })
  it('reads compiler output as code but a sentence about a file as prose', () => {
    expect(isCodeLine("src/hex.ts(14,22): error TS2345: Argument of type 'string'")).toBe(true)
    expect(isCodeLine('const COST = { grass: 1 };')).toBe(true)
    expect(isCodeLine("init.ts:14 just passes document.getElementById('game') to createSurface.")).toBe(false)
    expect(isCodeLine('- MoveSystem now stops a unit when its next tile is a mountain')).toBe(false)
  })
  it('loses no text from any card', () => {
    for (const card of CARDS) {
      const text = cardBlocks(card.agent)
        .flatMap((b) => (b.kind === 'cmd' ? [`$ ${b.cmd}`, ...b.output] : b.lines))
        .join('')
      expect(text.replace(/\s/g, '')).toBe(card.agent.replace(/\s/g, ''))
    }
  })
  it('splits inline code on backticks', () => {
    expect(inlineCode("only import is `import { clamp } from 'x'` here")).toEqual([
      { code: false, text: 'only import is ' },
      { code: true, text: "import { clamp } from 'x'" },
      { code: false, text: ' here' },
    ])
  })
})

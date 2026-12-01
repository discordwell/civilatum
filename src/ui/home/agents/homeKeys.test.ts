// The home laptop's key map against real game states: who a key goes to, and when it goes nowhere.
import { describe, expect, it } from 'vitest'
import { CARDS } from '../../../content/cards'
import { createGame, dispatch, step } from '../../../sim/core'
import { TICK_SEC } from '../../../sim/types'
import type { Agent, GameState, HomeTab } from '../../../sim/types'
import { canUse } from '../../../sim/util'
import { homeKey, pressHomeKey } from './homeKeys'
import type { KeyPress } from './homeKeys'
import { ARM_MS, REPRESS_MS, cardUp, createJuice, deferCard, noteShown, reopenCard } from './juice'
import { permissionHint } from './model'

const key = (k: string, more: Partial<KeyPress> = {}): KeyPress => ({ key: k, repeat: false, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...more })
const CARD = CARDS.find((c) => c.options.length === 3)!

/** A day at the home laptop with `panes` agents, the first focused, and one research started. */
function home(panes: number, tab: HomeTab = 'agents'): { s: GameState; list: Agent[] } {
  const s = createGame(5, 'staff')
  dispatch(s, { type: 'clock/startDay' })
  dispatch(s, { type: 'player/look', view: 'home' })
  while (!canUse(s, 'home')) step(s, TICK_SEC)
  s.compute.cloudBoxes = 4
  for (let i = 1; i < panes; i++) dispatch(s, { type: 'agents/spawn' })
  expect(s.agents.list).toHaveLength(panes)
  s.player.focusAgentId = s.agents.list[0]!.id
  s.upgrades.active = [{ id: 'status-line', agentDone: 0 }]
  s.player.homeTab = tab
  return { s, list: s.agents.list }
}
function decides(a: Agent): void {
  a.status = 'deciding'
  a.decision = { cardId: CARD.id, waited: 0 }
}
function asks(a: Agent): void {
  a.status = 'blocked'
  a.permission = { command: 'npm test', risky: false, waited: 0 }
}

describe('a decision card on the home laptop', () => {
  // Regression (staff-cards playtest): a card that popped while you pressed 1 for Research was answered unread by
  // your next 1, about 270 ms after it appeared: a wrong call and +30 slop.
  it('takes no digit or 0 until it has been on screen a moment, then answers', () => {
    const { s, list } = home(1, 'research')
    decides(list[0]!)
    const j = createJuice()
    noteShown(j, s, 1000)
    expect(homeKey(j, s, key('1'), 1270)).toEqual({ do: 'wait' })
    expect(homeKey(j, s, key('0'), 1300)).toEqual({ do: 'wait' })
    expect(homeKey(j, s, key('2'), 1000 + ARM_MS)).toEqual({ do: 'decide', agent: list[0], pick: { optionId: CARD.options[1]!.id } })
    expect(homeKey(j, s, key('0'), 1000 + ARM_MS)).toEqual({ do: 'decide', agent: list[0], pick: 'punt' })
  })

  it('never answers a player still pressing 1: each early key holds the card off', () => {
    const { s, list } = home(1, 'research')
    decides(list[0]!)
    const j = createJuice()
    noteShown(j, s, 0)
    for (let t = 250; t <= 5000; t += 250) {
      const k = pressHomeKey(j, s, key('1'), t)
      expect(k, `at ${t} ms`).toEqual({ do: 'wait' })
    }
    expect(homeKey(j, s, key('1'), 5000 + REPRESS_MS - 1).do).toBe('wait')
    expect(homeKey(j, s, key('1'), 5000 + REPRESS_MS).do).toBe('decide')
  })

  // Regression (final autopilot play): every early press restarted the whole 600 ms, so pressing an answer again
  // because nothing happened, twice a second, never answered for as long as you kept trying.
  it('answers a player who presses again because nothing happened', () => {
    for (const every of [300, 400, 500]) {
      const { s, list } = home(1)
      decides(list[0]!)
      const j = createJuice()
      noteShown(j, s, 0)
      let answered = -1
      for (let t = every; t <= 3000 && answered < 0; t += every) if (pressHomeKey(j, s, key('2'), t).do === 'decide') answered = t
      expect(answered, `a digit every ${every} ms`).toBeGreaterThanOrEqual(ARM_MS)
      expect(answered, `a digit every ${every} ms`).toBeLessThanOrEqual(ARM_MS + every)
    }
    const { s, list } = home(1)
    asks(list[0]!)
    const j = createJuice()
    noteShown(j, s, 0)
    expect(pressHomeKey(j, s, key('y'), 350)).toEqual({ do: 'wait' })
    expect(pressHomeKey(j, s, key('y'), 700)).toMatchObject({ do: 'permission', agent: list[0], allow: true })
  })

  // Regression (staff-cards playtest): after "decide later", the card still took the digits while that pane had focus,
  // because the key router asked the sim whether the agent was deciding and ignored the card being put off.
  it('lets go of the digits once put off, though the agent still waits on it', () => {
    const { s, list } = home(1, 'research')
    decides(list[0]!)
    const j = createJuice()
    noteShown(j, s, 0)
    expect(homeKey(j, s, key('1'), 5000).do).toBe('decide')
    deferCard(j, list[0]!)
    expect(cardUp(j, s)).toBeNull()
    expect(list[0]!.status).toBe('deciding')
    expect(homeKey(j, s, key('1'), 5000)).toEqual({ do: 'pass' }) // research takes no clicks (user, 2026-11-30)
  })

  // Regression (staff-cards playtest): "decide later [Tab]" needed the mouse. With one pane Tab left the card up;
  // with two it only switched panes, so the card came back with the focus; and no key reopened a put-off card.
  it('is put off by Tab, the key its "decide later" shows, and brought back by Enter on its pane', () => {
    for (const panes of [1, 2]) {
      const { s, list } = home(panes)
      decides(list[0]!)
      const j = createJuice()
      noteShown(j, s, 0)
      expect(homeKey(j, s, key('Tab'), 5000)).toEqual({ do: 'later', dir: 1 })
      expect(homeKey(j, s, key('Tab', { shiftKey: true }), 5000)).toEqual({ do: 'later', dir: -1 })
      deferCard(j, list[0]!)
      expect(homeKey(j, s, key('Tab'), 5000)).toEqual({ do: 'focus', dir: 1 }) // focus coming back does not reopen it
      expect(homeKey(j, s, key('Enter'), 5000)).toEqual({ do: 'reopen', agent: list[0] })
      reopenCard(j, list[0]!)
      expect(cardUp(j, s)?.agent).toBe(list[0])
      expect(homeKey(j, s, key('1'), 5000)).toEqual({ do: 'wait' }) // back on screen, it arms afresh
    }
  })
})

// (user, 2026-11-30) "type the words": a typo stays marked until Backspace takes it away, which then closes no tab.
describe('Backspace in type mode', () => {
  it('takes away a marked typo on the terminals, and is its own key otherwise', () => {
    const { s, list } = home(1)
    const j = createJuice()
    expect(homeKey(j, s, key('Backspace'), 0, { mode: 'type', marked: true })).toEqual({ do: 'unmark', agent: list[0] })
    expect(homeKey(j, s, key('Backspace'), 0, { mode: 'type', marked: false })).toEqual({ do: 'pass' })
    s.player.homeTab = 'research'
    expect(homeKey(j, s, key('Backspace'), 0, { mode: 'type', marked: true })).toEqual({ do: 'tab', to: 'agents' })
  })
})

describe('Y and N', () => {
  // Regression (first-timer playtest): Y and N reached only the focused pane. Pressed for another agent's permission
  // prompt they typed "Wri" into the focused prompt, and the permission stayed open.
  it('answer the only agent asking, whichever pane has focus, and never type while it asks', () => {
    const { s, list } = home(2)
    asks(list[1]!)
    const j = createJuice()
    noteShown(j, s, 0)
    expect(homeKey(j, s, key('n'), ARM_MS)).toEqual({ do: 'permission', agent: list[1], allow: false, closeResult: false })
    expect(homeKey(j, s, key('Y'), ARM_MS)).toMatchObject({ do: 'permission', agent: list[1], allow: true })
    expect(homeKey(j, s, key('a'), ARM_MS)).toMatchObject({ do: 'type', agent: list[0] })
    expect(permissionHint(s)).toBe(`answer ${list[1]!.name}`)
  })

  it('answer the focused pane first, and with several others asking wait for Tab, saying which pane has focus', () => {
    const { s, list } = home(3)
    asks(list[1]!)
    asks(list[2]!)
    const j = createJuice()
    expect(homeKey(j, s, key('y'), 0)).toEqual({ do: 'swallow', deny: true })
    expect(permissionHint(s)).toBe(`${list[0]!.name} has focus, not asking`)
    asks(list[0]!)
    noteShown(j, s, 0)
    expect(homeKey(j, s, key('y'), ARM_MS)).toMatchObject({ do: 'permission', agent: list[0] })
  })

  it('type like any letter when nobody asks, and do nothing behind the full-screen feed', () => {
    const { s, list } = home(2)
    const j = createJuice()
    expect(homeKey(j, s, key('y'), 0)).toMatchObject({ do: 'type', agent: list[0], mash: true })
    asks(list[1]!)
    s.player.homeTab = 'feed'
    expect(homeKey(j, s, key('y'), 0)).toEqual({ do: 'pass' })
  })

  // Regression (fix verifier): with Y and N reaching any pane, a stray y while mashing claude-1's prompt allowed the
  // risky `curl | sudo sh` claude-2 had raised 240 ms before, unread: it went off the rails.
  it('answer nothing while you type: a prompt arms only once you have stopped a moment', () => {
    const { s, list } = home(2)
    list[1]!.status = 'working'
    const j = createJuice()
    let t = 0
    const press = (k: string) => pressHomeKey(j, s, key(k), (t += 60))
    for (const k of 'gdfh') expect(press(k)).toMatchObject({ do: 'type', agent: list[0] })
    asks(list[1]!)
    noteShown(j, s, t)
    for (const k of 'jsktyrueiwnbvmcxlaqzpo') {
      const r = press(k)
      expect(r.do, `${k} at ${t} ms`).toBe(/[yn]/.test(k) ? 'wait' : 'type') // never typed, never an answer
      noteShown(j, s, t)
    }
    expect(list[1]!.permission).not.toBeNull()
    expect(homeKey(j, s, key('y'), t + ARM_MS - 1)).toEqual({ do: 'wait' })
    expect(homeKey(j, s, key('y'), t + ARM_MS)).toMatchObject({ do: 'permission', agent: list[1], allow: true })
  })

  // (user, 2026-11-30) "type the words instead of keyboard mashing". Regression (round 3 check, type mode): Y and N
  // typed when they were the prompt's next letter and answered otherwise, so N pressed to deny typed an "n", and a
  // slipped N after a pause denied a safe command (+4 slop). Typing the words, 1 allows and 2 denies; letters type.
  it('are letters in type mode, where 1 allows and 2 denies', () => {
    const { s, list } = home(2)
    asks(list[0]!)
    const j = createJuice()
    noteShown(j, s, 0)
    const words = { mode: 'type' as const, marked: false }
    const a = list[0]!
    a.draftGoal = 'Add a hex grid with axial coordinates'
    a.draft = 'Add a hex grid with axial coordi'
    // The next letter is n: N types it and the prompt still asks.
    expect(homeKey(j, s, key('n'), ARM_MS, words)).toMatchObject({ do: 'type', agent: a })
    // The next letter is n and the typist slips a Y after a pause: a typo, never an answer.
    expect(homeKey(j, s, key('y'), 5000, words)).toMatchObject({ do: 'type', agent: a })
    expect(homeKey(j, s, key('N', { shiftKey: true }), 5000, words)).toMatchObject({ do: 'type', agent: a })
    expect(homeKey(j, s, key('2'), 5000, words)).toMatchObject({ do: 'permission', agent: a, allow: false })
    expect(homeKey(j, s, key('1'), 5000, words)).toMatchObject({ do: 'permission', agent: a, allow: true })
    // Another agent asking: the same keys reach it from the focused pane.
    a.status = 'idle'
    a.permission = null
    asks(list[1]!)
    noteShown(j, s, 6000)
    expect(homeKey(j, s, key('1'), 6000 + ARM_MS, words)).toMatchObject({ do: 'permission', agent: list[1], allow: true })
    expect(homeKey(j, s, key('n'), 6000 + ARM_MS, words)).toMatchObject({ do: 'type', agent: a })
    // Mashing, Y and N answer and never type, and 1 and 2 are nothing here.
    expect(homeKey(j, s, key('n'), 6000 + ARM_MS)).toMatchObject({ do: 'permission', agent: list[1], allow: false })
    expect(homeKey(j, s, key('1'), 6000 + ARM_MS)).toEqual({ do: 'pass' })
  })

  it('in type mode, 1 and 2 wait to arm like Y and N, and a card still owns the digits', () => {
    const { s, list } = home(2)
    asks(list[1]!)
    const j = createJuice()
    const words = { mode: 'type' as const, marked: false }
    noteShown(j, s, 0)
    expect(pressHomeKey(j, s, key('2'), 100, words)).toEqual({ do: 'wait' })
    // A letter typed holds them off, as ever.
    expect(pressHomeKey(j, s, key('a'), ARM_MS + 400, words)).toMatchObject({ do: 'type' })
    expect(homeKey(j, s, key('2'), ARM_MS + 500, words)).toEqual({ do: 'wait' })
    expect(homeKey(j, s, key('2'), 2 * ARM_MS + 400, words)).toMatchObject({ do: 'permission', agent: list[1], allow: false })
    decides(list[0]!)
    noteShown(j, s, 5000)
    expect(homeKey(j, s, key('1'), 5000 + ARM_MS, words)).toEqual({ do: 'decide', agent: list[0], pick: { optionId: CARD.options[0]!.id } })
  })

  it("wait for a prompt that just came up, the focused pane's own included", () => {
    const { s, list } = home(1)
    asks(list[0]!)
    const j = createJuice()
    noteShown(j, s, 1000)
    expect(pressHomeKey(j, s, key('y'), 1240)).toEqual({ do: 'wait' })
    expect(pressHomeKey(j, s, key('y'), 1240 + ARM_MS)).toMatchObject({ do: 'permission', agent: list[0], allow: true })
  })

  // Regression (fix verifier): claude-1's decision card was up, hiding claude-2's permission prompt behind its
  // backdrop, and a y allowed it: the incident fired and job security fell from 80 to 71.
  it('never answer a prompt hidden behind a decision card', () => {
    const { s, list } = home(2)
    decides(list[0]!)
    asks(list[1]!)
    const j = createJuice()
    noteShown(j, s, 0)
    expect(homeKey(j, s, key('y'), 5000)).toEqual({ do: 'swallow' })
    expect(homeKey(j, s, key('n'), 5000)).toEqual({ do: 'swallow' })
    deferCard(j, list[0]!) // the card put off, the prompt is in view: it arms from now
    noteShown(j, s, 5000)
    expect(homeKey(j, s, key('y'), 5000)).toEqual({ do: 'wait' })
    expect(homeKey(j, s, key('y'), 5000 + ARM_MS)).toMatchObject({ do: 'permission', agent: list[1] })
  })
})

// Regression (play-first10): an ALLOW? waited in a tab behind another for minutes and a terminal's question went
// unseen; the top bar said nothing. Now a terminal waiting on the player is on the bar with its key while it waits.
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { WAIT_TEXT } from '../../content/screens'
import { AGENTS } from '../../sim/systems/agents'
import { openAsk } from '../../sim/systems/chat'
import { act, goLive, newGame, playSec, playUntil } from '../../sim/testkit'
import type { GameState } from '../../sim/types'
import { keyCap } from '../KeyCap'
import { WaitingChips, chatTrayHidden, waitWord, waitingTerminals } from './Waiting'

const text = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ')
const bar = (s: GameState): string => text(renderToStaticMarkup(<WaitingChips s={s} />))
const prompt = (s: GameState): void => act(s, { type: 'agents/mash', term: 1, keys: 60 }, { type: 'agents/send', term: 1 })

describe('a terminal waiting on you, on the top bar', () => {
  it('shows a permission prompt with its key while it asks, and goes when it is answered', () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'agents/chip', term: 1, chip: 0 })
      prompt(s)
      const t = s.agents.terminals[0]!
      playUntil(s, () => t.job?.pass?.ask?.state === 'asking' || !t.job)
      if (!t.job) continue
      expect(waitingTerminals(s)).toEqual([{ pane: 'term:1', why: 'ask', left: null }])
      expect(bar(s)).toContain(`${keyCap('term:1')} ${WAIT_TEXT.ask}`)
      playSec(s, 3)
      expect(bar(s), 'it holds while it waits').toContain(WAIT_TEXT.ask)
      act(s, { type: 'agents/answer', term: 1, allow: !t.job.pass!.ask!.risky })
      expect(waitingTerminals(s)).toEqual([])
      expect(bar(s)).toBe('')
      return
    }
    throw new Error('no permission prompt in 60 seeds')
  })

  it("shows a wrong turn with its seconds, and an idle terminal's question until a prompt starts", () => {
    for (let seed = 1; seed < 60; seed++) {
      const s = newGame(seed)
      goLive(s)
      act(s, { type: 'agents/chip', term: 1, chip: 0 })
      prompt(s)
      const t = s.agents.terminals[0]!
      const answer = (x: GameState): void => {
        const ask = t.job?.pass?.ask
        if (ask?.state === 'asking') act(x, { type: 'agents/answer', term: 1, allow: !ask.risky })
      }
      playUntil(s, () => t.prompt.kind === 'steer' || !t.job, answer)
      if (t.prompt.kind !== 'steer') continue
      const [w] = waitingTerminals(s)
      expect(w).toMatchObject({ pane: 'term:1', why: 'steer' })
      expect(bar(s)).toContain(WAIT_TEXT.steer.replace('{left}', String(w!.left)))
      // Left alone, the turn lands, the job ends, and the idle terminal asks its question.
      playUntil(s, () => !t.job, answer)
      expect(waitingTerminals(s)).toEqual([])
      playSec(s, AGENTS.idleAskSec + 1)
      expect(waitingTerminals(s)).toEqual([{ pane: 'term:1', why: 'question', left: null }])
      expect(bar(s)).toContain(`${keyCap('term:1')} ${WAIT_TEXT.question}`)
      act(s, { type: 'agents/mash', term: 1, keys: 3 })
      expect(waitingTerminals(s), 'a prompt started answers it').toEqual([])
      return
    }
    throw new Error('no wrong turn in 60 seeds')
  })

  it('is off the stream: nothing on the bench', () => {
    const s = newGame(2)
    expect(waitingTerminals(s)).toEqual([])
  })
})

// Regression (play3): with the shortest chip a wrong turn read "Steer", its seconds gone.
it("a wrong turn's one word keeps its seconds", () => {
  expect(waitWord({ pane: 'term:1', why: 'steer', left: 6 })).toBe('Steer 6s')
})

// Regression (play3): an ask came and went while the inbox lay over chat; nothing said it was there.
describe("chat's tray out of sight", () => {
  const ask = (s: GameState): void =>
    void openAsk(s, { kind: 'question', text: 'what are we building', keywords: ['game'], replies: ['A', 'B', 'C'] })

  it('puts an ask on the bar with chat\'s key while a window lies over the tray, and not while chat is on top', () => {
    const s = newGame(3)
    goLive(s)
    ask(s)
    act(s, { type: 'desk/focus', pane: 'chat' })
    expect(chatTrayHidden(s.desk)).toBe(false)
    expect(bar(s)).not.toContain(WAIT_TEXT.chatAsk)
    const chat = s.desk.windows.find((w) => w.tabs.includes('chat'))!
    act(s, { type: 'desk/focus', pane: 'inbox' })
    const inbox = s.desk.windows.find((w) => w.tabs.includes('inbox'))!
    inbox.rect = { ...chat.rect } // the inbox moved over chat, as a player may drag it
    expect(chatTrayHidden(s.desk)).toBe(true)
    expect(bar(s)).toContain(`${keyCap('chat')} ${WAIT_TEXT.chatAsk}`)
    act(s, { type: 'desk/minimize', window: inbox.id })
    expect(bar(s)).not.toContain(WAIT_TEXT.chatAsk)
    act(s, { type: 'desk/minimize', window: chat.id })
    expect(bar(s), 'chat minimized').toContain(WAIT_TEXT.chatAsk)
  })
})

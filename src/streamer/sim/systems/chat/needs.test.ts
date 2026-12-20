// Chat says a line that claims or asks something only while it holds (content/chat.ts LINE_NEEDS, chat/needs.ts).
import { describe, expect, it } from 'vitest'
import { ASKS, BURSTS, LINE_NEEDS, PLAYTEST_CHAT, SCENE_CHAT } from '../../../content/chat'
import type { LineNeed } from '../../../content/chat'
import { createGame, dispatch, step } from '../../core'
import type { GameState } from '../../types'
import { TICK_SEC } from '../../types'
import { claudeWaits } from './needs'

const WAITING = ["IT'S WAITING FOR U LOL", 'CLAUDE IS WAITING ON U'] // verbatim: chat.md, logs 12-09 03:18:51, 12-11 04:58:08

/** Every line a pool, a burst or an ask can say, by where it is. */
function everyLine(): Map<string, string[]> {
  const out = new Map<string, string[]>()
  const add = (where: string, text: string) => out.set(where, [...(out.get(where) ?? []), text])
  for (const [scene, moods] of Object.entries({ ...SCENE_CHAT, ...PLAYTEST_CHAT }))
    for (const [mood, lines] of Object.entries(moods)) for (const x of lines as readonly string[]) add(`${scene}.${mood}`, x)
  for (const b of BURSTS) for (const x of b.tokens) add(`burst ${b.id}`, x)
  for (const a of ASKS) add(`ask ${a.id}`, a.text)
  return out
}

/** Day 2 live, money to spare, the code filling the stream, chat held bored (interest 40). */
function boredAtTheCode(seed: number): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/goLive' })
  while (s.clock.phase === 'live') step(s, TICK_SEC)
  dispatch(s, { type: 'clock/nextDay' })
  dispatch(s, { type: 'clock/goLive' })
  s.money.balance = 1e6
  dispatch(s, { type: 'desk/air', pane: 'term:1', zone: 'fill' })
  dispatch(s, { type: 'desk/focus', pane: 'term:1' })
  return s
}

/**
 * Play `sec` seconds with `hands` acting each tick; each line chat says, with whether Claude waited on the player as
 * chat drew it (chat runs before the agents in a tick, so it sees the state as it was before the tick).
 */
function said(s: GameState, sec: number, hands: (s: GameState) => void): { text: string; waits: boolean }[] {
  const out: { text: string; waits: boolean }[] = []
  for (let i = 0; i < Math.round(sec / TICK_SEC) && s.clock.phase === 'live'; i++) {
    hands(s)
    s.audience.interest = 40
    const waits = claudeWaits(s)
    const last = s.chat.log.at(-1)?.id ?? -1
    step(s, TICK_SEC)
    for (const l of s.chat.log) if (l.id > last && l.kind === 'msg') out.push({ text: l.text, waits })
  }
  return out
}

/** Keys that keep a job at work on terminal 1: a prompt typed and sent whenever none runs, every Allow card answered. */
function working(s: GameState): void {
  const t = s.agents.terminals[0]!
  const ask = t.job?.pass?.ask
  if (ask?.state === 'asking') dispatch(s, { type: 'agents/answer', term: t.id, allow: !ask.risky })
  else if (!t.job) {
    if (t.prompt.at >= t.prompt.text.length) dispatch(s, { type: 'agents/send', term: t.id })
    else dispatch(s, { type: 'agents/mash', term: t.id, keys: 3 })
  }
}

describe('what chat says needs to be true', () => {
  it('names only lines that exist, and leaves every pool something to say whatever holds', () => {
    const lines = everyLine()
    const all = new Set([...lines.values()].flat())
    for (const text of Object.keys(LINE_NEEDS)) expect(all.has(text), text).toBe(true)
    for (const [where, pool] of lines) {
      if (where.startsWith('ask ')) continue
      expect(pool.filter((x) => !(x in LINE_NEEDS)).length, where).toBeGreaterThan(0)
    }
    for (const x of WAITING) expect(LINE_NEEDS[x]).toBe<LineNeed>('waits')
  })

  // play-first10 D11, play3-first: "CLAUDE IS WAITING ON U" and "IT'S WAITING FOR U LOL" while claude 1 read Working.
  it('says Claude is waiting only while a terminal waits on the player', () => {
    for (const seed of [1, 2, 3]) {
      const s = boredAtTheCode(seed)
      const lines = said(s, 300, working)
      const waiting = lines.filter((l) => WAITING.includes(l.text))
      expect(lines.length, `seed ${seed}: chat talks`).toBeGreaterThan(200)
      for (const l of waiting) expect(l.waits, `seed ${seed}: "${l.text}"`).toBe(true)
    }
  })

  it('and says it then: a terminal idle with the money to start a job, or a job at an Allow card', () => {
    const idle = boredAtTheCode(1)
    expect(claudeWaits(idle)).toBe(true) // nothing running, a ticket and the money for it
    const lines = said(idle, 300, () => {})
    expect(lines.filter((l) => WAITING.includes(l.text)).length).toBeGreaterThan(2)

    idle.money.balance = 0
    idle.money.credit = 0
    expect(claudeWaits(idle)).toBe(false) // no money to start one: Claude waits on nobody

    const s = boredAtTheCode(2)
    for (let i = 0; i < 3000 && !s.agents.terminals[0]!.job?.pass?.ask; i++) {
      const t = s.agents.terminals[0]!
      if (!t.job) working(s)
      step(s, TICK_SEC)
    }
    const ask = s.agents.terminals[0]!.job?.pass?.ask
    expect(ask, 'a job that asks for permission').toBeTruthy()
    for (let i = 0; i < 3000 && ask!.state !== 'asking'; i++) step(s, TICK_SEC)
    expect(ask!.state).toBe('asking')
    expect(claudeWaits(s)).toBe(true)
  })
})

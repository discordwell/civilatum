// The terminal window as a player uses it: keys in a focused terminal become agents actions, and what the window
// shows (its state, its mini harness, the prompt around the cursor) is read off the sim.
import { describe, expect, it } from 'vitest'
import { PROFILES, botActions, makeBot } from '../../../sim/bot'
import { dispatch } from '../../../sim/core'
import { fixtureState } from '../../../sim/fixtures'
import { showingTurn, termOf } from '../../../sim/systems/agents'
import type { Terminal } from '../../../sim/systems/agents/types'
import { act, goLive, newGame, playUntil } from '../../../sim/testkit'
import type { GameState } from '../../../sim/types'
import { typesText } from '../../../../ui/typing/model'
import type { KeyPress } from '../../keys'
import { STEER_BURST_MS, pips, promptParts, steerTail, termState, terminalKey, toolParts } from './view'
import type { SteerTail, TypingMode } from './view'

const key = (k: string, more: Partial<KeyPress> = {}): KeyPress => ({ code: '', key: k, ...more })

/** Press keys in terminal `term` the way the body does: each key's actions, dispatched. */
function press(s: GameState, term: number, mode: TypingMode, ...keys: KeyPress[]): void {
  for (const k of keys) act(s, ...(terminalKey(k, s, term, mode) ?? []))
}

/** Type the suggested prompt letter by letter, as written: what a player in type mode sees and copies. */
function typeAll(s: GameState, term: number): string {
  const t = termOf(s, term)!
  const text = t.prompt.text
  press(s, term, 'type', ...[...text].map((ch) => key(ch)))
  return text
}

const lastLine = (t: Terminal, kind: string) => [...t.lines].reverse().find((l) => l.kind === kind)

/** The headless expert at the keys, so jobs keep starting: what makes asks and wrong turns come up. */
function expert(): (s: GameState) => void {
  const bot = makeBot({ ...PROFILES.expert, content: 'keep' }, 3)
  return (s) => {
    for (const a of botActions(s, bot)) dispatch(s, a)
  }
}

describe('typing into a focused terminal', () => {
  it('types the suggested prompt letter by letter, and Enter starts a job with the player’s words in the log', () => {
    const s = newGame(3)
    goLive(s)
    const text = typeAll(s, 1)
    const t = termOf(s, 1)!
    expect(t.prompt.at).toBe(text.length)
    press(s, 1, 'type', key('Enter'))
    expect(t.job).not.toBeNull()
    expect(lastLine(t, 'you')?.text).toBe(text)
  })

  it('a wrong letter types nothing, and a mashed key types one character whatever it is', () => {
    const s = newGame(3)
    goLive(s)
    const t = termOf(s, 1)!
    const wrong = 'qzx'.split('').find((c) => c !== t.prompt.text[0]!.toLowerCase())!
    press(s, 1, 'type', key(wrong))
    expect(t.prompt.at).toBe(0)
    press(s, 1, 'mash', key(wrong), key(wrong), key(wrong))
    expect(t.prompt.at).toBeGreaterThanOrEqual(3)
  })

  it('Enter on a prompt too short to send refuses, and the log shows nothing said', () => {
    const s = newGame(3)
    goLive(s)
    press(s, 1, 'mash', key('a'), key('Enter'))
    const t = termOf(s, 1)!
    expect(t.job).toBeNull()
    expect(t.lines.some((l) => l.kind === 'you')).toBe(false)
  })

  it('[ and ] cycle the spell chip through raw and each harness, both ways round', () => {
    const s = fixtureState('agents')
    const t = termOf(s, 1)!
    const n = s.agents.harnesses.length + 1
    const seen: number[] = []
    for (let i = 0; i < n; i++) {
      press(s, 1, 'type', key(']'))
      seen.push(t.chip)
    }
    expect(new Set(seen).size).toBe(n)
    press(s, 1, 'type', key('['))
    expect(t.chip).toBe(seen[n - 2])
  })

  it('\\ swaps a shout for a ramble; held keys do nothing; Alt and digits are not the terminal’s', () => {
    const s = newGame(3)
    goLive(s)
    const t = termOf(s, 1)!
    press(s, 1, 'type', key('\\'))
    expect(t.form).toBe('long')
    expect(terminalKey(key('a', { repeat: true }), s, 1, 'mash')).toEqual([])
    expect(terminalKey(key('1'), s, 1, 'type')).toBeNull()
    expect(terminalKey(key('a'), s, 9, 'type')).toBeNull()
  })
})

describe('what the window reads off the sim', () => {
  it('a permission prompt: 1 allows it, the state says ask and the lit card waits', () => {
    const s = fixtureState('agents')
    playUntil(s, (x) => x.agents.terminals.some((t) => t.job?.pass?.ask?.state === 'asking'), expert(), 300)
    const t = s.agents.terminals.find((x) => x.job?.pass?.ask?.state === 'asking')!
    expect(termState(s, t)).toBe('ask')
    expect(pips(s, t).find((p) => p.left !== null)?.state).toBe('wait')
    press(s, t.id, 'type', key('1'))
    expect(t.job!.pass!.ask!.state).toBe('allowed')
    expect(termState(s, t)).not.toBe('ask')
  })

  it('a wrong turn: the state says steer, the stage keeps working, and its steer typed and sent saves it', () => {
    const s = fixtureState('agents')
    playUntil(s, (x) => x.agents.terminals.some((t) => showingTurn(t.job)), expert(), 300)
    const t = s.agents.terminals.find((x) => showingTurn(x.job))!
    expect(termState(s, t)).toBe('steer')
    expect(pips(s, t).find((p) => p.left !== null)?.state).toBe('lit')
    expect(t.prompt.kind).toBe('steer')
    const steer = t.prompt.text
    typeAll(s, t.id)
    press(s, t.id, 'type', key('Enter'))
    expect(t.job!.steered).toBe(1)
    expect(lastLine(t, 'you')?.text).toBe(steer)
  })

  // play-first10: the steer's last letters, typed just after its wrong turn landed, fell into the prompt that came
  // back as red typos, and its Enter went to that prompt.
  it('keys still coming for a steer whose wrong turn landed are dropped, until the player pauses', () => {
    const s = fixtureState('agents')
    playUntil(s, (x) => x.agents.terminals.some((t) => showingTurn(t.job)), expert(), 300)
    const t = s.agents.terminals.find((x) => showingTurn(x.job))!
    let tail: SteerTail | null = null
    let ms = 0
    const dropped = (k: KeyPress): boolean => {
      const out = terminalKey(k, s, t.id, 'type') ?? []
      const r = steerTail(tail, t, k, out, (ms += 150))
      tail = r.tail
      if (!r.drop) act(s, ...out)
      return r.drop
    }
    const steer = t.prompt.text
    const keyed = [...steer].filter((ch) => typesText(ch)) // the keys a player types: punctuation is not typed
    for (const ch of keyed.slice(0, 4)) expect(dropped(key(ch))).toBe(false)
    expect(t.prompt.at).toBeGreaterThan(0)
    playUntil(s, () => !showingTurn(t.job), undefined, 30)
    expect(t.prompt.text).not.toBe(steer)
    const back = { ...t.prompt }
    const said = t.lines.length
    // Its next four letters or spaces: a key that types nothing (a full stop) has nothing to drop (build-aim-w3k: the
    // fixture's steer had one there once the expert's day 1 was played with a person's Deadwatch hand).
    for (const ch of keyed.slice(4, 8)) expect(dropped(key(ch))).toBe(true)
    expect(dropped(key('Enter'))).toBe(true)
    expect(t.prompt).toEqual(back)
    expect(t.lines.length).toBe(said)
    // A pause ends it: the next key is the prompt's own.
    ms += STEER_BURST_MS + 1
    expect(dropped(key(back.text[back.at]!))).toBe(false)
  })

  it('a steer sent in time ends its burst: the next keys type the prompt', () => {
    const s = fixtureState('agents')
    playUntil(s, (x) => x.agents.terminals.some((t) => showingTurn(t.job)), expert(), 300)
    const t = s.agents.terminals.find((x) => showingTurn(x.job))!
    let tail: SteerTail | null = null
    for (const k of [...[...t.prompt.text].map((ch) => key(ch)), key('Enter')]) {
      const out = terminalKey(k, s, t.id, 'type') ?? []
      const r = steerTail(tail, t, k, out, 0)
      tail = r.tail
      expect(r.drop).toBe(false)
      act(s, ...out)
    }
    expect(t.job!.steered).toBe(1)
    expect(tail).toBeNull()
  })

  it('an idle terminal shows the stages its chip’s harness would run', () => {
    const s = fixtureState('agents')
    const t = s.agents.terminals.find((x) => !x.job) ?? s.agents.terminals[0]!
    if (t.job) return
    expect(pips(s, t).every((p) => p.state === 'todo')).toBe(true)
  })
})

describe('drawing the prompt and the log', () => {
  it('a long prompt keeps its cursor in view, cut at a word', () => {
    const text = 'okay listen. the storm is a grey wall and we have a very big problem with the storm today'
    const p = { text, kind: 'more' as const, rung: 'calm' as const, feature: null, at: 70 }
    const parts = promptParts(p, 30)
    expect(parts.cut).toBe(true)
    expect(text.endsWith(parts.typed + parts.filled + parts.next + parts.rest)).toBe(true)
    expect(parts.typed.startsWith(' ')).toBe(false)
    expect(parts.typed.length).toBeLessThanOrEqual(30)
  })

  it('splits a tool line into its verb, its argument and the rest', () => {
    expect(toolParts('Write(ServerScriptService/CruiserDrive.server.luau) +88')).toEqual({
      verb: 'Write',
      arg: 'ServerScriptService/CruiserDrive.server.luau',
      rest: '+88',
    })
    expect(toolParts('Thinking... cop cars need sirens.')).toBeNull()
  })
})

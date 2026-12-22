import { describe, expect, it } from 'vitest'
import { createGame, dispatch, step } from '../sim/core'
import { addPane, onAir, windowOf } from '../sim/systems/desk'
import { deadwatchHands, playDeadwatch } from '../sim/systems/deadwatch/play'
import { playUntil } from '../sim/testkit'
import { TICK_SEC } from '../sim/types'
import type { GameState } from '../sim/types'
import { termOf } from '../sim/systems/agents'
import { deliver } from '../sim/systems/inbox'
import { MAILS } from '../content/mail'
import { liveKey } from './keys'
import type { KeyPress } from './keys'
import { sayLine } from './say'

/** A live stream on day 1 with the default desk. */
function live(seed = 3): GameState {
  const s = createGame(seed)
  dispatch(s, { type: 'clock/goLive' })
  return s
}

/** Press a key on the live screen, as the router does: whatever actions it gives go to the sim. */
function press(s: GameState, code: string, opts: Omit<KeyPress, 'code' | 'key'> & { key?: string } = {}): boolean {
  const key = opts.key ?? (code.startsWith('Key') ? code.slice(3).toLowerCase() : code)
  const out = liveKey({ ...opts, code, key }, s)
  for (const a of out ?? []) dispatch(s, a)
  return out !== null
}
const alt = (s: GameState, code: string, shift = false): boolean => press(s, code, { alt: true, shift })

describe('window keys', () => {
  it('give half code, half Gacha Gamblor in four keys: Alt+2, Alt+Right, Alt+4, Alt+Left', () => {
    const s = live()
    alt(s, 'Digit2')
    alt(s, 'ArrowRight')
    alt(s, 'Digit4')
    alt(s, 'ArrowLeft')
    const air = onAir(s.desk)
    expect(air.share.empty).toBe(0)
    expect(air.share.gacha).toBeGreaterThan(0.4)
    expect(air.share.terminal).toBeGreaterThan(0.4)
  })

  // verify-core-r1: in look.md's own order, Alt+2 filled the frame and sent the code home, leaving a half empty.
  it('give half code, half Gacha Gamblor in look.md\'s four keys: Alt+4, Alt+Left, Alt+2, Alt+Right', () => {
    const s = live()
    alt(s, 'Digit4')
    alt(s, 'ArrowLeft')
    alt(s, 'Digit2')
    expect(windowOf(s.desk, 'gacha')!.rect).toEqual({ c: 3, r: 0, w: 3, h: 8 }) // the half nothing was in
    alt(s, 'ArrowRight')
    expect(windowOf(s.desk, 'term:1')!.rect).toEqual({ c: 0, r: 0, w: 3, h: 8 })
    expect(windowOf(s.desk, 'gacha')!.rect).toEqual({ c: 3, r: 0, w: 3, h: 8 })
    expect(onAir(s.desk).share.empty).toBe(0)
  })

  it('take the focused window off air in one press from a half with Alt+Backspace (verify-keysplay-w3e-r2)', () => {
    const s = live()
    alt(s, 'Digit4')
    alt(s, 'ArrowLeft')
    expect(onAir(s.desk).share.terminal).toBeGreaterThan(0.4)
    alt(s, 'Backspace')
    expect(onAir(s.desk).share.terminal).toBe(0)
    expect(s.desk.focus).toBe('term:1')
  })

  // verify-keysplay-w3e-r3: on a Mac Option+Backspace deletes a word, and half way through a prompt it took claude 1
  // off the stream. verify-tidyui-w3f-r1: then it deleted nothing.
  it('take back a word on Option+Backspace while text is typed in a window, and leave the window where it is', () => {
    const s = live()
    alt(s, 'Digit4')
    alt(s, 'Enter')
    const text = termOf(s, 1)!.prompt.text
    // Two letters into the third word: "okay chat, we" (the apostrophe after it comes in with it).
    const third = text.indexOf(' ', text.indexOf(' ') + 1) + 1
    for (const c of text.slice(0, third + 2)) dispatch(s, { type: 'agents/key', term: 1, key: c })
    const at = termOf(s, 1)!.prompt.at
    const word = /^[\p{L}'’]+[^\p{L}'’]*$/u // one word, and the stops and space after it
    alt(s, 'Backspace')
    expect(onAir(s.desk).share.terminal).toBe(1)
    const one = termOf(s, 1)!.prompt.at
    expect(text.slice(one, at)).toMatch(word)
    expect(text[one - 1]).toBe(' ')
    alt(s, 'Backspace')
    const two = termOf(s, 1)!.prompt.at
    expect(text.slice(two, one)).toMatch(word)
    expect(two).toBe(text.indexOf(' ') + 1)
    expect(alt(s, 'Delete')).toBe(true) // taken as an edit: after the caret is only the text still to type
    expect(termOf(s, 1)!.prompt.at).toBe(two)
    expect(onAir(s.desk).share.terminal).toBe(1)

    alt(s, 'Digit1')
    alt(s, 'Enter')
    for (let i = 0; i < 6; i++) press(s, 'KeyA')
    const said = s.senses.say.chars
    const line = sayLine(s).text
    expect(line.slice(0, said)).toMatch(/\w\W+\w/) // two words in, at least
    alt(s, 'Backspace')
    expect(onAir(s.desk).share.chat).toBe(1)
    expect(s.senses.say.chars).toBeLessThan(said)
    expect(line.slice(0, said).startsWith(line.slice(0, s.senses.say.chars))).toBe(true)
    expect(line.slice(s.senses.say.chars, said)).toMatch(word)

    const d = MAILS.find((x) => x.choices.some((c) => c.verb === 'respond' && (c.reply ?? '').split(' ').length > 2))!
    deliver(s, d.id, s.clock.sec)
    const m = s.inbox.mail.find((x) => x.def === d.id)!
    alt(s, 'Digit9')
    alt(s, 'Enter')
    dispatch(s, { type: 'inbox/open', id: m.id })
    dispatch(s, { type: 'inbox/type', keys: 4 })
    const typed = m.typed
    alt(s, 'Backspace')
    expect(onAir(s.desk).share.inbox).toBe(1)
    expect(m.state).toBe('read')
    expect(m.typed).toBeLessThan(typed)
  })

  // verify-tidyui-w3f-r1: in the inbox, Backspace with a reply half typed archived the mail.
  it("take back the last key on Backspace while text is typed: a prompt's letter, a mashed key, a reply's", () => {
    const s = live()
    alt(s, 'Digit4')
    const text = termOf(s, 1)!.prompt.text
    for (const c of text.slice(0, 6)) dispatch(s, { type: 'agents/key', term: 1, key: c })
    const at = termOf(s, 1)!.prompt.at
    press(s, 'Backspace')
    expect(termOf(s, 1)!.prompt.at).toBeLessThan(at)
    expect(termOf(s, 1)!.prompt.at).toBeGreaterThanOrEqual(at - 2) // one letter, with a stop that came with it

    alt(s, 'Digit1')
    press(s, 'KeyA')
    press(s, 'KeyA')
    const said = s.senses.say.chars
    press(s, 'Backspace')
    expect(s.senses.say.chars).toBe(said - 3)

    const d = MAILS.find((x) => x.choices.some((c) => c.verb === 'respond'))!
    deliver(s, d.id, s.clock.sec)
    const m = s.inbox.mail.find((x) => x.def === d.id)!
    alt(s, 'Digit9')
    dispatch(s, { type: 'inbox/open', id: m.id })
    dispatch(s, { type: 'inbox/type', keys: 2 })
    expect(press(s, 'Backspace')).toBe(true)
    expect(m.typed).toBe(3)
    expect(m.state).toBe('read')
    press(s, 'Backspace')
    expect(m.typed).toBe(0)
    expect(press(s, 'Backspace')).toBe(false) // nothing typed: the inbox's own Backspace (archive) has it
  })

  it('take the focused window off air with Alt+Backspace once nothing is typed in it', () => {
    const s = live()
    alt(s, 'Digit4')
    alt(s, 'Enter')
    alt(s, 'Backspace')
    expect(onAir(s.desk).share.terminal).toBe(0)
    alt(s, 'Digit1')
    alt(s, 'Enter')
    alt(s, 'Backspace')
    expect(onAir(s.desk).share.chat).toBe(0)
  })

  it('put a game on air and focus it, but only focus a tool where it is', () => {
    const s = live()
    alt(s, 'Digit2')
    expect(onAir(s.desk).share.gacha).toBe(1)
    expect(s.desk.focus).toBe('gacha')
    const chatAt = { ...windowOf(s.desk, 'chat')!.rect }
    alt(s, 'Digit1')
    expect(s.desk.focus).toBe('chat')
    expect(windowOf(s.desk, 'chat')!.rect).toEqual(chatAt)
    expect(onAir(s.desk).share.gacha).toBe(1)
  })

  it('open the inbox off air with Alt+9, and minimize it with Alt+9 again', () => {
    const s = live()
    alt(s, 'Digit9')
    expect(windowOf(s.desk, 'inbox')!.minimized).toBe(false)
    expect(s.desk.focus).toBe('inbox')
    alt(s, 'Digit9')
    expect(windowOf(s.desk, 'inbox')!.minimized).toBe(true)
  })

  it('put the focused pane on air filling the frame with Alt+Enter, and take it off with Alt+Backspace', () => {
    const s = live()
    alt(s, 'Digit4')
    alt(s, 'Enter')
    expect(onAir(s.desk).share.terminal).toBe(1)
    alt(s, 'Backspace')
    expect(onAir(s.desk).share.terminal).toBe(0)
  })

  // play-w3d: Alt+8 filled the frame with the build, and Alt+Enter, pressed to fill it, took it off air instead and
  // left the frame empty.
  it('keep a build that fills the frame there when Alt+Enter is pressed after Alt+8', () => {
    const s = live()
    addPane(s, 'roblox')
    alt(s, 'Digit8')
    expect(onAir(s.desk).share.roblox).toBe(1)
    alt(s, 'Enter')
    expect(onAir(s.desk).share.roblox).toBe(1)
    expect(onAir(s.desk).share.empty).toBe(0)
  })

  it('apply a layout with Alt+Shift+digit, and ignore a pane the run does not have yet', () => {
    const s = live()
    alt(s, 'Digit2', true)
    expect(s.desk.lastPreset).toBe(1)
    expect(onAir(s.desk).share.terminal).toBeGreaterThan(0.4)
    expect(alt(s, 'Digit8')).toBe(true) // the Roblox window comes with the first build: the key is used, nothing moves
    expect(windowOf(s.desk, 'roblox')).toBeUndefined()
  })

  it('never act on a held key', () => {
    const s = live()
    alt(s, 'Digit2')
    const before = JSON.stringify(s.desk)
    press(s, 'ArrowRight', { alt: true, repeat: true })
    expect(JSON.stringify(s.desk)).toBe(before)
  })
})

describe('keys only: the mouth and the face (SPEC 6, item 1)', () => {
  it('mash the Say box only while chat has focus, and Enter says the line', () => {
    const s = live()
    alt(s, 'Digit4')
    expect(press(s, 'KeyA')).toBe(false) // a terminal with no body yet: the letter is not the stream's
    expect(s.senses.say.chars).toBe(0)
    alt(s, 'Digit1')
    for (let i = 0; i < 9; i++) press(s, 'KeyA')
    expect(s.senses.say.chars).toBe(27)
    const line = sayLine().text
    press(s, 'Enter')
    expect(s.senses.say.chars).toBe(0)
    expect(sayLine().text).not.toBe(line) // the next line is up
    step(s, TICK_SEC)
    expect(s.senses.talking).toBe(true)
  })

  it('stop filling the line at its end', () => {
    const s = live()
    alt(s, 'Digit1')
    for (let i = 0; i < 40; i++) press(s, 'KeyQ')
    expect(s.senses.say.chars).toBe(sayLine().text.length)
  })

  it('grin with = and rage with - from any window', () => {
    const s = live()
    alt(s, 'Digit2')
    press(s, 'Equal', { key: '=' })
    step(s, TICK_SEC)
    expect(s.senses.expr).toBe('happy')
    press(s, 'Minus', { key: '-' })
    step(s, TICK_SEC)
    expect(s.senses.expr).toBe('frustrated')
  })

  // play-w3d defect 2: in a playtest every key went to the build and Deadwatch took the mouse, so a player with no
  // microphone could not talk at all there.
  it('talk with T while a game has the keys, a press a line, and type T as a letter anywhere else', () => {
    const s = live()
    dispatch(s, { type: 'build/playtest' }) // the build's window comes with its first playtest
    alt(s, 'Digit8')
    dispatch(s, { type: 'stream/played' }) // the car takes a drive key
    expect(press(s, 'KeyT')).toBe(true)
    expect(s.senses.say.airUntil).toBeGreaterThan(s.clock.sec)
    step(s, TICK_SEC)
    expect(s.senses.talking).toBe(true)

    alt(s, 'Digit3')
    const hands = deadwatchHands('skilled', 1)
    for (let i = 0; i < 20; i++) {
      for (const a of playDeadwatch(hands, TICK_SEC)) dispatch(s, a)
      step(s, TICK_SEC)
    }
    const air = s.senses.say.airUntil
    step(s, TICK_SEC)
    press(s, 'KeyT', { repeat: true }) // held down: no new line
    expect(s.senses.say.airUntil).toBe(air)
    press(s, 'KeyT')
    expect(s.senses.say.airUntil).toBeGreaterThan(air)

    alt(s, 'Digit1')
    press(s, 'KeyT')
    expect(s.senses.say.chars).toBe(3) // chat has the keys: T mashes the Say line
  })

  it('pause with Escape, ignore every other key while paused, and resume with Escape', () => {
    const s = live()
    press(s, 'Escape', { key: 'Escape' })
    expect(s.clock.paused).toBe(true)
    expect(press(s, 'Digit2', { alt: true })).toBe(false)
    expect(onAir(s.desk).share.gacha).toBe(0)
    press(s, 'Escape', { key: 'Escape' })
    expect(s.clock.paused).toBe(false)
  })
})

/**
 * A person at a keyboard, through the same router the page uses: Gacha Gamblor on air, chat focused, a mashed line
 * about every three seconds, a grin now and then, and a click on Spin each second. `talks: false` only puts the game up
 * and leaves it: no word, no click.
 */
function playDayByKeys(s: GameState, talks: boolean): void {
  dispatch(s, { type: 'clock/goLive' })
  alt(s, 'Digit2')
  alt(s, 'Digit1')
  let tick = 0
  while (s.clock.phase === 'live') {
    if (talks) {
      const air = s.senses.say.airUntil - s.clock.sec
      const full = s.senses.say.chars >= sayLine().text.length
      if (full || (air < 0.5 && s.senses.say.chars >= 12)) press(s, 'Enter')
      else press(s, 'KeyA') // about ten keys a second
      if (tick % 35 === 0) press(s, 'Equal', { key: '=' })
      if (tick % 10 === 0) dispatch(s, { type: 'gacha/spin', count: 1 }) // the Spin button takes no focus
    }
    step(s, TICK_SEC)
    tick++
  }
}

describe('the owner\'s intent: a person can keep a stream alive from the keyboard', () => {
  // A stream dies of what is on it, never of silence alone (user, 2026-12-15): left alone, the machine sits idle.
  it('keeps day 2 going to midnight with the keys, where the same stream left alone at an idle machine dies', () => {
    const keys = createGame(11)
    const alone = createGame(11)
    for (const [s, talks] of [[keys, true], [alone, false]] as const) {
      playDayByKeys(s, talks)
      dispatch(s, { type: 'clock/nextDay' })
      playDayByKeys(s, talks)
    }
    expect(keys.clock.endedBy).toBe('time')
    expect(keys.audience.today.closeViewers).toBeGreaterThan(keys.audience.today.openViewers)
    expect(alone.clock.endedBy).toBe('dead')
  })
})

// (verify-docs-w3f-r3) Alt+S did nothing while chat was minimized: its listener was chat's body, which the desk does
// not mount for a minimized window.
describe('Alt+S', () => {
  it('starts a typed shout-out from any window, chat minimized or not', () => {
    const s = live(31)
    playUntil(s, (x) => x.chat.rainbow !== null)
    const r = s.chat.rainbow!
    alt(s, 'Digit1')
    alt(s, 'KeyM')
    expect(windowOf(s.desk, 'chat')!.minimized).toBe(true)
    alt(s, 'Digit2')
    expect(s.desk.focus).toBe('gacha')
    alt(s, 'KeyS')
    expect(s.desk.focus).toBe('chat')
    expect(windowOf(s.desk, 'chat')!.minimized).toBe(false)
    expect(s.chat.selected).toBe(r.id)
    expect(sayLine(s)).toMatchObject({ to: r.name })
  })
})

// The desk's keys (keys.ts) and the keys of each window are written in eight files, and none of them sees the others.
import { readFileSync } from 'node:fs'
import { expect, it } from 'vitest'
import { MAILS } from '../content/mail'
import { Controls } from '../deadwatch/controls'
import { createGame, dispatch, step } from '../sim/core'
import { fixtureState } from '../sim/fixtures'
import { TOTAL_POINTS, buildTo } from '../sim/systems/build'
import { PANE_KINDS, addPane, kindOf } from '../sim/systems/desk'
import type { PaneId, PaneKind } from '../sim/systems/desk/types'
import type { GameState } from '../sim/types'
import { chordShift, liveKey, publishKey, runShift, shellKey } from './keys'
import type { KeyPress } from './keys'
import { sayKey } from './say'
import { gearOpen } from './senses/gearOpen'
import { loadState } from './store'
import { chatKey } from './windows/chat/body'
import { inboxKey } from './windows/inbox/useInbox'
import { autopilotKey } from './windows/roblox/body'
import { terminalKey } from './windows/terminal/view'

const named = (names: string): KeyPress[] => names.split(' ').map((n) => ({ code: n, key: n }))
/** Every key pressed alone, with no Shift, Alt, Ctrl or Command. */
const KEYBOARD: KeyPress[] = [
  ...[...'abcdefghijklmnopqrstuvwxyz'].map((c) => ({ code: `Key${c.toUpperCase()}`, key: c })),
  ...[...'0123456789'].map((c) => ({ code: `Digit${c}`, key: c })),
  ...Object.entries({
    Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'",
    Comma: ',', Period: '.', Slash: '/', Backquote: '`', Space: ' ',
  }).map(([code, key]) => ({ code, key })),
  ...named('Enter Tab Backspace Delete ArrowUp ArrowDown ArrowLeft ArrowRight Home End PageUp PageDown'),
]

/** The keys a game's view reads for itself, by the names its source compares a key with. */
function readBy(files: string[], ...calls: RegExp[]): (k: KeyPress) => boolean {
  const text = files.map((f) => readFileSync(new URL(f, import.meta.url), 'utf8')).join('\n')
  const keys = new Set(calls.flatMap((re) => [...text.matchAll(re)].map((m) => m[1]!)))
  return (k) => keys.has(k.key) || keys.has(k.code)
}

const mode = (m: 'type' | 'mash') => (k: KeyPress, s: GameState) => terminalKey(k, s, 1, m) !== null
const WINDOWS: { name: string; pane: PaneId; takes(k: KeyPress, s: GameState): boolean; shared?: string }[] = [
  { name: 'a terminal', pane: 'term:1', takes: mode('type') },
  { name: 'a terminal, mashing', pane: 'term:1', takes: mode('mash') },
  { name: 'chat and its Say box', pane: 'chat', takes: (k, s) => chatKey(k) || sayKey(k.key, s) !== null },
  { name: 'the inbox', pane: 'inbox', takes: (k, s) => inboxKey(k, s, s.inbox.mail[0]!, { step() {}, take() {}, close() {} }) },
  { name: 'the build on autopilot', pane: 'roblox', takes: (k, s) => autopilotKey(k, s) !== null },
  // Tab skips an item while the car is packed: the window keeps it from the desk then (ui/windows/roblox/body.tsx).
  {
    name: 'a playtest',
    pane: 'roblox',
    shared: 'Tab',
    takes: readBy(
      ['../builds/usePlaytest.ts', '../builds/DriveView.tsx', '../builds/mouse.ts'],
      /\bk === '([^']+)'/g,
      /held\.has\('([^']+)'\)/g,
      /^ {2}'?([\w ]+)'?: '\w+',$/gm, // the packing keys, a table
    ),
  },
  { name: 'the shop', pane: 'shop', takes: readBy(['./windows/shop/body.tsx'], /\bk\.key === '([^']+)'/g) },
  { name: 'Gacha Gamblor', pane: 'gacha', takes: readBy(['../gacha/GachaView.tsx'], /\bk === '([^']+)'/g) },
  // T is the desk's call-out in a game: Deadwatch only notes that its player is there, and lets it through.
  {
    name: 'Deadwatch',
    pane: 'deadwatch',
    shared: 'KeyT',
    takes: (k) => k.code === 'KeyT' || new Controls().keyDown(k.code, false),
  },
]

it('every kind of window is in the table above, but the facecam, which has no keys', () => {
  const here = new Set(WINDOWS.map((w) => kindOf(w.pane)))
  expect(PANE_KINDS.filter((k) => !here.has(k))).toEqual(['facecam'])
})

it.each(WINDOWS)('no key means one thing to $name and another to the desk', ({ name, pane, takes, shared }) => {
  const s = createGame(3)
  dispatch(s, { type: 'clock/skipTutorial' }) // day 2, the first with a terminal
  addPane(s, 'roblox')
  buildTo(s, TOTAL_POINTS) // so P asks to publish
  dispatch(s, { type: 'clock/goLive' })
  while (s.clock.phase === 'live' && !(s.chat.ask && s.inbox.mail.length > 0)) step(s)
  if (name === 'a playtest') dispatch(s, { type: 'build/playtest' })
  dispatch(s, { type: 'desk/focus', pane })
  loadState(s)
  const window = KEYBOARD.filter((k) => takes(k, s)).map((k) => k.code)
  const desk = KEYBOARD.filter((k) => shellKey(k, s) !== null || publishKey(k, s) !== null).map((k) => k.code)
  expect(window.length).toBeGreaterThan(1)
  expect(desk).toContain('Tab')
  expect(window.filter((c) => desk.includes(c) && c !== shared)).toEqual([])
})

// Regression (deskcheck3): after the first screen nothing on the keyboard reached the microphone and the camera.
it.each(['gacha', 'deadwatch', 'roblox', 'term:1', 'chat', 'inbox'] as const)('the gear check opens from %s, and from the pause card, and closes to where it was', (pane) => {
  const s = createGame(3)
  dispatch(s, { type: 'clock/skipTutorial' })
  addPane(s, 'roblox')
  dispatch(s, { type: 'clock/goLive' })
  if (pane === 'roblox') dispatch(s, { type: 'build/playtest' })
  dispatch(s, { type: 'desk/focus', pane })
  const press = (): void => liveKey({ code: 'KeyG', key: '©', alt: true }, s)!.forEach((a) => dispatch(s, a))
  for (const paused of [false, true]) {
    dispatch(s, { type: 'clock/pause', paused })
    press()
    expect([gearOpen(), s.clock.paused]).toEqual(['voice', true])
    press()
    expect([gearOpen(), s.clock.paused]).toEqual([null, paused])
  }
})

// Regressions (money.md, 2026-12-28): only a click started a sponsor's read, so on keys alone every paid read was missed; and T,
// which also talks, began one that must be read smiling with an ordinary face, and in the same moment its pay was lost.
it.each(['gacha', 'chat'] as const)("a sponsor's read is said on keys alone from %s, and one that wants a smile waits for it", (pane) => {
  const s = createGame(3)
  dispatch(s, { type: 'clock/skipTutorial' })
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/focus', pane })
  dispatch(s, { type: 'gacha/spin', count: 1 })
  const say = pane === 'chat' ? { code: 'Enter', key: 'Enter' } : { code: 'KeyT', key: 't' }
  const press = (k: { code: string; key: string }): void => {
    for (const a of shellKey(k, s) ?? sayKey(k.key, s) ?? []) dispatch(s, a)
    for (let i = 0; i < 60; i++) step(s)
  }
  const paid = (): number => s.money.today.income.sponsors
  const deals = MAILS.filter((m) => m.slogan).map((m) => ({
    mail: 0, def: m.id, kind: 'adRead' as const, pays: 100, due: 300, reading: false, progress: 0, interestOnRead: 0,
    mustLookHappy: m.choices.some((c) => c.effects.some((e) => e.do === 'adRead' && e.mustLookHappy)),
  }))
  s.inbox.deals = [deals.find((d) => !d.mustLookHappy)!]
  press(say)
  expect(paid()).toBe(100)
  s.inbox.deals = [deals.find((d) => d.mustLookHappy)!]
  press(say)
  expect(s.inbox.deals).toHaveLength(1)
  dispatch(s, { type: 'stream/emote', expr: 'happy' })
  press(say)
  expect(paid()).toBe(200)
})

// Shift runs in Deadwatch (deadwatch/controls.ts) and is part of the desk's chords (Shift+Tab, Alt+Shift+1). Regression
// (verify-fps-w3s-r1): running, T, = and - did nothing, and Alt+1 loaded layout 1, which took Deadwatch off the stream.
it('every key of the desk does while Deadwatch runs on Shift what it does without, and a chord made standing is a chord', () => {
  const s = createGame(3)
  dispatch(s, { type: 'clock/goLive' })
  dispatch(s, { type: 'desk/focus', pane: 'deadwatch' })
  const hands = new Controls()
  /** A press as the page takes it: the router hears it first, then Deadwatch's view, then the router if it is the desk's. */
  const press = (code: string, alt = false, shiftKey = false): ReturnType<typeof shellKey> => {
    const e = { code, shiftKey }
    chordShift(e)
    if (!alt && hands.keyDown(code, false)) {
      if (hands.running) runShift()
      return null
    }
    return shellKey({ code, key: code, alt, shift: chordShift(e) }, s)
  }
  const chords: [string, boolean][] = [
    ...['Tab', 'KeyT', 'Equal', 'Minus'].map((c): [string, boolean] => [c, false]),
    ...[...'0123456789'].map((d): [string, boolean] => [`Digit${d}`, true]),
    ...['KeyS', 'KeyM', 'Enter', 'Backspace', 'ArrowLeft'].map((c): [string, boolean] => [c, true]),
  ]
  const standing = chords.map(([code, alt]) => press(code, alt))
  const layout = press('Digit1', true, true)
  expect(layout).not.toEqual(press('Digit1', true))

  press('ShiftLeft', false, true)
  press('KeyW', false, true)
  expect(chords.map(([code, alt]) => press(code, alt, true))).toEqual(standing)
  // The keys went to chat with Alt+1 and Shift is still down: Alt+3 brings Deadwatch back, and loads no layout.
  hands.letGo()
  expect(press('Digit3', true, true)).toEqual(standing[chords.findIndex(([c]) => c === 'Digit3')])
  // Let go and pressed again, it is a chord's once more.
  press('ShiftLeft', false, true)
  expect(press('Digit1', true, true)).toEqual(layout)
})

// Regression (two of three newcomers, 2026-12-29): Trail West's title says PRESS ANY KEY, and they went to the machine behind it.
it('plays a new build from its title: with any key at the one that says so, with Enter at every other', () => {
  const press = (key: string, code = key): KeyPress => ({ key, code })
  const titled = (tier: number, focus: PaneId): GameState => {
    const s = createGame(5)
    addPane(s, 'roblox')
    buildTo(s, tier)
    s.build.playtest = null
    s.build.arrival = { tier, from: tier - 1, at: s.clock.sec - 2, closed: 0 } as GameState['build']['arrival']
    s.desk.focus = focus
    return s
  }
  const plays = (k: KeyPress, s: GameState): boolean => (liveKey(k, s) ?? []).some((a) => a.type === 'build/playtest')
  for (const focus of ['gacha', 'term:1', 'roblox'] as const) {
    expect(plays(press('x', 'KeyX'), titled(1, focus)), focus).toBe(true)
    expect(plays(press('x', 'KeyX'), titled(2, focus)), focus).toBe(false)
    expect(plays(press('Enter'), titled(2, focus)), focus).toBe(true)
  }
  const s = titled(1, 'gacha')
  s.build.arrival!.at = s.clock.sec - 0.2
  expect(plays(press('x', 'KeyX'), s), 'a key that was meant for the machine').toBe(false)
})

// Three newcomers of three pressed on the very moment a card changed under their hand, and answered what they had not read (2026-12-29).
it('a question of Claude\'s takes no answer in the moment it comes up, and 3 only where it has the third button', () => {
  const s = fixtureState('agents')
  const t = s.agents.terminals.find((x) => x.job)!
  const press = (key: string) => terminalKey({ key, code: `Digit${key}` }, s, t.id, 'mash')
  const ask = (since: number, third: boolean): void => {
    t.job!.pass.ask = { at: 0, command: 'x', risky: false, state: 'asking', waited: 0, since, third }
  }
  ask(s.clock.sec, true)
  for (const key of '123') expect(press(key)).toEqual([])
  ask(s.clock.sec - 1, true)
  expect(press('3')).toContainEqual({ type: 'agents/answer', term: t.id, allow: true, always: true })
  ask(s.clock.sec - 1, false)
  expect(press('3')).toBeNull()
})

// Regression (a newcomer, 2026-12-29): out of a fight he said Yes to Claude; the keys stayed on the card, and he wrote "finish the" while he was eaten.
it('gives the keys back to the game they came from once Claude has his answer', () => {
  const s = fixtureState('agents')
  dispatch(s, { type: 'desk/show', pane: 'deadwatch' })
  const one: KeyPress = { key: '1', code: 'Digit1' }
  const t = s.agents.terminals.find((x) => x.job)!
  const pane = `term:${t.id}` as const
  t.job!.pass.ask = { state: 'asking', waited: 0 } as NonNullable<typeof t.job>['pass']['ask']
  dispatch(s, { type: 'desk/focus', pane })
  t.prompt.at = 0
  expect(terminalKey(one, s, t.id, 'mash')).toContainEqual({ type: 'desk/focus', pane: 'deadwatch' })
  // In the middle of a prompt he is here to write.
  t.prompt.at = 5
  expect(terminalKey(one, s, t.id, 'mash')).not.toContainEqual({ type: 'desk/focus', pane: 'deadwatch' })
  // And whoever came from chat stays.
  dispatch(s, { type: 'desk/focus', pane: 'chat' })
  dispatch(s, { type: 'desk/focus', pane })
  t.prompt.at = 0
  expect(terminalKey(one, s, t.id, 'mash')).toHaveLength(1)
})

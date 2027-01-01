// Streamer Mode's keys while live (look.md section 6). Window keys go by KeyboardEvent.code, so Option on a Mac and
// the keyboard layout make no difference, and never take a bare letter: letters go to the focused pane. A window's
// body takes its letters with usePaneKeys; chat's letters fill the Say box. The face keys work from any window.
// The one bare letter taken is T while a game has the keys: there no letter is chat's, and T is his mouth (line.ts). Where text is
// being typed, a chord that edits text there stays an edit (typingIn), and Backspace takes back a key, Option+Backspace
// a word (takeBack). Screens outside the live stream listen for their own keys.
import { useEffect, useRef } from 'react'
import { keyedChars } from '../../ui/typing/model'
import { MAIL_BY_ID } from '../content/mail'
import { afterwards } from '../sim/afterwards'
import { AGENTS, termOf } from '../sim/systems/agents'
import { TIERS } from '../builds'
import { mayLeave } from '../launch/seen'
import { TOTAL_POINTS, titleUp } from '../sim/systems/build'
import { beforeMail, hasPane, isGamePane, letterOpen, shownOn } from '../sim/systems/desk'
import { askedNow, readyOf } from '../sim/systems/happening'
import { INBOX, replyOf } from '../sim/systems/inbox'
import type { LayoutSlot, PaneId, Zone } from '../sim/systems/desk/types'
import { lessonDeaf, lessonOf } from '../sim/systems/intro'
import { handsOnGame } from '../sim/systems/senses'
import type { Action, GameState } from '../sim/types'
import { installAudio, toggleMute } from './audio/engine'
import { isGame, paneOfKey } from './panes'
import { answerInvite } from './windows/call/invite'
import { shoutOut } from './windows/chat/shout'
import { openWaiting } from './windows/inbox/open'
import { pressPublish } from './windows/roblox/publishing'
import { flipTypingMode } from './windows/terminal/typing'
import { anotherTerminal } from './windows/terminal/view'
import { answerWith, goesOn, letUp, lineKey, noWord, openTheLine, sayTheName, saysLate, tDoes } from './line'
import { cutTyped, offered, sayKey, sayOffered, typedText, typing, writeOffered } from './say'
import { closeGear, gearOpen, openGear } from './senses/gearOpen'
import { act, getState } from './store'

/** A key press, as the router reads it: a KeyboardEvent, or a test's or a script's stand-in. */
export interface KeyPress {
  code: string // where the key is: 'Digit2', 'ArrowLeft', 'KeyM', 'Equal'
  key: string // what it types: 'a', 'Enter'
  alt?: boolean
  shift?: boolean
  ctrl?: boolean
  meta?: boolean
  repeat?: boolean
}

/**
 * Shift is down to run in Deadwatch (its window says so: runShift), and is no part of a chord until it is let go, wherever
 * the keys go meanwhile. Regression (verify-fps-w3s-r1): Alt+1 while running was Alt+Shift+1, which loads layout 1: it
 * took Deadwatch off the stream and gave the keys to a terminal, not to chat.
 */
let shiftRuns = false
export const runShift = (): void => {
  shiftRuns = true
}

/** Whether Shift is held as part of the chord this press makes. Asked of every press, before any window sees it. */
export function chordShift(e: { code: string; shiftKey: boolean; repeat?: boolean }): boolean {
  if (!e.shiftKey || (e.code.startsWith('Shift') && !e.repeat)) shiftRuns = false
  return e.shiftKey && !shiftRuns
}

const ARROW_ZONE: Partial<Record<string, Zone>> = { ArrowLeft: 'left', ArrowRight: 'right' }
const ARROW_CUT: Partial<Record<string, 1 | -1>> = { ArrowUp: 1, ArrowDown: -1 }

/** The keys go into words of his: in the Say box, or in the line over his face. */
const saysHere = (s: GameState): boolean => s.desk.focus === 'chat' || s.senses.line.open !== null

/**
 * Text is being typed in the pane that has the keys: a terminal's prompt with letters in it, the Say box with a line
 * begun, or the open mail's reply begun.
 */
export function typingIn(s: GameState): boolean {
  const p = s.desk.focus
  if (p.startsWith('term:')) return (termOf(s, Number(p.slice(5)))?.prompt.at ?? 0) > 0
  if (saysHere(s)) return typedText() !== ''
  if (p !== 'inbox') return false
  const m = s.inbox.mail.find((x) => x.id === s.inbox.open)
  return m !== undefined && m.typed > 0 && (m.state === 'unread' || m.state === 'read')
}

/**
 * Option+Backspace deletes a word on a Mac, and Option+Delete the word after the caret (elsewhere that is Ctrl, which
 * the window keys never take). Where text is being typed they edit it (takeBack; after the caret is only the text
 * still to type, so Option+Delete edits nothing) and move no window (verify-keysplay-w3e-r3: Option+Backspace half way
 * through a prompt took the terminal off air).
 */
const editsText = (k: KeyPress, s: GameState): boolean =>
  !!k.alt && !k.ctrl && !k.meta && (k.code === 'Backspace' || k.code === 'Delete') && typingIn(s)

const IN_WORD = /[\p{L}\p{N}'’]/u

/** Where the word before `at` starts, as Option+Backspace finds it: back over the spaces and stops, then the word. */
export function wordStart(text: string, at: number): number {
  let i = Math.min(at, text.length)
  while (i > 0 && !IN_WORD.test(text[i - 1]!)) i--
  while (i > 0 && IN_WORD.test(text[i - 1]!)) i--
  return i
}

/**
 * Backspace takes back the last key, Option+Backspace the last word, of the text being typed in the focused pane: a
 * prompt's last typed letter (its stops came with the letter before them), a letter of the Say box's line, or a mashed
 * key's characters in a reply (verify-tidyui-w3f-r1: the typing models could take nothing back, so Option+Backspace deleted nothing, and in
 * the inbox Backspace archived the mail whose reply was half typed). Null when it is not that key or nothing is typed.
 */
export function takeBack(k: KeyPress, s: GameState): Action[] | null {
  if (k.code !== 'Backspace' || k.ctrl || k.meta || !typingIn(s)) return null
  const word = !!k.alt
  const p = s.desk.focus
  if (p.startsWith('term:')) {
    const term = Number(p.slice(5))
    const { text, at } = termOf(s, term)!.prompt
    const keyed = keyedChars(text)
    let to = at - 1
    while (to > 0 && !keyed[to]) to--
    return [{ type: 'agents/back', term, to: word ? wordStart(text, at) : Math.max(0, to) }]
  }
  if (saysHere(s)) {
    const line = typedText()
    cutTyped(word ? wordStart(line, line.length) : line.length - 1)
    return typing()
  }
  const m = s.inbox.mail.find((x) => x.id === s.inbox.open)!
  const reply = replyOf(MAIL_BY_ID[m.def]!) ?? ''
  return [{ type: 'inbox/back', to: word ? wordStart(reply, m.typed) : Math.max(0, m.typed - INBOX.mashChars) }]
}

/** The window keys and the face keys, as actions. Null when the key is none of them. */
export function shellKey(k: KeyPress, s: GameState): Action[] | null {
  if (k.ctrl || k.meta) return null
  const d = s.desk
  if (!k.alt) {
    if (k.code === 'Tab') return [{ type: 'desk/cycle', dir: k.shift ? -1 : 1 }]
    // (stream.md 8) = grins and - rages, from any window: a tap holds the face for SENSES.emoteSec. With Shift they
    // are + and _ for whatever is being typed, and in a game nothing is.
    const game = handsOnGame(s)
    if (k.code === 'Equal' && (!k.shift || game)) return [{ type: 'stream/emote', expr: 'happy' }]
    if (k.code === 'Minus' && (!k.shift || game)) return [{ type: 'stream/emote', expr: 'frustrated' }]
    // (play-w3d defect 2) A playtest, Deadwatch or Gacha Gamblor holds every key, so the Say box is out of reach: T is
    // the mouth there. Anywhere else T is a letter for the pane.
    // A sponsor's line that waits is what he says there, once nobody asks him anything.
    if (!game) return null
    // T takes one of the three. With the mouse locked in the gun a stranger had wanted another (2026-12-29).
    const digit = /^(?:Digit|Numpad)([1-3])$/.exec(k.code)?.[1]
    if (digit && !k.shift && tDoes(s) === 'answer') {
      const say = answerWith(s, Number(digit) - 1)
      return say ? (k.repeat ? [] : [say]) : null
    }
    if (k.code !== 'KeyT') return null
    // Held down it has said it once.
    if (k.repeat) return []
    const does = tDoes(s)
    if (does === 'line') return openTheLine()
    if (does === 'name') return sayTheName(s, true)
    return does === 'late' ? saysLate() : [does === 'ad' ? { type: 'inbox/adRead', aloud: true } : { type: 'stream/callout' }]
  }
  const digit = /^(?:Digit|Numpad)(\d)$/.exec(k.code)?.[1]
  if (digit !== undefined) {
    const n = Number(digit)
    if (k.shift) return n >= 1 && n <= 4 ? [{ type: 'desk/layout', slot: (n - 1) as LayoutSlot }] : []
    const pane = paneOfKey(n, d)
    if (!pane) return [] // not on this desk yet: the Roblox window before the first build, a terminal not opened
    if (isGame(pane)) return [{ type: 'desk/show', pane }]
    if (pane === 'inbox' && letterOpen(d)) return [{ type: 'desk/focus', pane: beforeMail(d) }]
    return [{ type: 'desk/focus', pane }, ...(pane === 'inbox' ? openWaiting(s) : [])]
  }
  // (play-w3d defect 10) The guest's email, accepted or turned down from any window, a playtest's included: there
  // every bare key is the build's, and the email's 60 s ran out unseen. Null when none waits: the key is not ours.
  if ((k.code === 'KeyY' || k.code === 'KeyN') && !k.shift) {
    // On a day without a guest Alt+Y says what stands ready to be said to whoever else has come.
    const here = askedNow(s)
    return here && k.code === 'KeyY' ? [{ type: 'happening/answer', id: here.id, option: readyOf(here) }] : answerInvite(s, k.code === 'KeyY')
  }
  // A typed shout-out from any window. With no rainbow name in chat it says so (play-first10) and changes nothing.
  if (k.code === 'KeyS' && !k.shift) return shoutOut(s)
  // What is on trial on him, kept.
  if (k.code === 'KeyB' && !k.shift) return s.stuff.trial ? [{ type: 'stuff/buy' }] : []
  // The terminals' switches, from any window: each button wears its letter while Alt is held (terminal/parts.tsx).
  if (s.agents.terminals.length > 0 && !k.shift && !afterwards(s)) {
    if (k.code === 'KeyF') return [{ type: 'agents/fast', on: !s.agents.fast }]
    if (k.code === 'KeyP') return s.agents.paused || s.agents.terminals.some((t) => t.job) ? [{ type: 'agents/pause', paused: !s.agents.paused }] : []
    if (k.code === 'KeyC') return anotherTerminal(s)
    if (k.code === 'KeyT') {
      if (s.agents.everSent) flipTypingMode() // the run's first prompt takes any key
      return []
    }
  }
  const inHand = d.focus !== 'chat' ? d.focus : null // chat has a place of its own and never goes on the stream
  // (play-w3d) Alt+Enter fills the stream with what has the keys and never empties it.
  if (k.code === 'Enter' || k.code === 'NumpadEnter') return inHand ? [{ type: 'desk/air', pane: inHand, zone: 'fill' }] : []
  // (verify-keysplay-w3e-r2) Off the stream is Alt+Backspace, in one press from all of it or a half, unless it edits text
  // being typed there (editsText). Alt+M puts away too, the letter included.
  if (editsText(k, s)) return null
  if (k.code === 'KeyM' && !k.shift && letterOpen(d)) return [{ type: 'desk/focus', pane: beforeMail(d) }]
  if (k.code === 'Backspace' || (k.code === 'KeyM' && !k.shift))
    return inHand && shownOn(d).includes(inHand) ? [{ type: 'desk/air', pane: inHand, zone: 'off' }] : []
  const zone = ARROW_ZONE[k.code]
  if (zone) return inHand ? [{ type: 'desk/air', pane: inHand, zone }] : []
  const by = ARROW_CUT[k.code]
  if (by) return inHand ? [{ type: 'desk/cut', pane: inHand, by }] : []
  return null
}

// ---------- day 1's lessons ----------

/** The two games of the first lesson, by the keys on their pictures. */
export const LESSON_GAMES = ['deadwatch', 'gacha'] as const

/**
 * Without a microphone the line offered for a name writes itself in the lesson, whichever key is pressed, and Enter says all of it.
 */
function offerKey(k: KeyPress, s: GameState): Action[] | null {
  if (s.senses.config.mic !== 'off' || k.key === '=' || k.key === '-') return null
  if (k.key === 'Enter') return k.repeat ? [] : sayOffered(s)
  if ([...k.key].length !== 1) return null
  // A key still down from the game writes nothing.
  if (!k.repeat) writeOffered()
  return typing()
}

/**
 * What a key means to the lesson that is speaking: 1 and 2 put a game on, Enter has read what the faces are for, and
 * without a microphone any key writes the next letter of the name's line and Enter says it. Null when it means nothing there.
 */
export function lessonKey(k: KeyPress, s: GameState): Action[] | null {
  if (k.alt || k.ctrl || k.meta) return null
  const enter = k.key === 'Enter'
  switch (lessonOf(s)) {
    case 'game': {
      const pane = shownOn(s.desk).some(isGamePane) || typedText() !== '' ? undefined : LESSON_GAMES[Number(k.key) - 1]
      return pane ? [{ type: 'desk/show', pane }] : null
    }
    case 'face':
      return enter && s.intro.face.step === 'told' && typedText() === '' ? [{ type: 'intro/read' }] : null
    case 'superchat':
    case 'subscriber':
      return offerKey(k, s)
    case null:
      return null
  }
}

// ---------- Publish ----------

/**
 * P is Publish in the Roblox window once every point is in (windows/roblox/publishing.ts asks first). Null when it is not
 * this key: P is no other key there, and while a playtest runs every key is the build's.
 */
export function publishKey(k: KeyPress, s: GameState): Action[] | null {
  if (k.code !== 'KeyP' || k.shift || k.alt || k.ctrl || k.meta) return null
  if (afterwards(s) || s.desk.focus !== 'roblox' || s.build.playtest || s.build.points < TOTAL_POINTS) return null
  if (!k.repeat) pressPublish()
  return []
}

/** What presses the two buttons of the show that follows. */
const PRESSES: ReadonlySet<string> = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyP'])

// ---------- a new build's title ----------

/** So long a title has been up before a key is for it: until then it is for what was there. */
const TITLE_HEARS_SEC = 0.8

/** The new build, on the whole stream and played, from its title. */
export const playTitle = (): Action[] => [{ type: 'desk/show', pane: 'roblox' }, { type: 'build/playtest' }]

/**
 * While a title has the stream Enter plays the game, and at the first of them, which says PRESS ANY KEY, any key does. Null
 * when it is not for the title: words he is writing and the letter he is reading keep their keys.
 */
function titleKey(k: KeyPress, s: GameState): Action[] | null {
  const up = titleUp(s)
  if (!up || k.alt || k.ctrl || k.meta || s.clock.sec - up.at < TITLE_HEARS_SEC || typingIn(s) || s.desk.focus === 'inbox') return null
  if (k.key !== 'Enter' && TIERS[up.tier]!.build !== 'trailWest') return null
  return k.repeat ? [] : playTitle()
}

/**
 * Whoever has the keys at a crashed Claude shouts at him, and the words come out of his mouth: a stranger's whole sentence had gone nowhere (2026-12-29). Not at
 * once, for he may still be typing what he was at.
 */
const CRASH_SEEN_SEC = 1.2
function atTheCrash(k: KeyPress, s: GameState): Action[] | null {
  const scene = s.desk.focus.startsWith('term:') ? termOf(s, Number(s.desk.focus.slice(5)))?.scene : null
  if (scene?.kind !== 'crash' || AGENTS.sceneSec - scene.left < CRASH_SEEN_SEC || k.repeat || [...k.key].length !== 1) return null
  return [{ type: 'desk/focus', pane: 'chat' }, ...(sayKey(k.key, s) ?? [])]
}

// ---------- letters for the focused pane ----------

/** A body's key handler: true when it used the key. */
export type PaneKeyHandler = (k: KeyPress) => boolean
const paneHandlers = new Map<PaneId, PaneKeyHandler>()

/**
 * Letters, Enter and the rest of the bare keys go to `pane`'s handler while it has focus and this is mounted. A
 * terminal's body types its prompt with it; chat's body answers asks with it before the Say box takes the letters.
 */
export function usePaneKeys(pane: PaneId, handler: PaneKeyHandler): void {
  const ref = useRef(handler)
  ref.current = handler
  useEffect(() => {
    const h: PaneKeyHandler = (k) => ref.current(k)
    paneHandlers.set(pane, h)
    return () => {
      if (paneHandlers.get(pane) === h) paneHandlers.delete(pane)
    }
  }, [pane])
}

/**
 * What a key does on the live screen, as actions to send. Null when the key is not the stream's (the browser keeps
 * it); an empty list when it was used and sends nothing. Held keys never repeat an action.
 */
export function liveKey(k: KeyPress, s: GameState): Action[] | null {
  if (s.senses.line.open !== null && !s.clock.paused) {
    const own = lineKey(k, s)
    if (own) return own
    if (k.code === 'Backspace') return takeBack(k, s) ?? []
  }
  if (k.code === 'Escape' && s.build.launch && !s.clock.paused && mayLeave()) return k.repeat ? [] : [{ type: 'clock/endStream' }]
  if (k.code === 'Escape') return k.repeat ? [] : [{ type: 'clock/pause', paused: !s.clock.paused }]
  // The gear check opens from any window and from the pause card, and the same key puts it away.
  if (k.code === 'KeyG' && k.alt && !k.shift && !k.ctrl && !k.meta) return k.repeat ? [] : gearOpen() ? closeGear() : openGear(s)
  if (s.clock.paused) return null
  // His game comes out: he has his face and the button that is there, and nothing else does anything.
  if (s.build.launch) {
    if (PRESSES.has(k.code) && !k.alt && !k.ctrl && !k.meta) return k.repeat ? [] : [{ type: 'build/press' }]
    return shellKey(k, s)?.filter((a) => a.type === 'stream/emote') ?? null
  }
  // It came up under his fingers: what they were at is no answer to it.
  if (lessonDeaf(s) && !k.alt && !k.ctrl && !k.meta) return []
  const lesson = lessonKey(k, s)
  if (lesson) return lesson
  const shell = shellKey(k, s)
  if (shell) return k.repeat ? [] : shell
  const pub = publishKey(k, s) ?? titleKey(k, s)
  if (pub) return pub
  const edit = editsText(k, s)
  if (!edit && (k.alt || k.ctrl || k.meta)) return null
  const shout = atTheCrash(k, s)
  if (shout) return shout
  if (paneHandlers.get(s.desk.focus)?.(k)) return []
  const back = takeBack(k, s)
  if (back || edit) return back ?? []
  // A held letter repeats, as in any box: "NOOOOO".
  // The line that stands ready for a name is said by Enter alone; what he types is his own, and theirs (say.ts typesTo).
  if (s.desk.focus === 'chat' && !(k.repeat && k.key === 'Enter')) return k.key === 'Enter' && typedText() === '' && offered(s) ? sayOffered(s) : sayKey(k.key, s)
  return null
}

/** A real text field (none on the desk yet): its keys are its own. */
const editable = (t: EventTarget | null): boolean =>
  t instanceof HTMLElement && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))

/**
 * Alt+Shift+M mutes and unmutes every sound, on every screen. A bare M is a letter, and Alt+M puts away. Its Shift
 * counts even while it is held to run in Deadwatch: silence by mistake is a press to undo, a game off the stream is not.
 */
export const isMuteKey = (k: KeyPress): boolean => k.code === 'KeyM' && !!k.alt && !!k.shift && !k.ctrl && !k.meta

/**
 * Route the live stream's keys, and the mute key on every screen. Returns the uninstall. A key is the stream's only if
 * it went down while the stream was live: the phase is read in the capture phase, before any screen has acted on the
 * key, so the Enter that goes live is not also the focused terminal's Enter (verify-project-w2-r1), whichever
 * listener the page added first.
 */
export function installKeys(): () => void {
  // The sound starts with the player's first press or click: installed here because every screen routes keys.
  installAudio()
  const pressedLive = new WeakSet<Event>()
  let touchedAt = -Infinity
  /** Your face is awake while your hands are (senses asleepAfterSec): said once a second, whatever they touch. */
  const touch = (): void => {
    const s = getState()
    if (s.clock.phase !== 'live' || s.clock.paused || performance.now() - touchedAt < 1000) return
    touchedAt = performance.now()
    act({ type: 'stream/touched' })
  }
  const onPress = (e: KeyboardEvent): void => {
    chordShift(e)
    touch()
    const s = getState()
    if (s.clock.phase !== 'live') return
    const word = s.clock.paused ? null : goesOn({ key: e.key, alt: e.altKey, ctrl: e.ctrlKey, meta: e.metaKey, repeat: e.repeat }, s)
    if (!word) return void pressedLive.add(e)
    e.preventDefault()
    e.stopImmediatePropagation()
    word.forEach(act)
  }
  const onPointer = (): void => {
    touch()
    noWord()
  }
  const onKey = (e: KeyboardEvent): void => {
    if (editable(e.target)) return
    if (isMuteKey({ code: e.code, key: e.key, alt: e.altKey, shift: e.shiftKey, ctrl: e.ctrlKey, meta: e.metaKey })) {
      e.preventDefault()
      if (!e.repeat) toggleMute()
      return
    }
    const s = getState()
    if (!pressedLive.has(e) || s.clock.phase !== 'live') return
    const { code, key, altKey: alt, ctrlKey: ctrl, metaKey: meta, repeat } = e
    const out = liveKey({ code, key, alt, shift: chordShift(e), ctrl, meta, repeat }, s)
    if (out === null) return
    e.preventDefault()
    for (const a of out) act(a)
  }
  window.addEventListener('keydown', onPress, true)
  window.addEventListener('keyup', letUp, true)
  window.addEventListener('keydown', onKey)
  window.addEventListener('pointermove', touch, true)
  window.addEventListener('pointerdown', onPointer, true)
  return () => {
    window.removeEventListener('pointermove', touch, true)
    window.removeEventListener('pointerdown', onPointer, true)
    window.removeEventListener('keydown', onPress, true)
    window.removeEventListener('keyup', letUp, true)
    window.removeEventListener('keydown', onKey)
  }
}

// What each key does on the home laptop, as a pure function of the state, so the whole key map is unit-tested.
// HomeScreen runs the answer. One router for every key: a decision card that is up owns the digits; the answer keys
// (Y and N, or 1 and 2 typing the words) answer whoever is asking; letters type into the focused pane. A card or a
// permission prompt takes its keys only once it is armed (juice ARM_MS), so a key meant for something else never
// answers it.
import type { Agent, GameState, HomeTab } from '../../../sim/types'
import type { InputMode } from '../../typing/model'
import { armed, cardUp, holdKeys, liveResult } from './juice'
import type { Juice, Pick as CardPick } from './juice'
import { focusedAgent, permissionTarget } from './model'

/** The one key that closes whatever tab is open and brings the terminals back. Letters type and digits choose. */
export const BACK_KEY = 'Backspace'

const TAB_ORDER: readonly HomeTab[] = ['agents', 'research', 'cloud', 'feed']
/** The tab one step to the right (dir 1) or left (dir -1) of `tab`, wrapping round. */
export function nextTab(tab: HomeTab, dir: 1 | -1): HomeTab {
  return TAB_ORDER[(TAB_ORDER.indexOf(tab) + dir + TAB_ORDER.length) % TAB_ORDER.length]!
}

/** The parts of a KeyboardEvent the home laptop reads. */
export type KeyPress = Pick<KeyboardEvent, 'key' | 'repeat' | 'shiftKey' | 'ctrlKey' | 'metaKey' | 'altKey'>

export type HomeKey =
  /** Not the home screen's key. */
  | { do: 'pass' }
  /** Used up with no effect (a held key, a card still arming); `deny` buzzes. */
  | { do: 'swallow'; deny?: boolean }
  /** A card's digit or a permission's answer key while it is still arming: it holds the keys off a little longer. */
  | { do: 'wait' }
  | { do: 'tab'; to: HomeTab }
  | { do: 'focus'; dir: 1 | -1 }
  /** Put the card off and move to the next pane. */
  | { do: 'later'; dir: 1 | -1 }
  | { do: 'reopen'; agent: Agent }
  | { do: 'decide'; agent: Agent; pick: CardPick }
  | { do: 'permission'; agent: Agent; allow: boolean; closeResult: boolean }
  | { do: 'closeResult' }
  | { do: 'send'; agent: Agent }
  /** A typed key. Held keys type nothing: holding is not mashing. */
  | { do: 'type'; agent: Agent; mash: boolean; closeResult: boolean }
  /** Type mode: Backspace takes away the wrong key marked on the focused prompt. */
  | { do: 'unmark'; agent: Agent }

const PASS: HomeKey = { do: 'pass' }
const SWALLOW: HomeKey = { do: 'swallow' }

/** A letter, space or punctuation with no modifier: mashing. (shell/keys isTypingKey, for a KeyPress.) */
function mashKey(e: KeyPress): boolean {
  return !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1 && !/[0-9]/.test(e.key)
}

/** How the keys are typing: the input mode, and in type mode whether a wrong key is marked on the focused prompt. */
export interface Typing {
  mode: InputMode
  marked: boolean
}
const MASHING: Typing = { mode: 'mash', marked: false }

export interface AnswerKeys {
  allow: string
  deny: string
}
/**
 * The keys that allow and deny a permission prompt. Mashing they are Y and N. (user, 2026-11-30: "type the words")
 * Typing the words every letter is the text's, so a letter that also answered would either answer when you meant to
 * type it or type when you meant to answer; there they are 1 and 2, as digits choose and never type.
 */
export const ANSWER_KEYS: Record<InputMode, AnswerKeys> = {
  mash: { allow: 'y', deny: 'n' },
  type: { allow: '1', deny: '2' },
}

/** True for the allow key, false for the deny key, null for any other key, in `mode`. */
function answerOf(key: string, mode: InputMode): boolean | null {
  const k = key.toLowerCase()
  return k === ANSWER_KEYS[mode].allow ? true : k === ANSWER_KEYS[mode].deny ? false : null
}

/** What the key `e` does on the home laptop right now. `now` is performance.now(), for the card's arming. */
export function homeKey(j: Juice, s: GameState, e: KeyPress, now: number, typing: Typing = MASHING): HomeKey {
  const open = s.player.homeTab
  const plain = !e.ctrlKey && !e.metaKey && !e.altKey
  if (e.key === BACK_KEY) {
    // (user, 2026-11-30: "type the words") Backspace after a typo takes the mark away, as it would in any editor.
    const a = typing.marked && open === 'agents' ? focusedAgent(s) : null
    if (a) return e.repeat ? SWALLOW : { do: 'unmark', agent: a }
    return open === 'agents' ? PASS : { do: 'tab', to: 'agents' }
  }
  // [ and ] step through the tabs, so the feed and the panels open without the mouse.
  if ((e.key === '[' || e.key === ']') && plain) return e.repeat ? SWALLOW : { do: 'tab', to: nextTab(open, e.key === ']' ? 1 : -1) }
  // Full-screen feed (user, 2026-11-27): the terminals are behind it, so no key reaches them.
  if (open === 'feed') return PASS
  const card = cardUp(j, s)
  // Tab is printed on the card's "decide later": with a card up it puts it off, then moves on as it always does.
  if (e.key === 'Tab') return { do: card ? 'later' : 'focus', dir: e.shiftKey ? -1 : 1 }
  const a = focusedAgent(s)
  if (!a) return PASS
  const digit = /^[0-9]$/.test(e.key) && plain ? Number(e.key) : -1
  // A card that is up owns every digit and 0, and takes none until it has been on screen a moment.
  if (card && digit >= 0) {
    if (!armed(j, s, now)) return { do: 'wait' }
    const option = card.card.options[digit - 1]
    if (e.repeat || (digit > 0 && !option)) return SWALLOW
    return { do: 'decide', agent: card.agent, pick: option ? { optionId: option.id } : 'punt' }
  }
  // The outcome of your last call is on screen: Enter puts it away, typing puts it away and types.
  const shown = liveResult(j, now)
  const closeResult = shown !== null && shown.agentId === a.id && a.status !== 'deciding' && !e.repeat
  // While any agent asks for permission, its answer keys answer it and never type. A card covers every pane's prompt,
  // and a prompt that just came up, or that you are typing past, waits to arm: a stray Y while mashing answers nothing.
  const allow = plain ? answerOf(e.key, typing.mode) : null
  const ask = allow !== null ? permissionTarget(s) : null
  if (allow !== null && ask && ask.asking > 0) {
    if (e.repeat || card) return SWALLOW
    if (!ask.agent) return { do: 'swallow', deny: true }
    if (!armed(j, s, now)) return { do: 'wait' }
    return { do: 'permission', agent: ask.agent, allow, closeResult }
  }
  if (e.key === 'Enter') {
    if (e.repeat) return SWALLOW
    if (closeResult) return { do: 'closeResult' }
    // Enter on a pane whose card you put off brings the card back; on any other pane it sends.
    return a.status === 'deciding' && !card ? { do: 'reopen', agent: a } : { do: 'send', agent: a }
  }
  if (mashKey(e)) return { do: 'type', agent: a, mash: !e.repeat, closeResult }
  return PASS
}

/** Run `homeKey` for a key pressed at `now`: a key too soon, or a typed letter, holds the answer keys off a while. */
export function pressHomeKey(j: Juice, s: GameState, e: KeyPress, now: number, typing: Typing = MASHING): HomeKey {
  const k = homeKey(j, s, e, now, typing)
  if (k.do === 'wait' || k.do === 'type') holdKeys(j, s, now, k.do === 'type')
  return k
}

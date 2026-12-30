// The mail as a hand works it: the open letter, the ones behind it, and the keys. The letter in the work row (Letter.tsx)
// and the inbox on the stream (body.tsx) share it. Every rule is the sim's: opening, writing a reply and choosing are
// actions. Up and Down go through the letters, letters write the reply, Enter does what the dark button says, and
// Backspace archives until a reply is begun; from then on it takes letters of it back (keys.ts takeBack).
import { useEffect, useRef, useState } from 'react'
import { beforeMail, isGamePane, letterOpen } from '../../../sim/systems/desk'
import { INBOX, replyOf } from '../../../sim/systems/inbox'
import type { Mail } from '../../../sim/systems/inbox/types'
import type { GameState } from '../../../sim/types'
import { usePaneKeys } from '../../keys'
import type { KeyPress } from '../../keys'
import { act, useGame } from '../../store'
import { askDecline, clearDecline, declineAsked, useDeclineAsk } from './decline'
import { archiveChoice, defOf, enterChoice } from './mailText'
import { waitingList } from './open'

/** The letter to show: the open one while it waits for an answer, else the top one. */
const openOf = (s: GameState, list: Mail[]): Mail | null => list.find((m) => m.id === s.inbox.open) ?? list[0] ?? null

/** The letters behind the open one, in the order Down brings them. */
const behind = (list: Mail[], open: Mail | null): Mail[] => {
  const at = list.findIndex((m) => m.id === open?.id)
  return [...list.slice(at + 1), ...list.slice(0, Math.max(0, at))]
}

/** What a hand can do with the open letter. */
interface Hand {
  step(by: 1 | -1): void
  take(choice: number): void
  close(): void
}

/** The inbox's keys while it has focus, `open` being the letter it shows: true when it used the key. */
export function inboxKey(k: KeyPress, s: GameState, open: Mail | null, hand: Hand): boolean {
  if (k.key === 'ArrowDown') return hand.step(1), true
  if (k.key === 'ArrowUp') return hand.step(-1), true
  if (!open) return k.key === 'Enter' && !k.repeat ? (hand.close(), true) : false
  const d = defOf(open)
  if (k.key === 'Enter') {
    if (!k.repeat) hand.take(enterChoice(d))
    return true
  }
  if (k.key === 'Backspace') {
    if (open.typed > 0) return false
    if (k.repeat) return true
    // A guest's invite asks once: the second Backspace says Not now (decline.ts).
    if (d.kind === 'invite' && !declineAsked(s, open.id)) return askDecline(s, open.id), true
    clearDecline()
    if (archiveChoice(d) >= 0) hand.take(archiveChoice(d))
    return true
  }
  if (!k.repeat && /^[\p{L} ]$/u.test(k.key) && replyOf(d) !== undefined) {
    act({ type: 'inbox/type', keys: 1 })
    return true
  }
  return false
}

/** A letter that has just been dealt with, on its way off the desk: archived it drops, answered or cashed it flies. */
export interface Gone {
  m: Mail
  how: 'archive' | 'answer'
}

/** The last letter has just been answered: one more Enter was meant for the mail, and started a playtest nobody wanted (a newcomer, 2026-12-29, twice). */
let gaveBack = -Infinity
export const mailJustDone = (): boolean => performance.now() - gaveBack < 1200

/**
 * The next letter has only just come up: a press this soon was meant for the one before. Some letters take two Enters and some one, and a stranger's second
 * Enter accepted an invitation she had not read (2026-12-29).
 */
const FRESH_MS = 600

export function useInbox() {
  const s = useGame()
  useDeclineAsk()
  const list = waitingList(s)
  const open = openOf(s, list)
  const next = behind(list, open)
  const [gone, setGone] = useState<Gone | null>(null)
  // What is shown is what the sim has open: its keys write there.
  useEffect(() => {
    if (open && open.id !== s.inbox.open) act({ type: 'inbox/open', id: open.id })
  })
  const now = useRef({ open, next }), cameUp = useRef(-FRESH_MS)
  now.current = { open, next }
  const show = (m: Mail | undefined): void => {
    if (m) act({ type: 'inbox/open', id: m.id })
  }
  const hand: Hand = {
    step: (by) => show(by > 0 ? now.current.next[0] : now.current.next.at(-1)),
    /** Take a choice, and the next letter comes up. A reply not written yet is written out first. */
    take(choice) {
      const m = now.current.open
      const c = m && defOf(m).choices[choice]
      if (!m || !c || performance.now() - cameUp.current < FRESH_MS) return
      const left = c.verb === 'respond' ? (c.reply ?? '').length - m.typed : 0
      if (left > 0) return act({ type: 'inbox/type', keys: Math.ceil(left / INBOX.mashChars) })
      const was = { ...m }
      const after = now.current.next[0]
      act({ type: 'inbox/choose', id: m.id, choice })
      setGone({ m: was, how: c.verb === 'archive' ? 'archive' : 'answer' })
      cameUp.current = performance.now()
      show(after)
      // Nothing left to open: whoever lent it the keys has them back, and the letter's place in the row goes to the others. An empty inbox had stood there as the
      // largest thing on the desk (a newcomer, 2026-12-29).
      if (after) return
      gaveBack = performance.now()
      if (letterOpen(s.desk) || isGamePane(beforeMail(s.desk))) act({ type: 'desk/focus', pane: beforeMail(s.desk) })
    },
    close: () => act({ type: 'desk/focus', pane: beforeMail(s.desk) }),
  }
  usePaneKeys('inbox', (k: KeyPress) => inboxKey(k, s, now.current.open, hand))
  return { s, open, next, gone, forget: () => setGone(null), take: hand.take, show }
}


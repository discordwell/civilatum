// A hand on a terminal's keys: the prompt it types, the wrong key struck through before the letter it missed, and the last
// keys of a steer that landed. A terminal has it on the stream (body.tsx) and as a card in the work row (card.tsx).
import { useEffect, useRef, useState } from 'react'
import { pressKey } from '../../../../ui/typing/model'
import { termOf } from '../../../sim/systems/agents'
import type { PromptLine } from '../../../sim/systems/agents/types'
import type { TermId } from '../../../sim/systems/desk/types'
import { usePaneKeys } from '../../keys'
import { act, getState } from '../../store'
import { useTypingMode } from './typing'
import { steerTail, terminalKey } from './view'
import type { SteerTail, TypingMode } from './view'

/** A wrong key in type mode, struck through before the letter it missed until a right key or Backspace. */
export interface Mark {
  text: string
  at: number
  key: string
  n: number
}

export interface Typist {
  mode: TypingMode
  mark: Mark | null
  late: boolean // keys meant for a steer that landed were just dropped
}

export const markOn = (m: Mark | null, p: PromptLine): Mark | null => (m && m.text === p.text && m.at === p.at ? m : null)

export function useTypist(pane: TermId): Typist {
  const id = Number(pane.slice(5))
  const chosen = useTypingMode()
  // The run's first prompt takes any key: whoever types a wish of his own sees the sentence appear, and nothing in red.
  const mode = getState().agents.everSent ? chosen : 'mash'
  const [mark, setMark] = useState<Mark | null>(null)
  const tail = useRef<SteerTail | null>(null)
  const [late, setLate] = useState(false)
  useEffect(() => {
    if (!late) return
    const id = setTimeout(() => setLate(false), 2000)
    return () => clearTimeout(id)
  }, [late])
  usePaneKeys(pane, (k) => {
    if (k.key === 'Backspace') {
      // A struck wrong key goes first; then Backspace takes back the last letter, Option+Backspace the word (keys.ts
      // takeBack).
      const t = termOf(getState(), id)
      const struck = t !== undefined && markOn(mark, t.prompt) !== null
      setMark(null)
      return struck && !k.alt
    }
    const now = getState()
    const out = terminalKey(k, now, id, mode)
    if (!out) return false
    const t = termOf(now, id)!
    const after = steerTail(tail.current, t, k, out, performance.now())
    tail.current = after.tail
    setLate(after.drop)
    if (after.drop) return true
    const typed = out[0]?.type === 'agents/key'
    if (typed) {
      const r = pressKey(t.prompt.text, t.prompt.at, k.key)
      setMark(r.kind === 'wrong' ? { text: t.prompt.text, at: t.prompt.at, key: k.key, n: (mark?.n ?? 0) + 1 } : null)
    }
    for (const a of out) act(a)
    return true
  })
  return { mode, mark, late }
}

// The player's typing mode, a preference of this browser (localStorage `streamer/typing`): type the suggested prompt
// letter by letter, as Civilatum's type mode does, or mash any keys into it. Both reach the sim as actions
// (agents/key, agents/mash), so a script plays either way. `?typing=type` picks one for a page; a dev page never saves.
// Any keys is how it begins: two newcomers of two mashed at their second prompt, as the first had taught them, and thought the
// card was broken (2026-12-29).
import { useSyncExternalStore } from 'react'
import { isDevSession, query } from '../../url'
import type { TypingMode } from './view'

const KEY = 'streamer/typing'

const parse = (x: string | null | undefined): TypingMode | null => (x === 'type' || x === 'mash' ? x : null)

function read(): TypingMode {
  const asked = parse(query().get('typing'))
  if (asked) return asked
  if (typeof window === 'undefined') return 'type' // no page: tests and scripts
  try {
    return parse(localStorage.getItem(KEY)) ?? 'mash'
  } catch {
    return 'mash' // no storage: the default
  }
}

let mode: TypingMode | null = null
const subs = new Set<() => void>()

export const typingMode = (): TypingMode => (mode ??= read())

export function setTypingMode(m: TypingMode): void {
  mode = m
  if (!isDevSession())
    try {
      localStorage.setItem(KEY, m)
    } catch {
      // storage blocked or full: the choice lasts this session
    }
  for (const l of subs) l()
}

export const flipTypingMode = (): void => setTypingMode(typingMode() === 'type' ? 'mash' : 'type')

export function useTypingMode(): TypingMode {
  return useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    typingMode,
    typingMode,
  )
}

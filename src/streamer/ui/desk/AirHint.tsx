// On the frame's top edge, right of the LIVE tag's side: what Alt+Enter does to the window that has the keys, by its
// name, and the Alt+arrows that put it in half the stream (play-w3d: Alt+digit puts a game on stream but only focuses
// chat, a terminal or the inbox, and nothing on screen said how those go on air or come off). The words come from the
// key router itself, so they say what the key does, never a copy of the rule.
import { onAir } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { shellKey } from '../keys'
import { paneTitle } from '../panes'
import './airhint.css'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

/** What Alt+Enter would do now, in a few words, or null when it would do nothing. */
export function airWords(s: GameState): string | null {
  const a = shellKey({ code: 'Enter', key: 'Enter', alt: true }, s)?.[0]
  if (!a || a.type !== 'desk/air') return null
  const name = a.pane === 'facecam' ? 'your face' : paneTitle(a.pane, s).title
  if (a.zone === 'off') return `take ${name} off air`
  return (onAir(s.desk).panes[a.pane] ?? 0) > 0 ? `fill the stream with ${name}` : `put ${name} on air`
}

export function AirHint({ s }: { s: GameState }) {
  const words = s.clock.phase === 'live' ? airWords(s) : null
  if (!words) return null
  return (
    <span className="sm-air-hint" data-air-hint>
      <kbd className="sm-key">{`${ALT}↵`}</kbd>
      <span className="w">{words}</span>
      <kbd className="sm-key">{`${ALT}←→`}</kbd>
      <span>half</span>
    </span>
  )
}

// On the frame's top edge, right of the LIVE tag's side: what Alt+Enter does to the window that has the keys, by its
// name, Alt+Backspace's one press off air, and the Alt+arrows that put it in half the stream (play-w3d: Alt+digit puts
// a game on stream but only focuses chat, a terminal or the inbox, and nothing on screen said how those go on air or
// come off). The words come from the key router itself, so they say what the key does, never a copy of the rule.
import { onAir } from '../../sim/systems/desk'
import { applyDeskAction } from '../../sim/systems/desk/layout'
import type { GameState } from '../../sim/types'
import { shellKey } from '../keys'
import type { KeyPress } from '../keys'
import { paneTitle } from '../panes'
import './airhint.css'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

const altKey = (code: string): KeyPress => ({ code, key: code, alt: true })

/** What Alt+Enter would do now, in a few words, or null when it would do nothing. */
export function airWords(s: GameState): string | null {
  const a = shellKey(altKey('Enter'), s)?.[0]
  if (!a || a.type !== 'desk/air') return null
  const name = a.pane === 'facecam' ? 'your face' : paneTitle(a.pane, s).title
  if (a.zone === 'off') return `take ${name} off air`
  return (onAir(s.desk).panes[a.pane] ?? 0) > 0 ? `fill the stream with ${name}` : `put ${name} on air`
}

/**
 * Alt+Backspace's one press off air, offered where Alt+Enter would first fill: the focused window shows in part of the
 * stream (verify-keysplay-w3e-r2: from a half the words took two presses, fill and then off). Filling the frame,
 * Alt+Enter's own words say how it comes off.
 */
export function offKey(s: GameState): boolean {
  const a = shellKey(altKey('Backspace'), s)?.[0]
  const enter = shellKey(altKey('Enter'), s)?.[0]
  const shown = a?.type === 'desk/air' && (onAir(s.desk).panes[a.pane] ?? 0) > 0
  return shown && a.zone === 'off' && enter?.type === 'desk/air' && enter.zone !== 'off'
}

/**
 * The arrows that put the focused window in half the stream, or null when no half fits it (verify-keysplay-w3e-r1:
 * Inbox, Overlock and the Roblox window are too wide for the 6-column frame's left half, so ←→ only said "too small").
 * Each is tried on a copy of the desk, so the rule stays the desk's.
 */
export function halfArrows(s: GameState): '←→' | '↑↓' | null {
  const works = (code: string): boolean => {
    const a = shellKey(altKey(code), s)?.[0]
    return a?.type === 'desk/air' && applyDeskAction(structuredClone(s.desk), a) === null
  }
  return works('ArrowLeft') ? '←→' : works('ArrowUp') ? '↑↓' : null
}

export function AirHint({ s }: { s: GameState }) {
  const words = s.clock.phase === 'live' ? airWords(s) : null
  if (!words) return null
  const half = halfArrows(s)
  return (
    <span className="sm-air-hint" data-air-hint>
      <kbd className="sm-key">{`${ALT}↵`}</kbd>
      <span className="w">{words}</span>
      {offKey(s) && (
        <>
          <kbd className="sm-key">{`${ALT}⌫`}</kbd>
          <span className="off">off</span>
        </>
      )}
      {half && (
        <>
          <kbd className="sm-key">{`${ALT}${half}`}</kbd>
          <span>half</span>
        </>
      )}
    </span>
  )
}

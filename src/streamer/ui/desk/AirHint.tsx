// On the frame's top edge, right of the LIVE tag's side: what Alt+Enter does to the window that has the keys, by its
// name, Alt+Backspace's one press off air, and the Alt+arrows that put it in half the stream (play-w3d: Alt+digit puts
// a game on stream but only focuses chat, a terminal or the inbox, and nothing on screen said how those go on air or
// come off). The words come from the key router itself, so they say what the key does, never a copy of the rule.
import { useLayoutEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { onAir, rectPx } from '../../sim/systems/desk'
import { applyDeskAction } from '../../sim/systems/desk/layout'
import type { DeskAction, DeskState, PaneId, Source } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { shellKey, typingIn } from '../keys'
import type { KeyPress } from '../keys'
import { PANE_KEY, paneTitle } from '../panes'
import { faceBox, meets } from './geometry'
import './airhint.css'

const MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
const ALT = MAC ? '⌥' : 'Alt '

const altKey = (code: string): KeyPress => ({ code, key: code, alt: true })

/** The keys that move the window with the keys on or off stream now, the main one first, with what each does. */
export interface AirKey {
  key: '↵' | '⌫'
  words: string
}

/** Where every window is: what a key changes when it moves something (a raise alone changes nothing seen). */
const placesOf = (d: DeskState): string =>
  JSON.stringify([d.frame, d.windows.map((w) => [w.id, w.rect, w.minimized, w.active])])

/** The pane Alt+`code` would move on or off stream, or null when it moves nothing. Tried on a copy of the desk. */
function moves(s: GameState, code: string): PaneId | null {
  const a = shellKey(altKey(code), s)?.[0]
  if (!a || a.type !== 'desk/air') return null
  const desk = structuredClone(s.desk)
  return applyDeskAction(desk, a) === null && placesOf(desk) !== placesOf(s.desk) ? a.pane : null
}

/**
 * Alt+Enter's words when it would put the focused window on air or fill the stream with it, and Alt+Backspace's when
 * it is on air: "off" beside Alt+Enter's, or the whole "take X off air" once Alt+Enter has nothing left to do (play-w3d:
 * Alt+Enter fills and never empties, so a window filling the frame comes off with Alt+Backspace).
 */
export function airKeys(s: GameState): AirKey[] {
  const enter = moves(s, 'Enter')
  const off = moves(s, 'Backspace')
  const pane = enter ?? off
  if (!pane) return []
  const name = pane === 'facecam' ? 'your face' : paneTitle(pane, s).title
  const shown = (onAir(s.desk).panes[pane] ?? 0) > 0
  const out: AirKey[] = []
  if (enter) out.push({ key: '↵', words: shown ? `fill the stream with ${name}` : `put ${name} on air` })
  if (off && shown) out.push({ key: '⌫', words: enter ? 'off' : `take ${name} off air` })
  return out
}

/**
 * The arrows that put the focused window in half the stream, or null when no half fits it (verify-keysplay-w3e-r1:
 * Inbox, Deadwatch and the Roblox window are too wide for the 6-column frame's left half, so ←→ only said "too small").
 * Each is tried on a copy of the desk, so the rule stays the desk's.
 */
export function halfArrows(s: GameState): '←→' | '↑↓' | null {
  const works = (code: string): boolean => {
    const a = shellKey(altKey(code), s)?.[0]
    return a?.type === 'desk/air' && applyDeskAction(structuredClone(s.desk), a) === null
  }
  return works('ArrowLeft') ? '←→' : works('ArrowUp') ? '↑↓' : null
}

/** The game after Alt+`code`, its desk changed on a copy: the rest is the same objects, read only. */
function pressed(s: GameState, code: string): GameState {
  const desk = structuredClone(s.desk)
  for (const a of shellKey(altKey(code), s) ?? []) if (a.type.startsWith('desk/')) applyDeskAction(desk, a as DeskAction)
  return { ...s, desk }
}

/**
 * The Alt key that, pressed after `pane`'s own key, gives `source` at least `share` of the stream: the half the
 * frame's hint offers then (halfArrows), else filling the frame (verify-playfix-w3g-r1: a short deal's tag told a
 * Deadwatch player "Alt+3 then Alt+Left", and the 6-column frame's left half is too narrow for Deadwatch). Each press
 * is tried on a copy of the desk, so the rule stays the desk's.
 */
export function zoneToMeet(s: GameState, pane: PaneId, source: Source, share: number): '←' | '↑' | '↵' {
  const after = pressed(s, `Digit${PANE_KEY[pane]}`)
  const half = halfArrows(after)
  if (!half) return '↵'
  const arrow = half === '←→' ? '←' : '↑'
  const taken = onAir(pressed(after, arrow === '←' ? 'ArrowLeft' : 'ArrowUp').desk).share[source]
  return taken >= share ? arrow : '↵'
}

/** The hint's right inset in the frame's outline (airhint.css): 18 px. */
const RIGHT = 18

/** The room the LIVE tag keeps at the frame's top-left (airhint.css max-width), and the facecam's title bar. */
const LIVE_ROOM = 200
const CAM_BAR = 28

/**
 * Where the hint sits: on the frame's top edge at its right. Where the facecam lies under that spot (play3: the hint lay
 * over the facecam's title bar): left of the cam when its words fit there beside the LIVE tag, else just below the cam
 * inside the frame, else (a cam as tall as the frame) under the cam's title bar. `width` is the hint's own, as drawn.
 */
function placeOf(s: GameState, width: number): CSSProperties | undefined {
  const cam = faceBox(s.desk)
  if (!cam) return undefined
  const F = rectPx(s.desk.frame)
  // The frame's outline lies 4 px outside its cells; the hint's top 12 px above the outline (airhint.css).
  const outRight = F.x + F.width + 4
  const outTop = F.y - 4
  if (!meets(cam, { x: outRight - RIGHT - width, y: outTop - 12, width, height: 22 })) return undefined
  if (cam.x - 8 - (F.x - 4 + LIVE_ROOM) >= width) return { right: outRight - cam.x + 8 }
  const below = cam.y + cam.height + 6
  if (below + 22 <= F.y + F.height) return { top: below - outTop }
  return { top: cam.y + CAM_BAR + 4 - outTop }
}

export function AirHint({ s }: { s: GameState }) {
  const live = s.clock.phase === 'live'
  const keys = live ? airKeys(s) : []
  // While text is typed, Alt+Backspace edits it, so the off-air words go; the arrows still work and stay, named, when
  // nothing else is left to say (verify-tidyui-w3f-r1: a terminal filling the frame showed no hint at all mid-prompt).
  const lone = live && keys.length === 0 && typingIn(s)
  const half = keys.length > 0 || lone ? halfArrows(s) : null
  // The arrows give way when the words would not fit beside the LIVE tag (a four-column frame cut "fill the stream
  // with your face"): measured as drawn, for these words in this frame.
  const said = JSON.stringify([keys, half, lone && s.desk.focus, s.desk.frame.w])
  const [tight, setTight] = useState<string | null>(null)
  const [width, setWidth] = useState(0) // the hint's own width, its words whole, for where it goes (placeOf)
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    const cut = el && [el, ...el.querySelectorAll<HTMLElement>('.w')].some((x) => x.scrollWidth > x.clientWidth + 1)
    if (cut && half && tight !== said) setTight(said)
    if (el && Math.abs(el.scrollWidth - width) > 1) setWidth(el.scrollWidth)
  })
  const arrows = half !== null && tight !== said
  if (keys.length === 0 && !arrows) return null
  return (
    <span className="sm-air-hint" ref={ref} style={placeOf(s, width)} data-air-hint>
      {keys.map(({ key, words }) => (
        <span key={key} className="k">
          <kbd className="sm-key">{`${ALT}${key}`}</kbd>
          <span className={words === 'off' ? 'off' : 'w'}>{words}</span>
        </span>
      ))}
      {arrows && (
        <>
          <kbd className="sm-key">{`${ALT}${half}`}</kbd>
          <span className={lone ? 'w' : undefined}>
            {lone ? `${paneTitle(s.desk.focus, s).title} in half` : 'half'}
          </span>
        </>
      )}
    </span>
  )
}

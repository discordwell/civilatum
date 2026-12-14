// Private toasts draw over the top of chat, the stalest lines on the screen, at chat's width. With chat minimized,
// on air or in the frame they go to the top of the widest strip of desk beside the frame: never inside the frame,
// where viewers would see them (look.md section 9). Only a frame that leaves no strip wide enough takes them in.
import { useEffect } from 'react'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { onEvents } from '../store'
import { toast, toastFor, useToasts } from '../toasts'
import type { Box } from './geometry'

const WIDTH = 320
/** The narrowest a toast column may be: two cells. */
const MIN_WIDTH = 228
/** Below chat's title bar, clear of the stream title pinned at its top. */
const UNDER_BAR = 40
/** Clear of the frame's outline and glow, which sit in the gutter. */
const CLEAR = 12

const meets = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** Where the toasts' column goes: its left, top and width, and whether it had to go inside the frame. */
export function toastSpot(s: GameState): { x: number; y: number; width: number; inFrame: boolean } {
  const d = s.desk
  const chat = windowOf(d, 'chat')
  const frame = rectPx(d.frame)
  if (chat && !chat.minimized && chat.active === 'chat' && !meets(rectPx(chat.rect), frame)) {
    const b = rectPx(chat.rect)
    return { x: b.x + 8, y: b.y + UNDER_BAR, width: b.width - 16, inFrame: false }
  }
  const desk = rectPx({ c: 0, r: 0, w: 12, h: 8 })
  const right = desk.x + desk.width - (frame.x + frame.width + CLEAR)
  const left = frame.x - CLEAR - desk.x
  if (right >= MIN_WIDTH && right >= left) {
    const width = Math.min(WIDTH, right)
    return { x: desk.x + desk.width - width, y: desk.y, width, inFrame: false }
  }
  if (left >= MIN_WIDTH) return { x: desk.x, y: desk.y, width: Math.min(WIDTH, left), inFrame: false }
  const below = desk.y + desk.height - (frame.y + frame.height + CLEAR)
  if (below >= 120) {
    return { x: desk.x + desk.width - WIDTH, y: frame.y + frame.height + CLEAR, width: WIDTH, inFrame: false }
  }
  return { x: desk.x + desk.width - WIDTH, y: desk.y, width: WIDTH, inFrame: true }
}

export function Toasts({ s }: { s: GameState }) {
  const toasts = useToasts()
  // The shell's own events become toasts here; other parts call toast() themselves.
  useEffect(
    () =>
      onEvents((ev, st) => {
        const t = toastFor(ev, st)
        if (t) toast(t)
      }),
    [],
  )
  if (toasts.length === 0) return null
  const at = toastSpot(s)
  return (
    <div
      className="sm-toasts"
      style={{ left: at.x, top: at.y, width: at.width }}
      aria-live="polite"
      data-in-frame={at.inFrame || undefined}
    >
      {toasts.map((t) => (
        <div key={t.id} className={`sm-toast ${t.tone}`}>
          <i className="ic" />
          <b>{t.title}</b>
          {t.detail && <span>{t.detail}</span>}
        </div>
      ))}
    </div>
  )
}

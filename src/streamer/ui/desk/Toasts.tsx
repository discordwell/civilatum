// Private toasts draw over the top of chat, the stalest lines on the screen, at chat's width. With chat minimized,
// on air or in the frame they go to the top of the widest strip of desk beside the frame, or under it: never inside
// the frame, where viewers would see them (look.md section 9). A frame that leaves no room on the desk puts them over
// the top bar, in one row across the build and the layouts, clear of interest, money and the clock.
import { useEffect } from 'react'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { onEvents } from '../store'
import { toast, toastFor, useToasts } from '../toasts'
import type { Box } from './geometry'

const WIDTH = 320
/** The narrowest a toast column may be: two cells. */
const MIN_WIDTH = 228
/** Chat's title bar and the stream title pinned under it (TitleRow): toasts sit below both. */
export const UNDER_CHAT_TOP = 32 + 28 + 6
/** Clear of the frame's outline and glow, which sit in the gutter. */
const CLEAR = 12
/** The least room under the frame that takes two toasts. */
const MIN_BELOW = 120
/** Over the top bar: from the build's meter to the senses, which stay readable beside it (live.css). */
export const BAR_SPOT = { x: 614, y: 4, width: 640 }

const meets = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** Where the toasts go: over chat, in the strip of desk beside the frame or under it, or over the top bar. */
export type ToastAt = 'chat' | 'right' | 'left' | 'below' | 'bar'

export interface ToastSpot {
  at: ToastAt
  x: number
  y: number
  width: number
}

export function toastSpot(s: GameState): ToastSpot {
  const d = s.desk
  const chat = windowOf(d, 'chat')
  const frame = rectPx(d.frame)
  if (chat && !chat.minimized && chat.active === 'chat' && !meets(rectPx(chat.rect), frame)) {
    const b = rectPx(chat.rect)
    return { at: 'chat', x: b.x + 8, y: b.y + UNDER_CHAT_TOP, width: b.width - 16 }
  }
  const desk = rectPx({ c: 0, r: 0, w: 12, h: 8 })
  const right = desk.x + desk.width - (frame.x + frame.width + CLEAR)
  const left = frame.x - CLEAR - desk.x
  if (right >= MIN_WIDTH && right >= left) {
    const width = Math.min(WIDTH, right)
    return { at: 'right', x: desk.x + desk.width - width, y: desk.y, width }
  }
  if (left >= MIN_WIDTH) return { at: 'left', x: desk.x, y: desk.y, width: Math.min(WIDTH, left) }
  const below = desk.y + desk.height - (frame.y + frame.height + CLEAR)
  if (below >= MIN_BELOW) {
    return { at: 'below', x: desk.x + desk.width - WIDTH, y: frame.y + frame.height + CLEAR, width: WIDTH }
  }
  return { at: 'bar', ...BAR_SPOT }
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
  const spot = toastSpot(s)
  return (
    <div
      className={`sm-toasts${spot.at === 'bar' ? ' bar' : ''}`}
      style={{ left: spot.x, top: spot.y, width: spot.width }}
      aria-live="polite"
      data-toasts={spot.at}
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

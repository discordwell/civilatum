// Private toasts draw over the top of chat, the stalest lines on the screen, at chat's width. With chat minimized or
// on air they go to a top corner of the desk outside the frame: never inside it, where viewers would see them
// (look.md section 9).
import { useEffect } from 'react'
import { onAir, rectPx, windowOf } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { onEvents } from '../store'
import { toast, toastFor, useToasts } from '../toasts'
import type { Box } from './geometry'

const WIDTH = 320
/** Below chat's title bar, clear of the stream title pinned at its top. */
const UNDER_BAR = 40

const meets = (a: Box, b: Box): boolean => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/** Where the toasts' column goes: its left, top and width. */
export function toastSpot(s: GameState): { x: number; y: number; width: number } {
  const d = s.desk
  const chat = windowOf(d, 'chat')
  const frame = rectPx(d.frame)
  if (chat && !chat.minimized && chat.active === 'chat' && !(onAir(d).panes.chat ?? 0)) {
    const b = rectPx(chat.rect)
    return { x: b.x + 8, y: b.y + UNDER_BAR, width: b.width - 16 }
  }
  const desk = rectPx({ c: 0, r: 0, w: 12, h: 8 })
  const corners = [
    { x: desk.x + desk.width - WIDTH, y: desk.y },
    { x: desk.x, y: desk.y },
    { x: desk.x + desk.width - WIDTH, y: desk.y + desk.height - 140 },
    { x: desk.x, y: desk.y + desk.height - 140 },
  ]
  const free = corners.find((c) => !meets({ ...c, width: WIDTH, height: 140 }, frame)) ?? corners[0]!
  return { ...free, width: WIDTH }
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
    <div className="sm-toasts" style={{ left: at.x, top: at.y, width: at.width }} aria-live="polite">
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

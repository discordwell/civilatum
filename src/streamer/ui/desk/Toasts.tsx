// Private toasts draw over the top of chat, the stalest lines on the screen, at chat's width. With chat minimized,
// on air, in the frame or covered there by another window, they go to the top of the widest strip of desk beside the
// frame, or under it: never inside the frame, where viewers would see them (look.md section 9). A frame that leaves no
// room on the desk puts the newest one over the top bar, from just after money to just before the senses, so
// interest, money and the clock stay readable; an older one waits under it until the newest goes. The top bar's gear
// popover hangs over the desk's top right: toasts there drop below it rather than draw under it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStageScale } from '../../../ui/kit/Stage'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { GameState } from '../../sim/types'
import { onEvents } from '../store'
import { toast, toastFor, useToasts } from '../toasts'
import { meets } from './geometry'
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
/** The column's height with the most toasts it shows (MAX_TOASTS, two lines each). */
const COLUMN_H = 110
/** Below the gear popover. */
const POP_GAP = 8
/** Over the top bar: where it goes until the bar is measured (the build's meter to the senses at typical values). */
export const BAR_SPOT = { x: 614, y: 4, width: 620 }
/** Clear of the bar's cells on each side. */
const BAR_CLEAR = 12

/**
 * The stretch of the top bar a toast may cover: after money (and anything the bar puts beside it) and before the
 * senses, in stage pixels, measured from the bar as drawn, since its cells grow with their values.
 */
function useBarSpan(on: boolean, scale: number): { x: number; width: number } {
  const [span, setSpan] = useState({ x: BAR_SPOT.x, width: BAR_SPOT.width })
  const ref = useRef(span)
  useLayoutEffect(() => {
    if (!on) return
    const bar = document.querySelector('.sm-bar')
    const root = bar?.parentElement?.getBoundingClientRect()
    const money = bar?.querySelector('[data-cell="money"]')
    const senses = bar?.querySelector('[data-cell="senses"]')
    if (!root || !money || !senses) return
    const left = (money.getBoundingClientRect().right - root.left) / scale + BAR_CLEAR
    const right = (senses.getBoundingClientRect().left - root.left) / scale - BAR_CLEAR
    const next = { x: Math.round(left), width: Math.round(right - left) }
    if (next.x !== ref.current.x || next.width !== ref.current.width) setSpan((ref.current = next))
  })
  return span
}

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
    const column = { x: b.x + 8, y: b.y + UNDER_CHAT_TOP, width: b.width - 16 }
    // Over chat only where chat itself is drawn: the inbox opened over it had its subject covered
    // (verify-events-w3c-r2).
    const raised = d.windows.filter((w) => w !== chat && !w.minimized && w.z > chat.z)
    if (!raised.some((w) => meets(rectPx(w.rect), { ...column, height: COLUMN_H }))) return { at: 'chat', ...column }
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

/** The top bar's gear popover while it is open, in stage pixels: it draws over the desk with the bar (z 2000). */
function useGearPopover(scale: number): Box | null {
  const [pop, setPop] = useState<Box | null>(null)
  const ref = useRef(pop)
  useLayoutEffect(() => {
    const el = document.querySelector('.sm-gear-pop')
    const root = document.querySelector('.sm-bar')?.parentElement?.getBoundingClientRect()
    const r = el?.getBoundingClientRect()
    const next =
      r && root
        ? {
            x: Math.round((r.left - root.left) / scale),
            y: Math.round((r.top - root.top) / scale),
            width: Math.round(r.width / scale),
            height: Math.round(r.height / scale),
          }
        : null
    const was = ref.current
    const keys = ['x', 'y', 'width', 'height'] as const
    const same = was === next || (was && next && keys.every((k) => was[k] === next[k]))
    if (!same) setPop((ref.current = next))
  })
  return pop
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
  const spot = toastSpot(s)
  const bar = spot.at === 'bar'
  const scale = useStageScale()
  const span = useBarSpan(bar && toasts.length > 0, scale)
  const pop = useGearPopover(scale)
  if (toasts.length === 0) return null
  let at = bar ? { ...spot, ...span } : spot
  if (!bar && pop && meets({ ...at, height: COLUMN_H }, pop)) at = { ...at, y: pop.y + pop.height + POP_GAP }
  return (
    <div
      className={`sm-toasts${bar ? ' bar' : ''}`}
      style={{ left: at.x, top: at.y, width: at.width }}
      aria-live="polite"
      data-toasts={spot.at}
    >
      {(bar ? toasts.slice(-1) : toasts).map((t) => (
        <div key={t.id} className={`sm-toast ${t.tone}`}>
          <i className="ic" />
          <b>{t.title}</b>
          {t.detail && <span>{t.detail}</span>}
        </div>
      ))}
    </div>
  )
}

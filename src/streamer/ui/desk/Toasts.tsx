// Private toasts sit at the top of chat, under its pinned title, at chat's width, in chat's own flow: chat's log gives
// up its oldest lines while they show, so no line is half covered (play-w3d: at 1280x720 the toasts lay over the first
// chat lines, their halves showing between the cards). PaneToasts draws them there. With chat minimized, on air, in the
// frame or covered there by another window, they go to the top of a strip of desk beside the frame, or under it, where
// no window is, else further down or along such a strip where a column of them still fits clear of every window: never
// inside the frame, where viewers would see them (look.md section 9), and never over a window the player put in that
// strip. With no room in any strip they go in the open inbox's own flow, as in chat's, under its title bar
// (verify-polish-w3e-r3: the inbox opened over chat, as Alt+9 opens it, sent them over the top bar's Fast chip and the
// build's progress). With no inbox either, the newest one goes over the top bar, from just after the build's meter to
// just before the senses, so interest, money, the Fast chip, the build and the clock stay readable; an older one waits
// under it until the newest goes. The top bar's gear popover hangs over the desk's top right: toasts there drop below
// it rather than draw under it.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useStageScale } from '../../../ui/kit/Stage'
import { rectPx, windowOf } from '../../sim/systems/desk'
import type { DeskWindow } from '../../sim/systems/desk/types'
import type { GameState } from '../../sim/types'
import { onEvents } from '../store'
import { toast, toastFor, useToasts } from '../toasts'
import type { Toast } from '../toasts'
import { BAR_PX, PITCH, meets } from './geometry'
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
/** The column's height with the most toasts it shows (MAX_TOASTS, two lines each), at its usual width. */
const COLUMN_H = 110
/** A narrower column wraps its words onto more lines: taller in proportion. */
const reach = (width: number): number => Math.ceil((COLUMN_H * WIDTH) / Math.max(width, MIN_WIDTH))
/** Below the gear popover. */
const POP_GAP = 8
/** Over the top bar: where it goes until the bar is measured (the build's meter to the senses at typical values). */
export const BAR_SPOT = { x: 836, y: 4, width: 390 }
/** Clear of the bar's cells on each side. */
const BAR_CLEAR = 12

/**
 * The stretch of the top bar a toast may cover: after the build's meter and before the senses (the minimized windows'
 * strip and the layouts, whose clicks pass through it), in stage pixels, measured from the bar as drawn, since its
 * cells grow with their values. Where that is too narrow for a toast, from just after money.
 */
function useBarSpan(on: boolean, scale: number): { x: number; width: number } {
  const [span, setSpan] = useState({ x: BAR_SPOT.x, width: BAR_SPOT.width })
  const ref = useRef(span)
  useLayoutEffect(() => {
    if (!on) return
    const bar = document.querySelector('.sm-bar')
    const root = bar?.parentElement?.getBoundingClientRect()
    const money = bar?.querySelector('[data-cell="money"]')
    const build = bar?.querySelector('[data-cell="build"]')
    const senses = bar?.querySelector('[data-cell="senses"]')
    if (!root || !money || !senses) return
    const right = (senses.getBoundingClientRect().left - root.left) / scale - BAR_CLEAR
    const after = (el: Element): number => (el.getBoundingClientRect().right - root.left) / scale + BAR_CLEAR
    const left = build && right - after(build) >= MIN_WIDTH ? after(build) : after(money)
    const next = { x: Math.round(left), width: Math.round(right - left) }
    if (next.x !== ref.current.x || next.width !== ref.current.width) setSpan((ref.current = next))
  })
  return span
}

/**
 * Where the toasts go: in chat's flow, in the strip of desk beside the frame or under it, in the open inbox's flow, or
 * over the top bar.
 */
export type ToastAt = 'chat' | 'right' | 'left' | 'below' | 'inbox' | 'bar'

/** The panes whose own flow can hold the toasts. */
type FlowAt = Extract<ToastAt, 'chat' | 'inbox'>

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
  const shown = d.windows.filter((w) => !w.minimized)
  const clearOf = (spot: ToastSpot, windows: DeskWindow[]): boolean =>
    !windows.some((w) => meets(rectPx(w.rect), { ...spot, height: reach(spot.width) }))
  if (chat && !chat.minimized && chat.active === 'chat' && !meets(rectPx(chat.rect), frame)) {
    const b = rectPx(chat.rect)
    const column: ToastSpot = { at: 'chat', x: b.x + 8, y: b.y + UNDER_CHAT_TOP, width: b.width - 16 }
    // Over chat only where chat itself is drawn: the inbox opened over it had its subject covered
    // (verify-events-w3c-r2).
    if (clearOf(column, shown.filter((w) => w !== chat && w.z > chat.z))) return column
  }
  const desk = rectPx({ c: 0, r: 0, w: 12, h: 8 })
  const right = desk.x + desk.width - (frame.x + frame.width + CLEAR)
  const left = frame.x - CLEAR - desk.x
  const below = desk.y + desk.height - (frame.y + frame.height + CLEAR)
  const rightW = Math.min(WIDTH, right)
  const toRight: ToastSpot = { at: 'right', x: desk.x + desk.width - rightW, y: desk.y, width: rightW }
  const toLeft: ToastSpot = { at: 'left', x: desk.x, y: desk.y, width: Math.min(WIDTH, left) }
  const strips: ToastSpot[] = [
    // The wider strip first, the right one on a tie.
    ...(right >= left ? [toRight, toLeft] : [toLeft, toRight]).filter((t) => t.width >= MIN_WIDTH),
    ...(below >= MIN_BELOW
      ? [{ at: 'below' as const, x: desk.x + desk.width - WIDTH, y: frame.y + frame.height + CLEAR, width: WIDTH }]
      : []),
  ]
  // Only where no window is: the strip's corner holds whatever the player put there, and toasts drawn over it covered
  // an open mail's subject and chat's title bar (verify-polish-w3e-r2). Its top first, at its width, then at the
  // narrowest along the desk's edge; then a row lower in a side strip, or a column further left in the one under the
  // frame, wherever the column of toasts fits (verify-tidyui-w3f-r1: with terminals in the top of the strip right of
  // the frame and nothing under them, or two free columns beside them, they went over the top bar's layouts).
  const narrow = (t: ToastSpot): ToastSpot[] =>
    t.at === 'below' || t.width <= MIN_WIDTH ? [] : [{ ...t, x: t.at === 'right' ? t.x + t.width - MIN_WIDTH : t.x, width: MIN_WIDTH }]
  const lower = (t: ToastSpot): ToastSpot[] => {
    const out: ToastSpot[] = []
    if (t.at === 'below') for (let x = t.x - PITCH.x; x >= desk.x; x -= PITCH.x) out.push({ ...t, x })
    else for (let y = t.y + PITCH.y; y + reach(t.width) <= desk.y + desk.height; y += PITCH.y) out.push({ ...t, y })
    return out
  }
  const tops = [...strips, ...strips.flatMap(narrow)]
  const strip = [...tops, ...tops.flatMap(lower)].find((t) => clearOf(t, shown))
  if (strip) return strip
  // In the inbox's own flow, as in chat's, while it is off air with nothing drawn over its top (the facecam is drawn
  // over every window).
  const inbox = windowOf(d, 'inbox')
  if (inbox && !inbox.minimized && inbox.active === 'inbox' && !meets(rectPx(inbox.rect), frame)) {
    const b = rectPx(inbox.rect)
    const column: ToastSpot = { at: 'inbox', x: b.x + 8, y: b.y + BAR_PX + 6, width: b.width - 16 }
    const over = shown.filter((w) => w !== inbox && (w.z > inbox.z || w.tabs[0] === 'facecam'))
    if (clearOf(column, over)) return column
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

/**
 * The element a toast names, while it is drawn on the desk: the toast sits by it and not in the column (the publish
 * question at the Publish button, verify-teach-w3g-r2). With no such element, null, and the toast joins the column.
 */
const anchorOf = (t: Toast): HTMLElement | null =>
  t.near && typeof document !== 'undefined' ? document.querySelector<HTMLElement>(`.sm-desk ${t.near}`) : null

/** The toasts that go in the column: all but those drawn by their element. */
const inColumn = (list: readonly Toast[]): readonly Toast[] =>
  list.some((t) => t.near) ? list.filter((t) => !anchorOf(t)) : list

/** A near toast's width, and its gap above its element, in stage pixels. */
const NEAR_W = 300
const NEAR_GAP = 10

/**
 * A toast by the element it names: its foot just above the element, its left at the element's, kept on the desk. It
 * draws over whatever window holds the element, on stream when that window is, as the element itself is: it is a
 * question about that window's own button, the way a terminal's permission card is.
 */
function NearToast({ t }: { t: Toast }) {
  const ref = useRef<HTMLDivElement>(null)
  const [at, setAt] = useState<{ x: number; y: number } | null>(null)
  useLayoutEffect(() => {
    const el = anchorOf(t)
    const desk = ref.current?.closest<HTMLElement>('.sm-desk')
    if (!el || !desk) return
    const d = desk.getBoundingClientRect()
    const k = d.width / desk.offsetWidth || 1 // the Stage scales the board to the window
    const r = el.getBoundingClientRect()
    const x = Math.round(Math.max(CLEAR, Math.min((r.left - d.left) / k, desk.offsetWidth - CLEAR - NEAR_W)))
    const y = Math.round((r.top - d.top) / k - NEAR_GAP)
    if (at?.x !== x || at?.y !== y) setAt({ x, y })
  })
  return (
    <div
      ref={ref}
      className="sm-toasts near"
      style={at ? { left: at.x, top: at.y, width: NEAR_W } : { visibility: 'hidden' }}
      aria-live="polite"
      data-toasts="near"
    >
      <Cards list={[t]} />
    </div>
  )
}

/** The toasts' cards. */
function Cards({ list }: { list: readonly Toast[] }) {
  return (
    <>
      {list.map((t) => (
        <div key={t.id} className={`sm-toast ${t.tone}`}>
          <i className="ic" />
          <b>{t.title}</b>
          {t.detail && <span>{t.detail}</span>}
        </div>
      ))}
    </>
  )
}

/**
 * Inside chat's window between its pinned title and its body, or the inbox's under its title bar: the toasts while
 * their place is that pane.
 */
export function PaneToasts({ s, pane }: { s: GameState; pane: FlowAt }) {
  const toasts = inColumn(useToasts())
  if (toasts.length === 0 || toastSpot(s).at !== pane) return null
  return (
    <div className={`sm-toasts in-pane ${pane}`} aria-live="polite" data-toasts={pane}>
      <Cards list={toasts} />
    </div>
  )
}

export function Toasts({ s }: { s: GameState }) {
  const all = useToasts()
  const toasts = inColumn(all)
  const near = all.filter((t) => !toasts.includes(t))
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
  const nearby = near.map((t) => <NearToast key={t.id} t={t} />)
  // In chat's flow or the inbox's they are that pane's own (PaneToasts).
  if (toasts.length === 0 || spot.at === 'chat' || spot.at === 'inbox') return nearby.length > 0 ? <>{nearby}</> : null
  let at = bar ? { ...spot, ...span } : spot
  if (!bar && pop && meets({ ...at, height: reach(at.width) }, pop)) at = { ...at, y: pop.y + pop.height + POP_GAP }
  return (
    <>
      <div
        className={`sm-toasts${bar ? ' bar' : ''}`}
        style={{ left: at.x, top: at.y, width: at.width }}
        aria-live="polite"
        data-toasts={spot.at}
      >
        <Cards list={bar ? toasts.slice(-1) : toasts} />
      </div>
      {nearby}
    </>
  )
}

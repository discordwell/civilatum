// The desk's measures, for the browser window as it is: the stream is the biggest 16:9 box left once the work row and chat
// have their least. Three sizes are drawn (1280x720, 1440x900, 1920x1080) and every window between them is between them.
// This is the one place sizes are set: Root hands them to the style sheets as --t12 .. --t32, --sw, --sh and the rest.
import { useSyncExternalStore } from 'react'

export interface Grid {
  w: number // the window, or the least the desk is drawn for
  h: number
  scale: number // under 1 only in a window smaller than that
  bar: number
  pad: number
  gap: number
  x: number // the grid's left edge: pad, or more in a very wide window
  sw: number // the stream, 16:9
  sh: number
  rowTop: number // the work row
  row: number
  lines: number // how many lines of places the row has room for: one, but in a tall window
  chat: number // chat's width
  face: number // your face's height on the stream; FACE_BIG of the stream under a light
  t12: number
  t14: number
  t20: number
  t32: number
}

/** The smallest window the desk is drawn for at its real size. */
export const LEAST = { w: 1000, h: 600 }
/** The stream's corner marks stand out of it: the row keeps this clear, besides the gap. */
const MARKS = 6
const CHAT_SHARE = 0.24
const CHAT_MOST = 0.32
const FACE = 0.467
export const FACE_BIG = 0.78
/** A face's sticker is this wide for its height, and this much of it is head (the rest is air beside the shoulders). */
export const FACE_WIDE = 340 / 370
export const FACE_HEAD = 0.81
/** With something of his on the side of the stream there is no air there. */
export const FACE_LADEN = FACE_WIDE + 0.02
export const FACE_HATTED = 1.09

/** Drawn at 1280x720, 1440x900 and 1920x1080: 0.8, 1 and 1.2 of the middle one. */
type Three = [number, number, number]
function at(k: number, [a, b, c]: Three, least = 0): number {
  if (k >= 1.2) return (c * k) / 1.2
  return Math.max(least, k < 1 ? a + ((k - 0.8) / 0.2) * (b - a) : b + ((k - 1) / 0.2) * (c - b))
}

/** `full`: with no work row, the stream has its room too. */
export function gridFor(winW: number, winH: number, full = false): Grid {
  const scale = Math.min(1, winW / LEAST.w, winH / LEAST.h)
  const w = Math.round(winW / scale)
  const h = Math.round(winH / scale)
  const k = Math.min(w / 1440, h / 900)
  const px = (t: Three, least = 0): number => Math.round(at(k, t, least))
  const type = (t: Three, least: number): number => Math.round(2 * at(k, t, least)) / 2
  const bar = px([48, 56, 68])
  const pad = px([12, 16, 20])
  const gap = px([8, 8, 10])
  const rowLeast = px([134, 164, 194])
  const wide = w - 2 * pad - gap
  const tall = h - bar - gap - MARKS - rowLeast - pad
  const sw = Math.floor(Math.min(wide - Math.max(280, CHAT_SHARE * w), (tall * 16) / 9))
  const wideSh = Math.round((sw * 9) / 16)
  const sh = full ? h - bar - pad : wideSh
  const chat = Math.min(wide - sw, Math.max(Math.round(CHAT_MOST * w), Math.round(sw * 0.4)))
  const rowTop = bar + sh + gap + MARKS
  const row = h - rowTop - pad
  const t14 = type([13, 14, 17], 12.5)
  return {
    w,
    h,
    scale,
    bar,
    pad,
    gap,
    x: Math.round((w - sw - gap - chat) / 2),
    sw,
    sh,
    rowTop,
    row,
    lines: Math.max(1, Math.floor((row + gap) / (LOW * t14 + gap))),
    chat,
    face: Math.round(wideSh * FACE),
    t12: type([12, 12, 14], 12),
    t14,
    t20: type([18, 20, 25], 17),
    t32: type([28, 32, 40], 26),
  }
}

/** A row lower than this for its type has no room for two lines under a card's bar: its margins close up (row.css). */
const LOW = 12.6
export const lowRow = (g: Grid): boolean => g.row < LOW * g.t14

/** The measures as custom properties, for the style sheets. */
export const gridVars = (g: Grid): Record<string, string> => ({
  ...Object.fromEntries((['bar', 'pad', 'gap', 'x', 'sw', 'sh', 'rowTop', 'row', 'chat', 'face'] as const).map((k) => [`--${k}`, `${g[k]}px`])),
  ...typeVars(g),
})
export const typeVars = (g: Pick<Grid, 't12' | 't14' | 't20' | 't32'>): Record<string, string> =>
  Object.fromEntries((['t12', 't14', 't20', 't32'] as const).map((k) => [`--${k}`, `${g[k]}px`]))

let full = false
const measured = (): Grid => (typeof window === 'undefined' ? gridFor(1440, 900) : gridFor(window.innerWidth, window.innerHeight, full))
let now = measured()
const subs = new Set<() => void>()
function measure(): void {
  now = measured()
  for (const l of subs) l()
}
if (typeof window !== 'undefined') window.addEventListener('resize', measure)

/** The stream takes the work row's room as well: day 1, once its lessons have gone. */
export function fillDesk(on: boolean): void {
  if (full === on) return
  full = on
  measure()
}

/** The measures now. A component that draws by them uses useGrid. */
export const grid = (): Grid => now
export const useGrid = (): Grid =>
  useSyncExternalStore(
    (l) => {
      subs.add(l)
      return () => void subs.delete(l)
    },
    grid,
    grid,
  )

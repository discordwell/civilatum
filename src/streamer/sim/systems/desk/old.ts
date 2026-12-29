// A desk saved before 2026-12-27, when it was windows on a 12 by 8 grid with the stream a part of it, set out on today's:
// what viewers saw most of is on the stream, the rest is in the work row.
import { CUTS, deskProblems, isGamePane } from './layout'
import type { DeskState, PaneId } from './types'

interface Rect {
  c: number
  r: number
  w: number
  h: number
}
interface OldDesk {
  frame: Rect
  windows: { rect: Rect; tabs: PaneId[]; active: PaneId; z: number; minimized: boolean }[]
  focus: PaneId
}

export const isOldDesk = (d: unknown): d is OldDesk => typeof d === 'object' && d !== null && 'windows' in d && 'frame' in d

/** A half of the old stream this small was a corner of something else: it goes under the stream. */
const LEAST = 0.2

export function fromOldDesk(old: OldDesk): DeskState {
  const F = old.frame
  const shown = old.windows.filter((w) => !w.minimized && w.active !== 'chat').sort((a, b) => b.z - a.z)
  const cells = new Map<PaneId, { n: number; c: number }>()
  for (let r = F.r; r < F.r + F.h; r++)
    for (let c = F.c; c < F.c + F.w; c++) {
      const top = shown.find((w) => w.active !== 'facecam' && c >= w.rect.c && c < w.rect.c + w.rect.w && r >= w.rect.r && r < w.rect.r + w.rect.h)
      if (!top) continue
      const at = cells.get(top.active) ?? { n: 0, c: 0 }
      cells.set(top.active, { n: at.n + 1, c: at.c + c })
    }
  const on = [...cells]
    .map(([pane, { n, c }]) => ({ pane, n, x: c / n }))
    .filter((x) => x.n >= LEAST * F.w * F.h)
    .sort((a, b) => b.n - a.n)
    .slice(0, 2)
    .sort((a, b) => a.x - b.x)
  const share = on.length === 2 ? on[0]!.n / (on[0]!.n + on[1]!.n) : CUTS[1]
  const face = old.windows.find((w) => w.active === 'facecam')
  const d: DeskState = {
    panes: old.windows.flatMap((w) => w.tabs),
    air: on.map((x) => x.pane),
    cut: CUTS.reduce((a, b) => (Math.abs(b - share) < Math.abs(a - share) ? b : a)),
    faceFills: !!face && !face.minimized && face.rect.w * face.rect.h >= F.w * F.h,
    focus: old.focus,
    back: null,
    lent: null,
  }
  // A game had the keys off the stream, in a window of its own.
  if (deskProblems(d).length > 0) d.focus = d.air.find((p) => p !== 'facecam') ?? (d.panes.find((p) => p === 'term:1') || 'chat')
  if (d.faceFills && isGamePane(d.focus)) d.focus = 'chat'
  return d
}

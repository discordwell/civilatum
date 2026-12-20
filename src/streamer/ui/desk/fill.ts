// A layout names panes a run may not have yet: Show and build's game window before the first build, terminals 2 to 4.
// The desk skips them and leaves their cells empty (sim applyLayout): layout 3 on a new run went live with the frame's
// top five rows empty, chat asking "black screen??", and a 350 px band between the frame and chat
// (verify-desk-w3k-r1). The windows the layout did place grow into those cells, a window in the frame within the
// frame and one off it off it, by the desk/resize a drag of an edge sends, so the layout a player picks by click or key
// and the one a script picks through window.streamer.act are the same desk.
import { applyDeskAction, inGrid, panesOf } from '../../sim/systems/desk/layout'
import type { DeskAction, DeskLayout, DeskState, PresetSlot, Rect } from '../../sim/systems/desk/types'

type Side = 'up' | 'down' | 'left' | 'right'
/** Up first: a layout's skipped game window lies over the windows it placed under it. */
const SIDES: readonly Side[] = ['up', 'down', 'left', 'right']

/** The rect one row or column bigger on `side`, and that row or column. */
const STEP: Record<Side, (r: Rect) => [grown: Rect, strip: Rect]> = {
  up: (r) => [{ ...r, r: r.r - 1, h: r.h + 1 }, { ...r, r: r.r - 1, h: 1 }],
  down: (r) => [{ ...r, h: r.h + 1 }, { ...r, r: r.r + r.h, h: 1 }],
  left: (r) => [{ ...r, c: r.c - 1, w: r.w + 1 }, { ...r, c: r.c - 1, w: 1 }],
  right: (r) => [{ ...r, w: r.w + 1 }, { ...r, c: r.c + r.w, w: 1 }],
}

function cellsOf(r: Rect): string[] {
  const out: string[] = []
  for (let y = r.r; y < r.r + r.h; y++) for (let x = r.c; x < r.c + r.w; x++) out.push(`${x},${y}`)
  return out
}

const inside = (a: Rect, b: Rect): boolean => a.c >= b.c && a.r >= b.r && a.c + a.w <= b.c + b.w && a.r + a.h <= b.r + b.h
const apart = (a: Rect, b: Rect): boolean => a.c + a.w <= b.c || b.c + b.w <= a.c || a.r + a.h <= b.r || b.r + b.h <= a.r

/**
 * The desk/resize actions that grow the windows `layout` placed on `d` (the desk just put in it) into the cells of the
 * panes it names that the run does not have, in reading order, each up, down, left and right as far as those cells go.
 * The facecam, drawn over everything, is no window in the way. Empty when the run has every pane the layout names.
 */
export function fillGaps(d: DeskState, layout: DeskLayout): DeskAction[] {
  const have = new Set(panesOf(d))
  const open = new Set(layout.windows.filter((w) => !w.minimized && !w.tabs.some((p) => have.has(p))).flatMap((w) => cellsOf(w.rect)))
  if (open.size === 0) return []
  const shown = d.windows.filter((w) => !w.minimized && w.tabs[0] !== 'facecam')
  for (const w of shown) for (const k of cellsOf(w.rect)) open.delete(k)
  const out: DeskAction[] = []
  for (const w of [...shown].sort((a, b) => a.rect.r - b.rect.r || a.rect.c - b.rect.c)) {
    const onAir = inside(w.rect, d.frame)
    if (!onAir && !apart(w.rect, d.frame)) continue // across the frame's edge: it keeps its cells
    let rect = w.rect
    for (const side of SIDES)
      for (;;) {
        const [grown, strip] = STEP[side](rect)
        if (!inGrid(grown) || !(onAir ? inside(grown, d.frame) : apart(grown, d.frame))) break
        const cells = cellsOf(strip)
        if (!cells.every((k) => open.has(k))) break
        for (const k of cells) open.delete(k)
        rect = grown
      }
    if (rect !== w.rect) out.push({ type: 'desk/resize', window: w.id, rect })
  }
  return out
}

/** What picking a layout sends: the layout, then the windows grown into what it left empty (fillGaps). */
export function presetActions(d: DeskState, slot: PresetSlot): DeskAction[] {
  const pick: DeskAction = { type: 'desk/preset', slot }
  const layout = d.presets[slot]
  if (!layout) return [pick]
  const after = structuredClone(d)
  if (applyDeskAction(after, pick) !== null) return [pick]
  return [pick, ...fillGaps(after, layout)]
}

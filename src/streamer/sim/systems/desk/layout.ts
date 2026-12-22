// The window system's rules, as pure functions over a DeskState (look.md sections 3 to 8). Every action lands on
// whole cells; drags, ghosts and hot zones are the UI's and never reach the sim, only where a window lands.
import { COLS, ROWS } from './types'
import type { DeskAction, DeskLayout, DeskState, DeskWindow, OnAir, PaneId, PaneKind, Rect, Source, Zone } from './types'
import { DAY_ONE, FRAME_MIN, GRID_PX, KINDS, PANE_HOME, PRESETS } from './tuning'

export const kindOf = (p: PaneId): PaneKind => (p.startsWith('term:') ? 'terminal' : (p as PaneKind))

const NAMES: Record<Exclude<PaneKind, 'terminal'>, string> = {
  chat: 'Chat',
  gacha: 'Gacha Gamblor',
  deadwatch: 'Deadwatch',
  roblox: 'Roblox',
  inbox: 'Inbox',
  facecam: 'the facecam',
}

/** A pane as a refusal names it to the player: its window's title, never its id (verify-core-r2). */
export const paneName = (p: PaneId): string =>
  p.startsWith('term:') ? `claude ${p.slice(5)}` : NAMES[p as keyof typeof NAMES]

/** The smallest rect a window of these tabs fits: each kind's minimum, the largest of them. */
export function minOf(tabs: readonly PaneId[]): { w: number; h: number } {
  let w = 1
  let h = 1
  for (const p of tabs) {
    w = Math.max(w, KINDS[kindOf(p)].min.w)
    h = Math.max(h, KINDS[kindOf(p)].min.h)
  }
  return { w, h }
}

const isFace = (w: DeskWindow): boolean => w.tabs[0] === 'facecam'
const same = (a: Rect, b: Rect): boolean => a.c === b.c && a.r === b.r && a.w === b.w && a.h === b.h
const area = (r: Rect): number => r.w * r.h

function overlap(a: Rect, b: Rect): number {
  const w = Math.min(a.c + a.w, b.c + b.w) - Math.max(a.c, b.c)
  const h = Math.min(a.r + a.h, b.r + b.h) - Math.max(a.r, b.r)
  return w > 0 && h > 0 ? w * h : 0
}

/** The whole cells two rects share, or null when they share none. */
function clip(a: Rect, b: Rect): Rect | null {
  const c = Math.max(a.c, b.c)
  const r = Math.max(a.r, b.r)
  const w = Math.min(a.c + a.w, b.c + b.w) - c
  const h = Math.min(a.r + a.h, b.r + b.h) - r
  return w > 0 && h > 0 ? { c, r, w, h } : null
}

/** The strips of `a` beyond `R` (which it overlaps): left, right, above, below, the biggest first. */
function beyond(a: Rect, R: Rect): Rect[] {
  const out: Rect[] = []
  if (a.c < R.c) out.push({ ...a, w: Math.min(a.c + a.w, R.c) - a.c })
  if (a.c + a.w > R.c + R.w) out.push({ ...a, c: Math.max(a.c, R.c + R.w), w: a.c + a.w - Math.max(a.c, R.c + R.w) })
  if (a.r < R.r) out.push({ ...a, h: Math.min(a.r + a.h, R.r) - a.r })
  if (a.r + a.h > R.r + R.h) out.push({ ...a, r: Math.max(a.r, R.r + R.h), h: a.r + a.h - Math.max(a.r, R.r + R.h) })
  return out.sort((x, y) => area(y) - area(x))
}

/** A window this small or larger fits in `r`. */
const fits = (r: Rect | null, min: { w: number; h: number }): r is Rect => r !== null && r.w >= min.w && r.h >= min.h

/** `a` lies wholly inside `b`. */
const inside = (a: Rect, b: Rect): boolean => a.c >= b.c && a.r >= b.r && a.c + a.w <= b.c + b.w && a.r + a.h <= b.r + b.h

export function inGrid(r: Rect): boolean {
  return [r.c, r.r, r.w, r.h].every(Number.isInteger) && r.c >= 0 && r.r >= 0 && r.w >= 1 && r.h >= 1 && r.c + r.w <= COLS && r.r + r.h <= ROWS
}

/** `r` grown to at least `min` and moved inside the grid, rounding to whole cells. */
export function fit(r: Rect, min: { w: number; h: number }): Rect {
  const w = Math.min(COLS, Math.max(min.w, Math.round(r.w)))
  const h = Math.min(ROWS, Math.max(min.h, Math.round(r.h)))
  return { c: Math.min(Math.max(0, Math.round(r.c)), COLS - w), r: Math.min(Math.max(0, Math.round(r.r)), ROWS - h), w, h }
}

/** A zone of frame F: halves round the first half up, so a 7-wide frame splits 4 + 3. */
export function zoneRect(F: Rect, z: Zone): Rect {
  const lw = Math.ceil(F.w / 2)
  const th = Math.ceil(F.h / 2)
  const left = { c: F.c, w: lw }
  const right = { c: F.c + lw, w: F.w - lw }
  const top = { r: F.r, h: th }
  const bottom = { r: F.r + th, h: F.h - th }
  const full = { c: F.c, w: F.w, r: F.r, h: F.h }
  switch (z) {
    case 'fill': return { ...F }
    case 'left': return { ...full, ...left }
    case 'right': return { ...full, ...right }
    case 'top': return { ...full, ...top }
    case 'bottom': return { ...full, ...bottom }
    case 'tl': return { ...left, ...top }
    case 'tr': return { ...right, ...top }
    case 'bl': return { ...left, ...bottom }
    case 'br': return { ...right, ...bottom }
  }
}

const OPPOSITE: Partial<Record<Zone, Zone>> = { left: 'right', right: 'left', top: 'bottom', bottom: 'top' }

/** The frame's top-right 2x2 cells, where the facecam sits pinned by default. */
export const camCorner = (F: Rect): Rect => ({ c: F.c + F.w - 2, r: F.r, w: 2, h: 2 })

/** The window holding a pane. */
export const windowOf = (d: DeskState, pane: PaneId): DeskWindow | undefined => d.windows.find((w) => w.tabs.includes(pane))

/** Every pane the run has. */
export const panesOf = (d: DeskState): PaneId[] => d.windows.flatMap((w) => w.tabs)

/** Frame cells a window covers (whether or not it is on top in them). */
const frameCellsOf = (d: DeskState, w: DeskWindow): number => (w.minimized ? 0 : overlap(w.rect, d.frame))

/** In reading order: by top edge, then left edge. */
const reading = (a: DeskWindow, b: DeskWindow): number => a.rect.r - b.rect.r || a.rect.c - b.rect.c || a.z - b.z

function raise(d: DeskState, w: DeskWindow): void {
  w.z = d.nextZ++
}

/**
 * The place a visible window was put on air from (its home), while it could go back there: off the frame, with no other
 * visible window but `skip` in it. Nothing else lands there meanwhile (verify-desk-w3e-r1: chat put on air from its
 * place, then Gacha Gamblor pushed off air into it, and when chat came off air it had nowhere to go and minimized, out
 * of the player's sight).
 */
function kept(d: DeskState, o: DeskWindow, skip?: DeskWindow): Rect | null {
  const h = o.home
  if (!h || o.minimized || overlap(h, d.frame) > 0) return null
  return d.windows.some((x) => x !== o && x !== skip && !x.minimized && overlap(x.rect, h) > 0) ? null : h
}

/** A visible window other than `skip` is at `at`, or kept the place (kept). */
const taken = (d: DeskState, at: Rect, skip?: DeskWindow): boolean =>
  d.windows.some((o) => {
    if (o === skip || o.minimized) return false
    const home = kept(d, o, skip)
    return overlap(at, o.rect) > 0 || (home !== null && overlap(at, home) > 0)
  })

/**
 * The first spot for a w x h window clear of the frame and of every visible window and kept place (taken): rows top
 * to bottom, then columns left to right. Null when there is none.
 */
export function firstFree(d: DeskState, w: number, h: number, skip?: DeskWindow): Rect | null {
  for (let r = 0; r + h <= ROWS; r++)
    for (let c = 0; c + w <= COLS; c++) {
      const at = { c, r, w, h }
      if (overlap(at, d.frame) > 0 || taken(d, at, skip)) continue
      return at
    }
  return null
}

/** The first spot off the frame with no window in it now, whoever may come back to it, at the window's size or its least. */
export function emptySpot(d: DeskState, w: DeskWindow): Rect | null {
  const min = minOf(w.tabs)
  for (const [ww, hh] of [[w.rect.w, w.rect.h], [min.w, min.h]] as const) {
    for (let r = 0; r + hh <= ROWS; r++)
      for (let c = 0; c + ww <= COLS; c++) {
        const at = { c, r, w: ww, h: hh }
        if (overlap(at, d.frame) === 0 && !d.windows.some((o) => o !== w && !o.minimized && overlap(at, o.rect) > 0)) return at
      }
  }
  return null
}

/** `at` is off the frame and not taken: a window put there covers nothing and shows whole. */
const clearFor = (d: DeskState, w: DeskWindow, at: Rect): boolean => inGrid(at) && overlap(at, d.frame) === 0 && !taken(d, at, w)

/**
 * Off air, somewhere it covers nothing and nothing covers it: the first of `prefer` (where it came from, its home)
 * that is clear, else the first free spot at the size of one of them or its own, then at its minimum, else minimized.
 * A spot that meets the frame is not off air (verify-keysplay-w3e-r2: Deadwatch's home crosses a 7-column frame's last
 * column, and a window swapped in from minimized remembers cells inside the frame, so "take Deadwatch off air" left it
 * on air). A spot with a window in it is not clear (play-w3d: Gacha and the inbox, pushed out of the frame, went home
 * over chat).
 */
function land(d: DeskState, w: DeskWindow, ...prefer: (Rect | null)[]): void {
  const min = minOf(w.tabs)
  const wants = prefer.flatMap((r) => (r ? [fit(r, min)] : []))
  const sizes = [...wants, w.rect, min]
  const to = wants.find((r) => clearFor(d, w, r)) ?? sizes.reduce<Rect | null>((at, z) => at ?? firstFree(d, z.w, z.h, w), null)
  if (to) w.rect = fit(to, min)
  else {
    // Minimized where it comes back off air: its place off the frame, or the off-air spot it would come back to now,
    // never the frame's cells it left (verify-keysplay-w3e-r3: the inbox taken off air from filling the frame kept
    // the frame's cells and came back filling it).
    w.rect = wants.find((r) => overlap(r, d.frame) === 0) ?? offAirAt(d, w)
    w.minimized = true
  }
  w.home = null
}

/** Off air: back where it came from if that is clear (land). */
const sendHome = (d: DeskState, w: DeskWindow): void => land(d, w, w.home)

/** The pane alone in a window: if it shares one, it leaves as a new window on the same cells. */
function split(d: DeskState, pane: PaneId): DeskWindow {
  const w = windowOf(d, pane)!
  if (w.tabs.length === 1) return w
  w.tabs = w.tabs.filter((p) => p !== pane)
  if (w.active === pane) w.active = w.tabs[0]!
  const alone: DeskWindow = { id: d.nextId++, rect: fit(w.rect, minOf([pane])), tabs: [pane], active: pane, z: 0, minimized: w.minimized, home: null }
  raise(d, alone)
  d.windows.push(alone)
  return alone
}

/** Panes that can take keys, in reading order: the active pane of each visible window except the facecam. */
function focusable(d: DeskState): PaneId[] {
  return d.windows.filter((w) => !w.minimized && !isFace(w)).sort(reading).map((w) => w.active)
}

/** Keep focus on a pane that can take it: where it was if that still holds, else the first in reading order. */
function fixFocus(d: DeskState): void {
  const w = windowOf(d, d.focus)
  if (w && !w.minimized && w.active === d.focus && (!isFace(w) || focusable(d).length === 0)) return
  d.focus = focusable(d)[0] ?? 'facecam'
}

/** Bring a pane up and give it the keys: restored, its tab shown, on top. Putting it on air uses this. */
function focus(d: DeskState, pane: PaneId): void {
  const w = windowOf(d, pane)!
  if (pane === 'inbox' && w.minimized) w.rect = inboxOpensAt(d, w)
  w.minimized = false
  w.active = pane
  raise(d, w)
  if (!isFace(w)) d.focus = pane
}

/**
 * Give a pane the keys, as a click, its key, Tab or its strip chip do: no visible window moves and nothing goes on air
 * or off it. A minimized window comes back where it was minimized from if that is free, else off air (restoreAt), the
 * facecam pinned where it was, and the raise stops under every window on top in a frame cell it covers
 * (verify-desk-w3e-r2 and verify-keysplay-w3e-r3: a terminal came back across the frame's edge, on air, over claude 1;
 * another on top of claude 3; and a click to focus Gacha Gamblor hid the code laid over it in a quarter).
 */
function focusWhere(d: DeskState, pane: PaneId): void {
  const w = windowOf(d, pane)!
  // The facecam comes back pinned where it was: it is the stream's overlay, never a window off air.
  if (w.minimized && !isFace(w)) w.rect = pane === 'inbox' ? inboxOpensAt(d, w) : restoreAt(d, w)
  w.minimized = false
  w.active = pane
  raiseOffAir(d, w)
  if (!isFace(w)) d.focus = pane
}

/** `a` comes before `b`, comparing their numbers in order. */
function before(a: number[], b: number[]): boolean {
  const i = a.findIndex((x, k) => x !== b[k])
  return i >= 0 && a[i]! < b[i]!
}

/**
 * Where a minimized window comes back when it is focused: where it was minimized from, when nothing but the facecam
 * (an overlay) has come into those cells since and they lie wholly in the frame or wholly off it, so a window minimized
 * on air comes back on air (verify-tidyui-w3f-r1: claude 1, minimized from the frame's right half, came back off air
 * at its smallest and left the half empty). A window that went off air with nowhere to go off the frame was minimized
 * at an off-air place (land), so this never puts it back on air. Otherwise off air (offAirAt).
 */
function restoreAt(d: DeskState, w: DeskWindow): Rect {
  const own = fit(w.rect, minOf(w.tabs))
  const there = overlap(own, d.frame)
  if (there > 0 && there === area(own) && besides(d, w).every((o) => overlap(o.rect, own) === 0)) return own
  return offAirAt(d, w)
}

/**
 * Off air, covering nothing: its place if that is off the frame and clear (clearFor), else the clear spot nearest it
 * at the largest size up to its own that has one (verify-tidyui-w3f-r1: it dropped to its minimum though a spot twice
 * that was free). With none, off the frame over the fewest cells of other windows, and with nothing off the frame that
 * fits, the spot that crosses the frame least.
 */
function offAirAt(d: DeskState, w: DeskWindow): Rect {
  const min = minOf(w.tabs)
  const own = fit(w.rect, min)
  if (clearFor(d, w, own)) return own
  const far = (r: Rect): number => Math.abs(r.c - own.c) + Math.abs(r.r - own.r)
  const others = d.windows.filter((o) => o !== w && !o.minimized)
  const covers = (r: Rect): number => others.reduce((n, o) => n + overlap(r, o.rect), 0)
  const spots = (z: { w: number; h: number }): Rect[] => {
    const out: Rect[] = []
    for (let r = 0; r + z.h <= ROWS; r++) for (let c = 0; c + z.w <= COLS; c++) out.push({ c, r, w: z.w, h: z.h })
    return out
  }
  const clearAt = (z: { w: number; h: number }): Rect[] => spots(z).filter((at) => clearFor(d, w, at))
  // A clear spot of any size holds a clear spot of the minimum, so with none of those there is none at all.
  if (clearAt(min).length > 0) {
    const sizes: { w: number; h: number }[] = []
    for (let wd = own.w; wd >= min.w; wd--) for (let ht = own.h; ht >= min.h; ht--) sizes.push({ w: wd, h: ht })
    for (const z of sizes.sort((a, b) => b.w * b.h - a.w * a.h)) {
      const clear = clearAt(z)
      if (clear.length > 0) return clear.reduce((a, b) => (far(b) < far(a) ? b : a))
    }
  }
  const score = (r: Rect): number[] => [overlap(r, d.frame), covers(r), far(r)]
  return spots(min).reduce((a, b) => (before(score(b), score(a)) ? b : a))
}

/**
 * Raise `w` as high as it goes without changing what the frame shows: just under the lowest window on top in a frame
 * cell it covers, or to the top when it covers none. Every window between moves no cell on air.
 */
function raiseOffAir(d: DeskState, w: DeskWindow): void {
  const shown = d.windows.filter((o) => !o.minimized && !isFace(o))
  const F = d.frame
  let floor = Infinity
  for (let r = Math.max(F.r, w.rect.r); r < Math.min(F.r + F.h, w.rect.r + w.rect.h); r++)
    for (let c = Math.max(F.c, w.rect.c); c < Math.min(F.c + F.w, w.rect.c + w.rect.w); c++) {
      const at = { c, r, w: 1, h: 1 }
      const top = shown.filter((o) => overlap(o.rect, at) > 0).reduce<DeskWindow | null>((a, o) => (!a || o.z > a.z ? o : a), null)
      if (top && top !== w) floor = Math.min(floor, top.z)
    }
  if (floor === Infinity) return raise(d, w)
  if (w.z >= floor) return
  for (const o of d.windows) if (o !== w && o.z >= floor) o.z++
  w.z = floor
  d.nextZ++
}

/**
 * Where the inbox opens (look.md 4: "It opens off air, over the right half"): where it was if that is off the frame and
 * clear of chat's Say box and of the facecam, else the spot that crosses the frame least, then leaves the Say box
 * clear, then the facecam, then is the biggest up to its usual size, then the highest, then the furthest right
 * (verify-desk-w3e-r1: it always opened at 6,1, over chat's Say box, and in a 7- or 8-column frame across the frame's
 * edge with its title under the facecam, where a click hit the face).
 */
function inboxOpensAt(d: DeskState, w: DeskWindow): Rect {
  const chat = windowOf(d, 'chat')
  const say = chat && !chat.minimized && chat.active === 'chat' ? { ...chat.rect, r: chat.rect.r + chat.rect.h - 1, h: 1 } : null
  const covers = (r: Rect): number => (say && overlap(r, say) > 0 ? 1 : 0)
  const face = windowOf(d, 'facecam')
  const under = (r: Rect): number => (face && !face.minimized ? overlap(r, face.rect) : 0)
  const crosses = (r: Rect): number => {
    const x = clip(r, d.frame)
    return x ? Math.min(x.w, x.h) : 0
  }
  if (inGrid(w.rect) && crosses(w.rect) + covers(w.rect) + under(w.rect) === 0) return w.rect
  const min = minOf(w.tabs)
  const usual = PANE_HOME.inbox
  let best: Rect | null = null
  const score = (r: Rect): number[] => [crosses(r), covers(r), under(r), -area(r), r.r, -r.c]
  for (let wd = Math.max(min.w, usual.w); wd >= min.w; wd--)
    for (let ht = Math.max(min.h, usual.h); ht >= min.h; ht--)
      for (let r = 0; r + ht <= ROWS; r++)
        for (let c = 0; c + wd <= COLS; c++) {
          const at = { c, r, w: wd, h: ht }
          if (!best || before(score(at), score(best))) best = at
        }
  return best ?? w.rect
}

// ---------- the actions ----------

function air(d: DeskState, pane: PaneId, zone: Zone | 'off'): string | null {
  const w0 = windowOf(d, pane)!
  if (zone === 'off') {
    if (frameCellsOf(d, w0) > 0) sendHome(d, split(d, pane))
    return null
  }
  const R = zoneRect(d.frame, zone)
  const min = KINDS[kindOf(pane)].min
  if (R.w < min.w || R.h < min.h) return `That part of the frame is too small for ${paneName(pane)}.`
  // (verify-keysplay-w3e-r1) The face filling the frame covers all of it: a window put on air under it went on air
  // unseen. It goes back to its corner first.
  const face = windowOf(d, 'facecam')
  if (face && face !== w0 && !face.minimized && same(face.rect, d.frame)) toggleFace(d)
  const w = split(d, pane)
  if (w.minimized || frameCellsOf(d, w) === 0) w.home = { ...w.rect }
  w.rect = R
  w.minimized = false
  // The facecam is an overlay: nothing gives way to it. A quarter lies over what is there (picture in picture),
  // unless that is wholly inside it.
  const under = isFace(w) ? [] : besides(d, w)
  if (!CORNERS.includes(zone)) splitFrame(d, w, zone, under)
  else for (const o of under) if (inside(o.rect, R)) sendHome(d, o)
  raise(d, w)
  return null
}

const CORNERS: readonly Zone[] = ['tl', 'tr', 'bl', 'br']

/** The visible windows other than `w` and the facecam (an overlay). */
const besides = (d: DeskState, w: DeskWindow): DeskWindow[] => d.windows.filter((o) => o !== w && !o.minimized && !isFace(o))

/**
 * A window crossing `R`'s edge keeps its cells beyond `R` when it fits there, else it goes off air; one wholly inside
 * goes off air. Returns the ones that stayed.
 */
function giveWay(d: DeskState, R: Rect, from: DeskWindow[]): DeskWindow[] {
  const kept: DeskWindow[] = []
  for (const o of from) {
    if (overlap(o.rect, R) === 0) continue
    const rest = beyond(o.rect, R).find((r) => fits(r, minOf(o.tabs)))
    if (rest) {
      o.rect = rest
      kept.push(o)
    } else sendHome(d, o)
  }
  return kept
}

/**
 * `w` took a half of the frame, or all of it: every other window there gives way (giveWay), so none lies half hidden
 * under it (verify-desk-w3e-r1: after a game took the top half, Alt+4, Alt+Left laid the code over the game's left
 * half and its title bar, and the next Alt+2 laid Gacha Gamblor over the code's). When a half is taken and one window
 * that gave way is left in the other half, it takes that half whole, as the window that filled the frame always has.
 */
function splitFrame(d: DeskState, w: DeskWindow, zone: Zone, under: DeskWindow[]): void {
  const kept = giveWay(d, w.rect, under)
  const opposite = OPPOSITE[zone]
  if (!opposite) return
  const O = zoneRect(d.frame, opposite)
  const there = besides(d, w).filter((o) => overlap(o.rect, O) > 0)
  const o = there.length === 1 ? there[0]! : null
  if (o && kept.includes(o) && fits(O, minOf(o.tabs))) o.rect = O
}

/** Alt+0: the facecam fills the frame (just chatting), and again goes back to its corner. */
function toggleFace(d: DeskState): void {
  const w = windowOf(d, 'facecam')!
  if (same(w.rect, d.frame) && !w.minimized) {
    w.rect = w.home ?? camCorner(d.frame)
    w.home = null
  } else {
    w.home = { ...w.rect }
    w.rect = { ...d.frame }
    w.minimized = false
  }
}

/** The parts of the frame, biggest first: Alt+digit tries them in this order for the part nothing is shown in. */
const ZONE_ORDER: readonly Zone[] = ['fill', 'left', 'right', 'top', 'bottom', 'tl', 'tr', 'bl', 'br']

/**
 * The biggest part of the frame that no window shows in yet (the facecam is an overlay) and `pane` fits: the whole
 * frame when it is empty. When every part has something in it, the whole frame.
 */
function freeZone(d: DeskState, pane: PaneId): Zone {
  const min = KINDS[kindOf(pane)].min
  const shown = d.windows.filter((o) => !o.minimized && !isFace(o))
  const free = (z: Zone): boolean => {
    const R = zoneRect(d.frame, z)
    return R.w >= min.w && R.h >= min.h && shown.every((o) => overlap(o.rect, R) === 0)
  }
  return ZONE_ORDER.find(free) ?? 'fill'
}

/**
 * A game the primary's cells cannot hold goes on air where it fits whole (play-w3d: Deadwatch, four columns wide, took
 * Gacha Gamblor's three in a six-column frame and stuck out of it, its On-air pill outside the frame). With one other
 * window on air, the frame splits into two halves that fit them both: the other keeps its half if the game fits the
 * one beside it, else the two swap sides, else one goes above the other. Otherwise the game fills the frame and the
 * rest go off air.
 */
function makeRoom(d: DeskState, g: DeskWindow, others: DeskWindow[]): void {
  const F = d.frame
  if (others.length === 1) {
    const o = others[0]!
    const held = (['left', 'right', 'top', 'bottom'] as const).find((z) => same(zoneRect(F, z), o.rect))
    const pairs: [Zone, Zone][] = held ? [[OPPOSITE[held]!, held], [held, OPPOSITE[held]!]] : []
    pairs.push(['top', 'bottom'], ['bottom', 'top'], ['right', 'left'], ['left', 'right'])
    for (const [gz, oz] of pairs) {
      const G = zoneRect(F, gz)
      const O = zoneRect(F, oz)
      if (!fits(G, minOf(g.tabs)) || !fits(O, minOf(o.tabs))) continue
      g.rect = G
      o.rect = O
      return
    }
  }
  g.rect = { ...F }
  for (const o of others) sendHome(d, o)
}

/**
 * Alt+digit on a game: the primary-slot rule (look.md 6). With no game on air it takes the biggest part of the frame
 * nothing shows in, so code put in one half keeps it and the game takes the other. look.md's rule 1 says it fills the
 * frame, but that sends the code home, and then look.md's own Alt+4, Alt+Left, Alt+2, Alt+Right leaves half the frame
 * empty instead of giving half code, half Gacha. With a game on air, it takes the primary's place, the on-air game
 * with the most frame cells (the one beneath breaking ties), and the primary goes where the game was if that was
 * visible and is clear, or home, or minimizes if the game was minimized. A game already on air in a smaller slot swaps
 * with it. Wherever the game goes, it is wholly inside the frame: when the primary's cells are too few for it, it
 * makes room (makeRoom).
 */
function show(d: DeskState, pane: PaneId): string | null {
  const kind = kindOf(pane)
  if (kind === 'facecam') {
    toggleFace(d)
    return null
  }
  if (!KINDS[kind].game) {
    focusWhere(d, pane)
    return null
  }
  const games = d.windows.filter((w) => !isFace(w) && KINDS[kindOf(w.active)].game && frameCellsOf(d, w) > 0)
  if (games.length === 0) {
    const refused = air(d, pane, freeZone(d, pane))
    if (!refused) focus(d, pane)
    return refused
  }
  const primary = games.reduce((a, b) => (frameCellsOf(d, b) > frameCellsOf(d, a) || (frameCellsOf(d, b) === frameCellsOf(d, a) && b.z < a.z) ? b : a))
  if (primary.active === pane) {
    // Already the primary: it only takes the focus, and the part of it outside the frame comes in.
    if (!inside(primary.rect, d.frame)) {
      const g = split(d, pane)
      const slot = clip(g.rect, d.frame)
      if (fits(slot, minOf(g.tabs))) g.rect = slot
      else makeRoom(d, g, d.windows.filter((o) => o !== g && !o.minimized && !isFace(o) && frameCellsOf(d, o) > 0))
    }
    focus(d, pane)
    return null
  }
  // As air() does: a face filling the frame goes back to its corner, so the game shows.
  const face = windowOf(d, 'facecam')
  if (face && !face.minimized && same(face.rect, d.frame)) toggleFace(d)
  const w0 = windowOf(d, pane)!
  const wasOnAir = w0.active === pane && frameCellsOf(d, w0) > 0
  const g = split(d, pane)
  const old = { ...g.rect }
  const wasVisible = !g.minimized
  const slot = clip(primary.rect, d.frame)
  const took = fits(slot, minOf(g.tabs))
  if (!wasOnAir) g.home = old
  g.minimized = false
  if (took) g.rect = slot
  else {
    const others = d.windows.filter((o) => o !== g && o !== primary && !o.minimized && !isFace(o) && frameCellsOf(d, o) > 0)
    makeRoom(d, g, others)
  }
  // The primary steps aside: into the game's old slot when both were on air and it fits there whole, else off air.
  const back = wasOnAir && took ? clip(old, d.frame) : null
  if (fits(back, minOf(primary.tabs)) && overlap(back, g.rect) === 0) primary.rect = back
  else if (wasOnAir) sendHome(d, primary)
  else if (wasVisible) {
    // The two trade places: where the game was is not kept for it while the primary may go there.
    g.home = null
    land(d, primary, old, primary.home)
    if (primary.minimized || overlap(primary.rect, old) === 0) g.home = old
  } else {
    // Minimized off air, as land minimizes: never at the slot it gave up, which focusing it would put back on air.
    const home = primary.home && fit(primary.home, minOf(primary.tabs))
    primary.rect = home && overlap(home, d.frame) === 0 ? home : offAirAt(d, primary)
    primary.minimized = true
    primary.home = null
  }
  focus(d, pane)
  if (took) {
    // The rest of what lay in the primary's cells (verify-desk-w3e-r1: Gacha Gamblor took Deadwatch's top half over the
    // code's top half and title bar). A window that lay over the primary, a picture in picture, stays over the game;
    // one under it or across the cells' edge gives way.
    const there = besides(d, g).filter((o) => o !== primary && overlap(o.rect, g.rect) > 0)
    const pip = there.filter((o) => inside(o.rect, g.rect) && o.z > primary.z).sort((a, b) => a.z - b.z)
    giveWay(d, g.rect, there.filter((o) => !pip.includes(o)))
    for (const o of pip) raise(d, o)
  }
  return null
}

/**
 * The end of a drag: the window lands on whole cells, at least its minimum. Dropped over half or more of exactly one
 * other window, it takes that window's place, and that window moves to the cells the carried one left. A window that
 * left none (`torn` from a stack, which keeps its cells, or minimized) sends it to the first free spot instead, and
 * where there is none lands on top without a swap: the swapped window never goes where something still covers it.
 */
function place(d: DeskState, w: DeskWindow, rect: Rect, torn = false): void {
  const vacated = torn || w.minimized ? null : w.rect
  const R = fit(rect, minOf(w.tabs))
  const under = isFace(w) ? [] : d.windows.filter((o) => o !== w && !o.minimized && !isFace(o) && overlap(R, o.rect) * 2 >= area(o.rect))
  const o = under.length === 1 ? under[0]! : null
  // The cells the carried window left, unless a third window lies there (the swapped one would land under it): then
  // the first free spot, and only with none, those cells anyway, partly covered rather than wholly under this one.
  const third = vacated && d.windows.some((x) => x !== w && x !== o && !x.minimized && !isFace(x) && overlap(vacated, x.rect) > 0)
  const free = (): Rect | null => o && (firstFree(d, o.rect.w, o.rect.h, w) ?? firstFree(d, minOf(o.tabs).w, minOf(o.tabs).h, w))
  const to = o ? (third ? (free() ?? vacated) : (vacated ?? free())) : null
  if (o && to) {
    w.rect = fit(o.rect, minOf(w.tabs))
    o.rect = fit(to, minOf(o.tabs))
    o.home = null
  } else w.rect = R
  w.minimized = false
  w.home = null
  raise(d, w)
}

/** An edge or corner let go: exactly those cells, at least its minimum. Windows may overlap, so nothing else moves. */
function resize(d: DeskState, w: DeskWindow, rect: Rect): void {
  w.rect = fit(rect, minOf(w.tabs))
  w.minimized = false
  raise(d, w)
}

function tab(d: DeskState, pane: PaneId, into: DeskWindow): string | null {
  if (isFace(into) || pane === 'facecam') return 'The facecam stays on its own.'
  const from = windowOf(d, pane)!
  if (from !== into) {
    from.tabs = from.tabs.filter((p) => p !== pane)
    if (from.tabs.length === 0) d.windows = d.windows.filter((w) => w !== from)
    else if (from.active === pane) from.active = from.tabs[0]!
    into.tabs.push(pane)
    into.rect = fit(into.rect, minOf(into.tabs))
  }
  focus(d, pane)
  return null
}

function untab(d: DeskState, pane: PaneId, rect: Rect): void {
  const torn = windowOf(d, pane)!.tabs.length > 1
  place(d, split(d, pane), rect, torn)
  focus(d, pane)
}

function minimize(d: DeskState, w: DeskWindow): string | null {
  if (!d.windows.some((o) => o !== w && !o.minimized)) return 'Something has to stay up.'
  w.minimized = true
  return null
}

function moveFrame(d: DeskState, rect: Rect): string | null {
  if (!inGrid(rect) || rect.w < FRAME_MIN.w || rect.h < FRAME_MIN.h) return 'The frame is at least 4 by 4 cells, inside the desk.'
  const face = windowOf(d, 'facecam')
  // The facecam pinned in the frame's corner stays in the corner, and one filling the frame keeps filling it.
  if (face && same(face.rect, camCorner(d.frame))) face.rect = camCorner(rect)
  else if (face && same(face.rect, d.frame)) face.rect = { ...rect }
  d.frame = { ...rect }
  return null
}

/**
 * Put the desk in a saved layout. Panes the layout names but the run does not have yet are skipped; panes the run has
 * that it does not name go to the first free spot, or minimize.
 */
export function applyLayout(d: DeskState, layout: DeskLayout): void {
  const have = new Set(panesOf(d))
  const old = d.windows
  const reused = new Set<number>()
  const windows: DeskWindow[] = []
  d.frame = { ...layout.frame }
  for (const lw of layout.windows) {
    const tabs = lw.tabs.filter((p) => have.has(p))
    if (tabs.length === 0) continue
    for (const p of tabs) have.delete(p)
    const active = tabs.includes(lw.active) ? lw.active : tabs[0]!
    const prev = old.find((w) => w.tabs.includes(active) && !reused.has(w.id))
    const id = prev ? prev.id : d.nextId++
    reused.add(id)
    windows.push({ id, rect: fit(lw.rect, minOf(tabs)), tabs, active, z: 0, minimized: lw.minimized, home: null })
  }
  d.windows = windows
  for (const w of d.windows) raise(d, w)
  for (const p of have) addPane(d, p)
  fixFocus(d)
}

/** The desk's current layout, for a preset slot. */
export function layoutOf(d: DeskState): DeskLayout {
  return {
    frame: { ...d.frame },
    windows: [...d.windows].sort((a, b) => a.z - b.z).map((w) => ({ tabs: [...w.tabs], active: w.active, rect: { ...w.rect }, minimized: w.minimized })),
  }
}

/** A new pane appears: at its usual place if that is free, else the first free spot, else minimized at its place. */
export function addPane(d: DeskState, pane: PaneId): void {
  if (windowOf(d, pane)) return
  const home = PANE_HOME[pane]
  const min = KINDS[kindOf(pane)].min
  const clear = overlap(home, d.frame) === 0 && !taken(d, home)
  const at = clear ? home : (firstFree(d, home.w, home.h) ?? firstFree(d, min.w, min.h))
  const w: DeskWindow = { id: d.nextId++, rect: { ...(at ?? home) }, tabs: [pane], active: pane, z: 0, minimized: !at, home: null }
  raise(d, w)
  d.windows.push(w)
  fixFocus(d)
}

/** The desk from day 2 on: the Start preset, the four presets in their slots, focus on the first terminal. */
export const defaultDesk = (): DeskState => deskOf(PRESETS[0]!, 'term:1')

/** Day 1's desk: the stream and chat, and no terminal. */
export const dayOneDesk = (): DeskState => deskOf(DAY_ONE, 'chat')

function deskOf(layout: DeskLayout, focus: PaneId): DeskState {
  const d: DeskState = { frame: { ...layout.frame }, windows: [], focus, presets: PRESETS.map((p) => structuredClone(p)), lastPreset: 0, nextZ: 1, nextId: 1 }
  for (const lw of layout.windows) {
    d.windows.push({ id: d.nextId++, rect: { ...lw.rect }, tabs: [...lw.tabs], active: lw.active, z: 0, minimized: lw.minimized, home: null })
    raise(d, d.windows[d.windows.length - 1]!)
  }
  fixFocus(d)
  return d
}

/** Apply one desk action. Returns null when it landed, or why it was refused (nothing changes then). */
export function applyDeskAction(d: DeskState, a: DeskAction): string | null {
  const has = (p: PaneId): boolean => windowOf(d, p) !== undefined
  const win = (id: number): DeskWindow | undefined => d.windows.find((w) => w.id === id)
  let refused: string | null = null
  switch (a.type) {
    case 'desk/focus':
      if (!has(a.pane)) return `There is no ${paneName(a.pane)} yet.`
      focusWhere(d, a.pane)
      break
    case 'desk/cycle': {
      const list = focusable(d)
      if (list.length === 0) return null
      const at = list.indexOf(d.focus)
      focusWhere(d, list[(at + a.dir + list.length) % list.length]!)
      break
    }
    case 'desk/show':
      if (!has(a.pane)) return `There is no ${paneName(a.pane)} yet.`
      refused = show(d, a.pane)
      break
    case 'desk/air':
      if (!has(a.pane)) return `There is no ${paneName(a.pane)} yet.`
      refused = air(d, a.pane, a.zone)
      break
    case 'desk/place': {
      const w = win(a.window)
      if (!w) return 'No such window.'
      place(d, w, a.rect)
      break
    }
    case 'desk/resize': {
      const w = win(a.window)
      if (!w) return 'No such window.'
      resize(d, w, a.rect)
      break
    }
    case 'desk/tab': {
      const into = win(a.into)
      if (!into || !has(a.pane)) return 'No such window.'
      refused = tab(d, a.pane, into)
      break
    }
    case 'desk/untab':
      if (!has(a.pane)) return `There is no ${paneName(a.pane)} yet.`
      untab(d, a.pane, a.rect)
      break
    case 'desk/minimize': {
      const w = win(a.window)
      if (!w) return 'No such window.'
      refused = minimize(d, w)
      break
    }
    case 'desk/restore':
      if (!has(a.pane)) return `There is no ${paneName(a.pane)} yet.`
      focusWhere(d, a.pane)
      break
    case 'desk/frame':
      refused = moveFrame(d, a.rect)
      break
    case 'desk/preset': {
      if (a.save) {
        d.presets[a.slot] = layoutOf(d)
        return null
      }
      const layout = d.presets[a.slot]
      if (!layout) return 'That preset slot is empty.'
      applyLayout(d, layout)
      d.lastPreset = a.slot
      break
    }
  }
  if (!refused) fixFocus(d)
  return refused
}

// ---------- what viewers see ----------

const SOURCE_OF: Record<Exclude<PaneKind, 'facecam'>, Source> = {
  chat: 'chat',
  gacha: 'gacha',
  deadwatch: 'deadwatch',
  roblox: 'roblox',
  terminal: 'terminal',
  inbox: 'inbox',
}

export const SOURCES: readonly Source[] = ['gacha', 'deadwatch', 'chat', 'roblox', 'terminal', 'inbox', 'other', 'empty']

export const noSources = (): Record<Source, number> => ({ gacha: 0, deadwatch: 0, chat: 0, roblox: 0, terminal: 0, inbox: 0, other: 0, empty: 0 })

/**
 * The composition chat sees (look.md 3): for each frame cell, the pane on top of it, the facecam above everything.
 * The facecam is an overlay over the broadcast, as a streamer's camera is: the cells it lies on count for what is
 * under them, so a game that takes half the frame is half, the face in its corner or not (play-w3f: Deadwatch in the
 * frame's top half read 45%, and a sponsor's "half the box" was not met by half the box). Whether a pane is big enough
 * to watch goes by the cells of it that show. A frame the facecam fills is just chatting.
 */
export function onAir(d: DeskState): OnAir {
  const shown = d.windows.filter((w) => !w.minimized && overlap(w.rect, d.frame) > 0).sort((a, b) => Number(isFace(b)) - Number(isFace(a)) || b.z - a.z)
  const panes: Partial<Record<PaneId, number>> = {}
  const underFace: Partial<Record<PaneId, number>> = {}
  let empty = 0
  for (let r = d.frame.r; r < d.frame.r + d.frame.h; r++)
    for (let c = d.frame.c; c < d.frame.c + d.frame.w; c++) {
      const at = (w: DeskWindow) => c >= w.rect.c && c < w.rect.c + w.rect.w && r >= w.rect.r && r < w.rect.r + w.rect.h
      const top = shown.find(at)
      if (top) panes[top.active] = (panes[top.active] ?? 0) + 1
      const under = top && isFace(top) ? shown.find((w) => !isFace(w) && at(w)) : top
      if (!under) empty++
      else if (under !== top) underFace[under.active] = (underFace[under.active] ?? 0) + 1
    }
  const frameCells = area(d.frame)
  const faceCells = panes.facecam ?? 0
  const cells = noSources()
  cells.empty = empty
  for (const p of new Set([...Object.keys(panes), ...Object.keys(underFace)]) as Set<PaneId>) {
    const kind = kindOf(p)
    if (kind === 'facecam') continue
    const n = panes[p] ?? 0
    cells[n < KINDS[kind].watchMin ? 'other' : SOURCE_OF[kind]] += n + (underFace[p] ?? 0)
  }
  const share = noSources()
  if (faceCells === frameCells) share.chat = 1
  else for (const s of SOURCES) share[s] = cells[s] / frameCells
  return { share, cells, panes, frameCells, faceCells, faceOnAir: faceCells >= KINDS.facecam.watchMin }
}

/** A pane shows in the frame: moments from it count only then (look.md 3). */
export const inFrame = (d: DeskState, pane: PaneId): boolean => (onAir(d).panes[pane] ?? 0) > 0

/** Broken rules of the window system, for the save check and the run test. Empty when the desk is sound. */
export function deskProblems(d: DeskState): string[] {
  const out: string[] = []
  const seen = new Set<PaneId>()
  const ids = new Set<number>()
  for (const w of d.windows) {
    if (ids.has(w.id)) out.push(`window id ${w.id} twice`)
    ids.add(w.id)
    if (w.tabs.length === 0) out.push(`window ${w.id} has no tabs`)
    for (const p of w.tabs) {
      if (seen.has(p)) out.push(`${p} is in two windows`)
      seen.add(p)
    }
    if (!w.tabs.includes(w.active)) out.push(`window ${w.id} shows ${w.active}, not one of its tabs`)
    if (!inGrid(w.rect)) out.push(`window ${w.id} is off the grid`)
    const min = minOf(w.tabs)
    if (w.rect.w < min.w || w.rect.h < min.h) out.push(`window ${w.id} is under its minimum`)
    if (w.tabs.includes('facecam') && w.tabs.length > 1) out.push('the facecam is tabbed with something')
    if (w.home && !inGrid(w.home)) out.push(`window ${w.id}'s home is off the grid`)
  }
  const fw = windowOf(d, d.focus)
  if (!fw || fw.minimized || fw.active !== d.focus) out.push(`focus ${d.focus} is not a visible pane`)
  if (!inGrid(d.frame) || d.frame.w < FRAME_MIN.w || d.frame.h < FRAME_MIN.h) out.push('the frame is off the grid or too small')
  if (d.presets.length !== 4) out.push('there are not 4 preset slots')
  return out
}

/** A rect's place on the 1440x900 Stage, in pixels (look.md 2). */
export function rectPx(r: Rect): { x: number; y: number; width: number; height: number } {
  const g = GRID_PX
  return { x: g.x0 + (g.cellW + g.gap) * r.c, y: g.y0 + (g.cellH + g.gap) * r.r, width: (g.cellW + g.gap) * r.w - g.gap, height: (g.cellH + g.gap) * r.h - g.gap }
}

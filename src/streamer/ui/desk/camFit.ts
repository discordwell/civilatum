// How big the facecam is drawn over the window on air under it, so it hides none of that window's play (play3: the
// facecam lay over Deadwatch's targets, the course ahead in a playtest, Gacha Gamblor's drop and a full-frame
// terminal's log). The cam keeps its cells (what is on air is the sim's) and the corner of them nearest the frame's
// corner; it shrinks, its shape kept, until it clears what the game under it needs seen: in Deadwatch the level the
// dead walk at and all under it, and the HUD's corners; in a playtest the course, everything below the sky band; in
// Gacha Gamblor the board's middle, where the balls drop; over a terminal it takes at most half the log's height, and
// the terminal starts its log under it (terminal body). Pure, so it is tested and the fit script reads the same
// numbers.
import { hudBoxes } from '../../deadwatch/hud'
import { kindOf, rectPx } from '../../sim/systems/desk'
import type { DeskState, DeskWindow, Rect } from '../../sim/systems/desk/types'
import type { Box } from './geometry'

/** The title bar over a window's body (desk.css .sm-win-bar). */
const BAR = 32

/** The smallest the cam is drawn, as a share of its size: under this its face is too small to read. */
export const CAM_MIN_SCALE = 0.4

/**
 * How far over the middle of Deadwatch's picture the dead come, as a share of its height: a walker's head at arm's
 * length (deadwatch/bodies.ts) is this far over the eye's level, and those further off are lower.
 */
export const DEADWATCH_OVER = 0.12

/**
 * What of Deadwatch the facecam must leave clear in a body of `w` x `h` px: the whole width from just over the eye's
 * level down, where the dead walk, the crosshair is and the gun is held; and the HUD's round and score, top left.
 */
export function deadwatchKeep(w: number, h: number): Box[] {
  const { round } = hudBoxes(w, h)
  const top = h * (0.5 - DEADWATCH_OVER)
  return [
    { x: 0, y: top, width: w, height: h - top },
    { x: round.x, y: round.y, width: round.w, height: round.h },
  ]
}

/** The share of a playtest's height from its top that is sky: the chase camera's horizon lies below it. */
export const ROBLOX_SKY = 0.24

/** The middle of Gacha Gamblor's board, where the balls drop, as a share of its width either side of the centre. */
export const GACHA_DROP = 0.12

/** A terminal's header row and its prompt with its foot (terminal.css), in px: the log lies between. */
const TERM_HEAD = 28
const TERM_FOOT = 96

const meets = (a: Box, b: Box): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height

/**
 * The test a cam box (stage px) passes when it leaves the play of window `w` clear: its body is its cells less the
 * title bar, and less `lift` px at the bottom where the frame's edge lifts it (geometry liftOf). Made once per window,
 * so a fit tries many boxes cheaply.
 */
export function clearOf(w: DeskWindow, lift = 0): (cam: Box) => boolean {
  const r = rectPx(w.rect)
  const body = { x: r.x, y: r.y + BAR, width: r.width, height: r.height - BAR - lift }
  const local = (cam: Box): Box => ({ x: cam.x - body.x, y: cam.y - body.y, width: cam.width, height: cam.height })
  const off = (cam: Box): boolean => !meets(cam, body)
  switch (kindOf(w.active)) {
    case 'deadwatch': {
      const keep = deadwatchKeep(body.width, body.height)
      return (cam) => off(cam) || !keep.some((b) => meets(b, local(cam)))
    }
    case 'roblox':
      return (cam) => off(cam) || local(cam).y + cam.height <= body.height * ROBLOX_SKY
    case 'gacha': {
      const mid = body.width / 2
      const drop = body.width * GACHA_DROP + 24
      return (cam) => off(cam) || local(cam).x >= mid + drop || local(cam).x + cam.width <= mid - drop
    }
    case 'terminal':
      return (cam) => off(cam) || cam.height <= (body.height - TERM_HEAD - TERM_FOOT) / 2
    default:
      return () => true
  }
}

/** The topmost window on air under the cam's cells, the facecam aside: the one it lies over. */
export function underCam(d: DeskState, face: DeskWindow): DeskWindow | null {
  const meetsRect = (a: Rect, b: Rect): boolean => a.c < b.c + b.w && b.c < a.c + a.w && a.r < b.r + b.h && b.r < a.r + a.h
  let top: DeskWindow | null = null
  for (const w of d.windows)
    if (w !== face && !w.minimized && meetsRect(w.rect, face.rect) && (!top || w.z > top.z)) top = w
  return top
}

/** The cam's title bar (desk.css .sm-win.cam .sm-win-bar): the face is drawn under it. */
const CAM_BAR = 28
/** How tall or wide the cam may get against its usual shape: a narrow cam stands taller beside a game's middle. */
const TALLEST = 1.5
const WIDEST = 0.6
const STEP = 4
/** The cam slides in steps this long looking for a clear spot. */
const SLIDE = 12

const fits = new Map<string, Box>()

/**
 * Where the cam goes when no box in its own corner leaves the play clear, as when a player puts it on Deadwatch's
 * score, or over the dead: the biggest box of its shape, down to CAM_MIN_SCALE, clear
 * somewhere over the window under it inside the frame, so still on air, the nearest its corner. Null when there is
 * none (verify-desk-w3k-r1: moved over a full-frame Deadwatch it shrank to 91x66 in its corner and still covered the
 * score and kills, and in the middle it lay over the targets on half the ticks).
 */
function slide(d: DeskState, under: DeskWindow, lift: number, base: Box, at: (w: number, h: number) => Box, clear: (cam: Box) => boolean): Box | null {
  const F = rectPx(d.frame)
  const r = rectPx(under.rect)
  const x0 = Math.max(F.x, r.x)
  const y0 = Math.max(F.y, r.y + BAR)
  const x1 = Math.min(F.x + F.width, r.x + r.width)
  const y1 = Math.min(F.y + F.height, r.y + r.height - lift)
  for (let k = 1; k >= CAM_MIN_SCALE - 1e-9; k -= 0.05) {
    const home = at(Math.round(base.width * k), Math.round(base.height * k))
    let best: Box | null = null
    let far = Infinity
    for (let y = y0; y + home.height <= y1; y += SLIDE)
      for (let x = x0; x + home.width <= x1; x += SLIDE) {
        const cam = { ...home, x, y }
        const dist = Math.hypot(x - home.x, y - home.y)
        if (dist < far && clear(cam)) {
          best = cam
          far = dist
        }
      }
    if (best) return best
  }
  return null
}

/**
 * The cam drawn at `base` (its cells less the title bars along its top), made smaller in the corner of it nearest the
 * frame's corner until it leaves the window under it clear: the box whose face (under its bar) is biggest, then the
 * biggest box, no taller than TALLEST and no wider than 1 / WIDEST of its width, never under CAM_MIN_SCALE of `base`.
 * When none in its corner is clear, it slides off the play (slide); when nowhere is, the smallest is drawn.
 */
export function fitCam(d: DeskState, face: DeskWindow, base: Box, liftOf: (w: DeskWindow) => number = () => 0): Box {
  const under = underCam(d, face)
  if (!under) return base
  const lift = liftOf(under)
  const F = rectPx(d.frame)
  const right = base.x + base.width / 2 >= F.x + F.width / 2
  const bottom = base.y + base.height / 2 > F.y + F.height / 2
  const key = [under.active, under.rect.c, under.rect.r, under.rect.w, under.rect.h, lift, base.x, base.y, base.width, base.height, right, bottom].join()
  const kept = fits.get(key)
  if (kept) return kept
  const at = (width: number, height: number): Box => ({
    x: right ? base.x + base.width - width : base.x,
    y: bottom ? base.y + base.height - height : base.y,
    width,
    height,
  })
  const clear = clearOf(under, lift)
  if (clear(base)) return base
  let best: Box | null = null
  let score = 0
  const minW = Math.round(base.width * CAM_MIN_SCALE)
  const minH = Math.round(base.height * CAM_MIN_SCALE)
  for (let w = base.width; w >= minW && w > score; w -= STEP) {
    for (let h = Math.min(base.height, Math.floor(w * TALLEST)); h >= Math.max(minH, Math.ceil(w * WIDEST)); h -= STEP) {
      const cam = at(w, h)
      if (!clear(cam)) continue
      const sc = Math.min(w, h - CAM_BAR)
      if (sc > score || (sc === score && best !== null && w * h > best.width * best.height)) {
        best = cam
        score = sc
      }
      break // the tallest clear box at this width is the best of it
    }
  }
  const out = best ?? slide(d, under, lift, base, at, clear) ?? at(minW, minH)
  if (fits.size > 200) fits.clear()
  fits.set(key, out)
  return out
}

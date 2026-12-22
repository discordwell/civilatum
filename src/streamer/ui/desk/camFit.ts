// How big the facecam is drawn over the window on air under it, so it hides none of that window's play (play3: the
// facecam lay over Deadwatch's gang, the course ahead in a playtest, Gacha Gamblor's drop and a full-frame terminal's
// log). The cam keeps its cells (what is on air is the sim's) and the corner of them nearest the frame's corner; it
// shrinks, its shape kept, until it clears what the game under it needs seen: in Deadwatch every place the gang can
// stand, run or walk, and the HUD's corners; in a playtest the course, everything below the sky band; in Gacha Gamblor
// the board's middle, where the balls drop; over a terminal it takes at most half the log's height, and the terminal
// starts its log under it (terminal body). Pure, so it is tested and the fit script reads the same numbers.
import { EYE_COVER, EYE_STAND, FOCAL, FRAME_H, FRAME_W, HORIZON_Y, KINDS, SPOTS } from '../../deadwatch/engine'
import { kindOf, rectPx } from '../../sim/systems/desk'
import type { DeskState, DeskWindow, Rect } from '../../sim/systems/desk/types'
import type { Box } from './geometry'

/** The title bar over a window's body (desk.css .sm-win-bar). */
const BAR = 32

/** The smallest the cam is drawn, as a share of its size: under this its face is too small to read. */
export const CAM_MIN_SCALE = 0.4

/** A rect in Deadwatch's frame units: x from the frame's centre, y down from it (deadwatch/engine project). */
export interface FrameRect {
  x0: number
  y0: number
  x1: number
  y1: number
}

/**
 * Where a figure `h` metres tall standing at (x, z) can be on screen, at either eye height (ducked or standing). Its
 * half width with room: a body is 0.16 of its height either side (engine BODY_HALF_W), a Deadbolt's shield 0.22.
 */
function figure(x: number, z: number, h: number, half = 0.45): FrameRect {
  const s = FOCAL / z
  return {
    x0: (x - half) * s,
    x1: (x + half) * s,
    y0: HORIZON_Y - (h - EYE_COVER) * s,
    y1: HORIZON_Y + EYE_STAND * s,
  }
}

const span = (a: FrameRect, b: FrameRect): FrameRect => ({
  x0: Math.min(a.x0, b.x0),
  y0: Math.min(a.y0, b.y0),
  x1: Math.max(a.x1, b.x1),
  y1: Math.max(a.y1, b.y1),
})

/**
 * Every part of Deadwatch's frame the gang can be in (engine planCycle, spawn): beside, behind and over each spot's
 * cover, the run between two spots less than 6 m apart in depth, a Pin's sprint in from the roof's side to its spot,
 * and the Deadbolt's walk up the middle from 26 m to 11 m. Each as the box from one end to the other, tallest kind
 * that can be there. Read from the engine, so it follows the arena if the arena changes.
 */
export function deadwatchPlay(): FrameRect[] {
  // Only Latches and Pins take cover; the Deadbolt walks the middle in the open (engine spawn).
  const tall = Math.max(KINDS.latch.height, KINDS.pin.height)
  const pin = KINDS.pin.height
  const out: FrameRect[] = []
  const sides = SPOTS.map((sp) => {
    const z = sp.z + sp.d / 2
    const reach = sp.w / 2 + 0.55
    return { z, x: sp.x, reach, ends: [sp.x - reach, sp.x + reach] }
  })
  for (const s of sides) {
    out.push(span(figure(s.ends[0]!, s.z, tall), figure(s.ends[1]!, s.z, tall)))
    // A Pin sprints in from beyond the frame's side, at its spot's depth.
    const side = s.x < 0 ? -1 : 1
    out.push(span(figure(side * (s.z * 0.82 + 0.8), s.z, pin), figure(s.x + side * s.reach, s.z, pin)))
  }
  // A run from one spot's side to another's less than 6 m away in depth (engine nearSpot), in steps: it recedes as it
  // crosses, so one box from end to end would claim the near end's height all the way.
  const STEPS = 8
  for (const [i, a] of sides.entries())
    for (const [j, b] of sides.entries()) {
      if (j <= i || Math.abs(SPOTS[i]!.z - SPOTS[j]!.z) >= 6) continue
      for (const xa of a.ends)
        for (const xb of b.ends)
          for (let n = 0; n < STEPS; n++) {
            const at = (u: number): [number, number] => [xa + (xb - xa) * u, a.z + (b.z - a.z) * u]
            const [x0, z0] = at(n / STEPS)
            const [x1, z1] = at((n + 1) / STEPS)
            out.push(span(figure(x0, z0, tall), figure(x1, z1, tall)))
          }
    }
  const bolt = KINDS.deadbolt.height
  out.push(span(figure(-0.9, 11, bolt, 0.6), figure(1.2, 11, bolt, 0.6)))
  return out
}

let play: FrameRect[] | null = null

/** Deadwatch's play and HUD corners in a body of `w` x `h` px, as boxes in the body's pixels (render.ts drawHud). */
export function deadwatchKeep(w: number, h: number): Box[] {
  play ??= deadwatchPlay()
  const k = Math.min(w / FRAME_W, h / FRAME_H)
  const u = Math.max(0.62, Math.min(1.3, Math.min(w / 960, h / 540)))
  const PAD = 10
  const boxes: Box[] = play.map((r) => ({
    x: w / 2 + r.x0 * k - PAD,
    y: h / 2 + r.y0 * k - PAD,
    width: (r.x1 - r.x0) * k + 2 * PAD,
    height: (r.y1 - r.y0) * k + 2 * PAD,
  }))
  // The score with its kills top left, the health bottom left, the cylinder bottom right.
  boxes.push({ x: 0, y: 0, width: 220 * u, height: 110 * u })
  boxes.push({ x: 0, y: h - 70 * u, width: 260 * u, height: 70 * u })
  boxes.push({ x: w - 90 * u, y: h - 90 * u, width: 90 * u, height: 90 * u })
  return boxes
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
 * score, health or cylinder, or in the middle of the gang: the biggest box of its shape, down to CAM_MIN_SCALE, clear
 * somewhere over the window under it inside the frame, so still on air, the nearest its corner. Null when there is
 * none (verify-desk-w3k-r1: moved over a full-frame Deadwatch it shrank to 91x66 in its corner and still covered the
 * score and kills, and in the middle it lay over the gang on half the ticks).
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

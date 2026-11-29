// Where the game's own interface sits on the canvas, so the map can keep its cities out from under it.
// Top left: the resource bar. Top right: the minimap. Bottom row: the art tag, the research pill, End turn.

/** UI scale: 1 at the home laptop's 480x270 preview, larger behind the title. */
export function uiScale(w: number, h: number): number {
  return Math.max(0.55, Math.min(1.9, Math.min(w / 480, h / 270)))
}

/** Too small for the full HUD: keep the map, the resource bar and End turn. */
export function isCompact(w: number, h: number): boolean {
  return w < 320 || h < 180
}

export interface Rect { x: number; y: number; w: number; h: number }

/** The minimap's box, in CSS px. Its aspect follows the world's. */
export function minimapRect(w: number, h: number, worldAspect: number): Rect {
  const u = uiScale(w, h)
  const pad = 8 * u
  const mw = Math.round(Math.min(w * 0.2, 80 * u))
  const mh = Math.round(mw / worldAspect)
  return { x: Math.round(w - pad - mw), y: Math.round(pad), w: mw, h: mh }
}

/** Height of the top and bottom HUD bands. */
export function hudBands(w: number, h: number): { top: number; bottom: number } {
  const u = uiScale(w, h)
  return { top: 8 * u + 22 * u, bottom: 8 * u + 30 * u }
}

export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y
}

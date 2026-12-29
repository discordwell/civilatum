// The hand on the mouse, where what it presses goes away under it: a second click is still for what stood there.

/** A pointer that has not moved for this long is not pointing at anything. */
export const RESTS_MS = 2500

/** A press so soon after an answer, and so near it, is the other half of a double click. */
const ECHO = { ms: 600, px: 12 }
let last = { clientX: 0, clientY: 0, at: -Infinity }

/** An answer was clicked, and its card is gone. */
export function answered({ clientX, clientY }: { clientX: number; clientY: number }): void {
  last = { clientX, clientY, at: performance.now() }
}

/** This press was meant for the answer that stood here: a double click on Yes opened a fourth terminal (2026-12-29). So is the one after it. */
export function isEcho(e: { clientX: number; clientY: number }): boolean {
  if (performance.now() - last.at > ECHO.ms || Math.hypot(e.clientX - last.clientX, e.clientY - last.clientY) > ECHO.px) return false
  answered(e)
  return true
}

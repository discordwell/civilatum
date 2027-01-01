import { isDevSession } from '../ui/url'

// Whoever has seen it once in this browser may leave it with Esc. The first time Esc is what it is everywhere else on the stream: a pause.
const KEY = 'streamer/launched'
let before: boolean | null = null

/** He had seen it before this page was opened. */
export function mayLeave(): boolean {
  if (before === null) {
    try {
      before = localStorage.getItem(KEY) !== null
    } catch {
      before = false
    }
  }
  return before
}
/** All that matters of it has gone by. */
export function sawIt(): void {
  mayLeave() // as it was until now
  if (isDevSession()) return
  try {
    localStorage.setItem(KEY, '1')
  } catch { /* A browser that keeps nothing shows all of it every time. */ }
}

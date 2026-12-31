// A browser makes a click only of a finger that is alone on the glass, and here the left thumb lies on the stick all the time: with the right one nobody could press the pause, the
// clapper or "clip that?" (a stranger with the link on a phone, 2026-12-31). So whatever is pressed while there is another finger is clicked from here, as that finger goes up. One that
// is alone the browser clicks itself: only of that click is it sure that somebody meant it, and the phone's own sheet opens for nothing less.

const PRESSED = 'button, a[href], [data-press]'
/** Milliseconds after which a click of the browser's own is another one. */
const LATE = 700

interface Finger { on: HTMLElement | null; /** There was another one meanwhile. */ among: boolean }

export function everyFinger(): () => void {
  const fingers = new Map<number, Finger>()
  let had: { on: HTMLElement; till: number } | null = null
  /** What says `data-press` answers as the finger comes down, by itself. */
  const over = (at: EventTarget | null): HTMLElement | null => { const on = (at as Element | null)?.closest?.<HTMLElement>(PRESSED); return on && !('press' in on.dataset) ? on : null }
  /** A browser shows only the first finger what it presses (`:active`): the look for all of them is `[data-down]`. */
  const looks = new Map<number, HTMLElement>()
  const lets = (id: number): void => {
    delete looks.get(id)?.dataset.down
    looks.delete(id)
  }
  const down = (e: PointerEvent): void => {
    if (e.pointerType === 'mouse') return
    had = null
    fingers.set(e.pointerId, { on: over(e.target), among: false })
    const seen = (e.target as Element | null)?.closest?.<HTMLElement>(PRESSED)
    if (seen) looks.set(e.pointerId, seen).get(e.pointerId)!.dataset.down = ''
    if (fingers.size > 1) for (const f of fingers.values()) f.among = true
  }
  const up = (e: PointerEvent): void => {
    const f = fingers.get(e.pointerId)
    gone(e)
    // It may have slid off, and what it was on may have gone.
    if (!f?.among || !f.on?.isConnected || over(document.elementFromPoint(e.clientX, e.clientY)) !== f.on) return
    had = { on: f.on, till: e.timeStamp + LATE }
    f.on.click()
  }
  const gone = (e: PointerEvent): void => {
    fingers.delete(e.pointerId)
    lets(e.pointerId)
  }
  /** Should a browser click after all, it has been pressed already. */
  const click = (e: MouseEvent): void => {
    if (!e.isTrusted || !had || e.timeStamp > had.till || over(e.target) !== had.on) return
    had = null
    e.preventDefault()
    e.stopImmediatePropagation()
  }
  // A phone that was taken out of one's hand tells of no finger any more. (A button that loses the focus says `blur` here too, and with that the thumb on the stick was forgotten: every other tap of the right one did
  // nothing, 2026-12-31.)
  const none = (e: Event): void => {
    if (e.target !== window && e.target !== document) return
    fingers.clear()
    for (const id of [...looks.keys()]) lets(id)
  }
  const own: [EventTarget, string, EventListener][] = [
    [window, 'pointerdown', down as EventListener], [window, 'pointerup', up as EventListener], [window, 'pointercancel', gone as EventListener], [window, 'click', click as EventListener],
    [window, 'blur', none], [document, 'visibilitychange', none],
  ]
  for (const [on, name, f] of own) on.addEventListener(name, f, true)
  return () => { for (const [on, name, f] of own) on.removeEventListener(name, f, true) }
}

// The shutter and the banner over the whole machine, by the times of times.ts.
import { wearShop } from './dress'
import { CLOSING } from './times'

const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))

/** How far the shutter is down at `t`, 0 to 1. */
export function shutterDown(t: number): number {
  if (t < CLOSING.falls || t >= CLOSING.open) return 0
  if (t < CLOSING.hit) return ((t - CLOSING.falls) / (CLOSING.hit - CLOSING.falls)) ** 2
  return t < CLOSING.rises ? 1 : 1 - clamp((t - CLOSING.rises) / (CLOSING.open - CLOSING.rises)) ** 1.6
}

/** Shutter and banner over the whole machine, `w` by `h` pixels; the banner hangs at `hang`. */
export function paintClosing(c: CanvasRenderingContext2D, w: number, h: number, hang: number, t: number, still: boolean): void {
  // The banner hangs under his chin, where one sees who is new, and its tape does not hold.
  if (t >= CLOSING.rises && t < CLOSING.banner + 0.7) {
    const falls = Math.max(0, t - CLOSING.banner)
    c.save()
    c.translate(0, hang + 1.8 * h * falls ** 2)
    c.rotate(0.5 * falls ** 1.5)
    wearShop.banner(c, { w, h, on: still ? 1 : clamp((t - CLOSING.open + 0.1) / 0.6), t: still ? 0 : t })
    c.restore()
  }
  const down = shutterDown(t)
  if (down <= 0) return
  const kicks = CLOSING.kicks.filter((k) => t >= k)
  const [from, till] = CLOSING.peep
  const peep = clamp(Math.min((t - from) / 0.14, (till - t) / 0.08))
  // First one side, then the other, and then he sees you.
  const u = (t - from) / (till - from)
  const look = u < 0.35 ? -1 : u < 0.7 ? 1 : 0
  wearShop.shutter(c, { w, h, down, t: still ? 9 : t - CLOSING.hit, peep, look, kicks: kicks.length, since: still || !kicks.length ? 9 : t - kicks.at(-1)! })
}

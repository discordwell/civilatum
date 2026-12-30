import type { Out } from '../../../ui/audio/synth'
import { ears } from '../noise/ear'
import { FPS, type Film } from './cut'
import type { State } from '../types'
import type { Easel } from './make'
import { reel } from './reel'
import { conducted } from './reels/tune'
import { hearing } from './sound'

/** Seconds the last picture of the card stands before it begins again. */
const STANDS = 1.6
/** So many pictures a second are drawn while one watches, on the widest canvas. */
const WIDEST = 1920

export interface Playing {
  stop(): void
  /** The run as it stands in the picture. */
  now(): State
}
/** Shows a film again and again on a canvas, as fast as it is, until it is stopped. */
export function play(film: Film, { canvas, painter }: Easel, upright: boolean, sound: (() => Out | null) | undefined, broke: (e: unknown) => void): Playing {
  const r = reel(film), ear = ears()
  let tune: ReturnType<typeof conducted> | null = null
  let id = 0, from = 0, last = -1
  const frame = (now: number): void => {
    id = requestAnimationFrame(frame)
    // A tab nobody has looked at goes on where it was.
    if (!from || now - from - (last * 1000) / FPS > 400) from = now - (Math.max(0, last) * 1000) / FPS
    let n = Math.floor(((now - from) / 1000) * FPS + 0.2)
    if (n >= film.length + STANDS * FPS) (from = now), (n = 0)
    n = Math.min(n, film.length - 1)
    if (n === last) return
    last = n
    const box = canvas.parentElement
    if (!box?.clientWidth) return
    const k = Math.min(devicePixelRatio, 2, (upright ? WIDEST * 0.5625 : WIDEST) / box.clientWidth)
    const [w, h] = [Math.round(box.clientWidth * k), Math.round(box.clientHeight * k)]
    if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h })
    try {
      r.draw(painter, n, w, h)
      const s = r.heard(n)
      const out = sound?.() ?? null
      ear.listen(s, film.tape.w, out, hearing(film, s, n, film.eye(n, w / h)))
      if (out && film.tune) (tune ??= conducted(film.tune, out)).at(n, out.ctx.currentTime, s)
    } catch (e) {
      cancelAnimationFrame(id)
      broke(e)
    }
  }
  // Up to its beginning it is told now: two slow pictures in a row, and the painter would take this for a slow machine (draw/pace.ts).
  r.to(0)
  id = requestAnimationFrame(frame)
  return {
    stop() {
      cancelAnimationFrame(id)
      ear.close()
      tune?.close()
    },
    // On the card he stands in the sky: then it is the last of what was.
    now: () => structuredClone(r.to(Math.max(0, last))),
  }
}

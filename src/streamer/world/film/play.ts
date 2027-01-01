import type { Out } from '../../../ui/audio/synth'
import { rest } from '../land/rest'
import { ears } from '../noise/ear'
import { FPS, type Film } from './cut'
import type { State } from '../types'
import type { Easel } from './make'
import { reel, type Reel } from './reel'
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
/** Which picture of a film it is, asked again and again with the time in milliseconds: it goes round and round. */
export function clock(length: number): (now: number) => number {
  let [was, at] = [0, 0]
  return (now) => {
    // A tab nobody has looked at goes on where it was.
    if (was && now - was < 400) at += now - was
    was = now
    let n = Math.floor((at / 1000) * FPS + 0.2)
    if (n >= length + STANDS * FPS) n = at = 0
    return Math.min(n, length - 1)
  }
}
/** Shows a film again and again on a canvas, as fast as it is, until it is stopped. */
export function play(film: Film, { canvas, painter }: Easel, upright: boolean, sound: (() => Out | null) | undefined, broke: (e: unknown) => void): Playing {
  const r = reel(film), ear = ears(), at = clock(film.length)
  let tune: ReturnType<typeof conducted> | null = null
  let id = 0, last = -1
  const frame = (now: number): void => {
    id = requestAnimationFrame(frame)
    const n = at(now)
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

/** The first showing is the making of it (make.ts `shown`): it goes as fast as a film, or, where the machine needs longer for a picture, a little slower; and nothing is left out. */
export interface Watched extends Playing {
  shown(n: number, r: Reel): Promise<void>
  /** After the next picture there is a little time for something else. */
  slack(): Promise<void>
  /** Somebody waits for the file: from here on as fast as it can, and in silence. */
  hurry(): void
}
export function watched(film: Film, sound: (() => Out | null) | undefined): Watched {
  const ear = ears()
  let [zero, hurried, over] = [0, false, false]
  let at: { r: Reel; n: number } | null = null
  return {
    async shown(n, r) {
      at = { r, n }
      over = n + 2 >= film.length
      if (hurried) return n % 3 === 2 ? rest() : undefined
      const s = r.heard(n), due = (n * 1000) / FPS
      ear.listen(s, film.tape.w, sound?.() ?? null, hearing(film, s, n, film.eye(n, 1)))
      // Whoever is late goes on from there, and does not run after it.
      zero = Math.max(zero || performance.now(), performance.now() - due)
      do await new Promise(requestAnimationFrame)
      while (!hurried && performance.now() < zero + due - 6)
    },
    slack: () => (hurried || over ? rest() : new Promise(requestAnimationFrame).then(rest)),
    hurry() {
      hurried = true
      ear.close()
    },
    stop: () => ear.close(),
    now: () => structuredClone(at ? at.r.to(at.n) : reel(film).to(0)),
  }
}

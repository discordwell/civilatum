// What viewers saw at the day's best moment, as it was: the second before it and the two after it, small, from the game's own
// picture. The night plays them over and over (screens/Clip.tsx). They are in this page's memory and nowhere else: after a reload
// the game's still picture stands in.
import type { Source } from '../sim/systems/desk/types'
import { onEvents } from './store'

/** How wide a picture is kept, milliseconds from one to the next, and how many from before the moment and from after it. */
const WIDE = 576
export const EVERY = 90
const BEFORE = 9
const AFTER = 20

interface Reel {
  day: number
  sec: number
  pics: ImageBitmap[]
}
let reel: Reel | null = null
let making: (Reel & { from: Source; left: number }) | null = null
/** The last second of each game that is on the stream. */
const lately = new Map<Source, ImageBitmap[]>()
const filmedAt = new Map<Source, number>()

function take(from: Source, pic: ImageBitmap): void {
  const now = making
  if (!now || now.from !== from) {
    const last = lately.get(from) ?? []
    last.push(pic)
    if (last.length > BEFORE) last.shift()!.close()
    lately.set(from, last)
    return
  }
  now.pics.push(pic)
  if (--now.left > 0) return
  reel?.pics.forEach((p) => p.close())
  reel = now
  making = null
}

/** A game has just drawn: asked in the same frame, or the picture is gone. */
export function filmed(from: Source, canvas: HTMLCanvasElement): void {
  const now = performance.now()
  if (now - (filmedAt.get(from) ?? 0) < EVERY || !canvas.width || !canvas.height || typeof createImageBitmap !== 'function') return
  filmedAt.set(from, now)
  const w = Math.min(WIDE, canvas.width)
  createImageBitmap(canvas, { resizeWidth: w, resizeHeight: Math.round((w * canvas.height) / canvas.width), resizeQuality: 'medium' }).then(
    (pic) => take(from, pic),
    () => {}, // a lost canvas: no picture
  )
}

/** The clip of that second, once there is enough of it to look at. */
export function footage(day: number, sec: number): readonly ImageBitmap[] | null {
  const r = [reel, making].find((x) => x && x.day === day && x.sec === sec)
  return r && r.pics.length >= BEFORE ? r.pics : null
}

let installed = false

/** Listen once, for the whole page: each time a moment becomes the clip of the day, the film runs on for two seconds. */
export function installFootage(): void {
  if (installed) return
  installed = true
  onEvents((ev, s) => {
    const clip = s.audience.today.clip
    if (ev.type !== 'audience/moment' || !clip?.source || ev.source !== clip.source || clip.kind !== ev.kind || s.clock.sec - clip.sec > 0.2) return
    const before = making?.from === clip.source ? making.pics.splice(-BEFORE) : (lately.get(clip.source) ?? [])
    making?.pics.forEach((p) => p.close())
    lately.set(clip.source, [])
    making = { day: s.clock.day, sec: clip.sec, from: clip.source, left: AFTER, pics: before }
  })
}

// ONESHOT. (user, 2026-12-22) "the little claude code guy blowing smoke off his gun and it says "ONESHOT" on the screen."
// Fifteen seconds of it (sim agents Scene), drawn in gunslinger.ts, on the stream and on a card alike.
import { useEffect, useRef } from 'react'
import type { Room } from '../view'
import { drawOneShot } from './gunslinger'
import './scenes.css'

/** The picture is this many of its own pixels across and down, at the least: he is about half its height. */
const LEAST = { w: 112, h: 96 }
/** Beside your face there may be room for him alone, this many pixels of his: then the word stands over the face. */
const ALONE = 62

/**
 * `sec`: seconds since it began, 0..15; it stands still while the game is paused. `face`: what your face covers of it, in CSS
 * pixels; he and the word keep out of there. `tall`: how far down it goes, all the way without it.
 */
export function OneShot({ sec, face = null, tall }: { sec: number; face?: Room | null; tall?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const { clientWidth: w, clientHeight: h } = el
    if (w === 0 || h === 0) return
    const onRight = !face || face.x > 0
    const free = !face ? w : onRight ? face.x : w - face.w
    const alone = free < 2 * LEAST.w
    const px = Math.max(1, Math.floor(Math.min(free / (alone ? ALONE : LEAST.w), h / LEAST.h)))
    const W = Math.ceil(w / px)
    const H = Math.ceil(h / px)
    if (el.width !== W || el.height !== H) Object.assign(el, { width: W, height: H })
    const from = onRight ? 0 : Math.floor((w - free) / px)
    const room = { from, to: from + Math.floor(free / px), over: alone && face ? Math.floor(face.y / px) : null }
    drawOneShot(g, W, H, sec, matchMedia('(prefers-reduced-motion: reduce)').matches, room)
  })
  return (
    <div className="tmx-oneshot" role="status" aria-label="ONESHOT" style={tall ? { height: tall } : undefined}>
      <canvas ref={canvas} />
    </div>
  )
}

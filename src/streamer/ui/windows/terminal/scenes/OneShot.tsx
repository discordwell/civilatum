// ONESHOT. (user, 2026-12-22) "the little claude code guy blowing smoke off his gun and it says "ONESHOT" on the screen."
// Fifteen seconds of it (sim agents Scene), drawn in gunslinger.ts.
import { useEffect, useRef } from 'react'
import { drawOneShot } from './gunslinger'
import './scenes.css'

/** The picture is this many of its own pixels across and down, at the least: he is about half its height. */
const LEAST = { w: 112, h: 118 }

/** `sec`: seconds since it began, 0..15, about twenty new values a second; it stands still while the game is paused. */
export function OneShot({ sec }: { sec: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const { clientWidth: w, clientHeight: h } = el
    if (w === 0 || h === 0) return
    const px = Math.max(1, Math.floor(Math.min(w / LEAST.w, h / LEAST.h)))
    const W = Math.ceil(w / px)
    const H = Math.ceil(h / px)
    if (el.width !== W || el.height !== H) Object.assign(el, { width: W, height: H })
    drawOneShot(g, W, H, sec, matchMedia('(prefers-reduced-motion: reduce)').matches)
  }, [sec])
  return (
    <div className="tmx-oneshot" role="status" aria-label="ONESHOT">
      <canvas ref={canvas} />
    </div>
  )
}

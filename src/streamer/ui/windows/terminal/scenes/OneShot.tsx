// ONESHOT. (user, 2026-12-22) "the little claude code guy blowing smoke off his gun and it says "ONESHOT" on the screen."
// Fifteen seconds of it (sim agents Scene), drawn in gunslinger.ts.
import { useEffect, useRef } from 'react'
import type { Cover } from '../../camCover'
import { drawOneShot } from './gunslinger'
import './scenes.css'

/** The picture is this many of its own pixels across and down, at the least: he is about half its height. */
const LEAST = { w: 112, h: 118 }

/**
 * `sec`: seconds since it began, 0..15, about twenty new values a second; it stands still while the game is paused.
 * `cover`: your face over the terminal, in its pixels. He stands clear of it.
 */
export function OneShot({ sec, cover }: { sec: number; cover: Cover | null }) {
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
    const left = el.closest<HTMLElement>('.tm-log-box')?.offsetLeft ?? 0
    const face = cover && { from: (cover.x - left) / px, to: (cover.x + cover.w - left) / px }
    drawOneShot(g, W, H, sec, matchMedia('(prefers-reduced-motion: reduce)').matches, face)
  }, [sec, cover?.x, cover?.w])
  return (
    <div className="tmx-oneshot" role="status" aria-label="ONESHOT">
      <canvas ref={canvas} />
    </div>
  )
}

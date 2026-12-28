// ONESHOT. (user, 2026-12-22) "the little claude code guy blowing smoke off his gun and it says "ONESHOT" on the
// screen." Fifteen seconds of it (sim agents Scene), drawn in gunslinger.ts, on the stream and on a card alike.
import { useEffect, useRef } from 'react'
import { headTop } from '../view'
import type { Room } from '../view'
import { drawOneShot, groundOf } from './gunslinger'
import type { Stage } from './gunslinger'
import './scenes.css'

/** The picture is this many of its own pixels across and down, at the least: he is about half its height. */
const LEAST = { w: 112, h: 96 }
/** Beside your face there may be room for him alone, this many pixels of his: then the word stands over the face. */
const ALONE = 62
/** Or he stands behind your head, with the word over his hat: this many pixels down to his belt, and his legs are gone. */
const BUST = 66

/** How large his pixels are, `px` CSS pixels, and where in the picture he and the word stand. */
function stageOf(w: number, h: number, face: Room | null): Stage & { px: number } {
  const most = (across: number, down: number): number => Math.max(1, Math.floor(Math.min(across, down)))
  const at = (px: number, from: number, to: number, over: number | null, ground = groundOf(Math.ceil(h / px))): Stage & { px: number } => ({
    px,
    from: Math.floor(from / px),
    to: Math.floor(to / px),
    over: over === null ? null : Math.floor(over / px),
    ground,
  })
  if (!face || face.y >= h) return at(most(w / LEAST.w, h / LEAST.h), 0, w, null)
  const [from, to] = face.x > 0 ? [0, face.x] : [face.w, w]
  const free = to - from
  if (free >= 2 * LEAST.w) return at(most(free / LEAST.w, h / LEAST.h), from, to, null)
  const beside = free < ALONE ? 0 : most(free / ALONE, h / LEAST.h)
  const behind = most(w / LEAST.w, headTop(face) / BUST)
  return beside >= behind ? at(beside, from, to, face.y) : at(behind, 0, w, null, Math.floor(headTop(face) / behind))
}

/**
 * `sec`: seconds since it began, 0..15; it stands still while the game is paused. `face`: what your face covers of
 * it, in CSS pixels; he and the word keep out of there. `tall`: how far down it goes, all the way without it.
 */
export function OneShot({ sec, face = null, tall }: { sec: number; face?: Room | null; tall?: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = canvas.current
    const g = el?.getContext('2d')
    if (!el || !g) return
    const { clientWidth: w, clientHeight: h } = el
    if (w === 0 || h === 0) return
    const { px, ...stage } = stageOf(w, h, face)
    const W = Math.ceil(w / px)
    const H = Math.ceil(h / px)
    if (el.width !== W || el.height !== H) Object.assign(el, { width: W, height: H })
    drawOneShot(g, W, H, sec, matchMedia('(prefers-reduced-motion: reduce)').matches, stage)
  })
  return (
    <div className="tmx-oneshot" role="status" aria-label="ONESHOT" style={tall ? { height: tall } : undefined}>
      <canvas ref={canvas} />
    </div>
  )
}

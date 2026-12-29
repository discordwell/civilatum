// The big win over the board: a canvas on the game's window above its buttons, which stay the player's. It plays on the
// view's clock, so it holds still while the stream is paused and carries on where it was in a window opened halfway.
import { useEffect, useRef } from 'react'
import type { Out } from '../../ui/audio/synth'
import { BIG_WIN_SEC, TIERS, clearBox } from './bigwin'
import type { BigWin, Box } from './bigwin'
import { paintBigWin } from './bigwinDraw'
import { bigWinScore } from './bigwinSound'
import type { Guise } from './duel/dress'

/** Sounds are handed to the audio clock this far ahead. */
const AHEAD_SEC = 0.12

export interface BigWinProps {
  win: BigWin
  /** The parent's clock, smoothed. */
  now: () => number
  /** What stands before the window (your face), and the bin that won, both in the window's pixels. */
  cover: Box | null
  /** How far the picture reaches past the window's sides, behind what stands there. The words keep to the window. */
  beyond?: { left: number; right: number }
  from: () => { x: number; y: number } | null
  audio?: Out | null
  still: boolean
  /** Who he says he is today. */
  guise?: Guise
  onSlam: (px: number, ms: number) => void
}

export function BigWinShow(props: BigWinProps) {
  const ref = useRef<HTMLCanvasElement>(null)
  const propsRef = useRef(props)
  propsRef.current = props
  useEffect(() => {
    const canvas = ref.current!
    const ctx = canvas.getContext('2d')!
    const board = canvas.parentElement!
    const { win } = propsRef.current
    const score = bigWinScore(win)
    const tiers = TIERS[win.slot]
    let raf = 0
    let played = -1
    let last = -1
    const frame = () => {
      raf = requestAnimationFrame(frame)
      const p = propsRef.current
      const t = p.now() - win.at
      // The stage reaches from the window's top left corner to the bottom of the board.
      const root = board.parentElement!
      const { left, right } = p.beyond ?? { left: 0, right: 0 }
      const inner = root.clientWidth
      const w = left + inner + right
      const h = board.offsetTop + board.offsetHeight
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
        Object.assign(canvas.style, { left: `${-board.offsetLeft - left}px`, top: `${-board.offsetTop}px`, width: `${w}px`, height: `${h}px` })
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0)
      ctx.clearRect(0, 0, canvas.width, canvas.height)
      const from = p.from()
      if (t >= 0 && t < BIG_WIN_SEC && from && w > 40 && h > 40) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
        const words = clearBox(inner, h, p.cover)
        paintBigWin(ctx, { w, h, dpr, words: { ...words, x: words.x + left }, from: { x: from.x + left, y: from.y }, still: p.still, guise: p.guise }, win, t)
      }
      for (const [i, tier] of tiers.entries()) if (last >= 0 && last < tier.at && t >= tier.at) p.onSlam(4 + i * 2, 260 + i * 80)
      last = t
      // Opened or unmuted halfway, it joins in from here: what has gone by is not played.
      const o = p.audio
      if (o && o.ctx.state === 'running') {
        const upto = t + AHEAD_SEC
        const since = Math.max(played, t - 0.05)
        for (const s of score) if (s.t > since && s.t <= upto) s.play(o, o.ctx.currentTime + 0.01 + Math.max(0, s.t - t))
        played = Math.max(played, upto)
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [])
  return <canvas ref={ref} className="gg-bigwin" aria-hidden="true" />
}

import { useLayoutEffect, useRef } from 'react'
import type { Game } from '../../types'
import type { Run } from './run'
import { dotsOf, screen } from './screen'

/** The words and the numbers, in the same big dots as the picture. */
export const Over: NonNullable<Game<Run>['Over']> = ({ r, s, shot }) => {
  const paper = useRef<HTMLCanvasElement>(null)
  const [wide, high] = dotsOf(shot.w, shot.h, Math.min(Math.max(1, devicePixelRatio), 2, 2108 / shot.w))
  // The window keeps a strip at its foot for its own buttons (builds/BuildView.css).
  const floor = useRef(0)
  useLayoutEffect(() => {
    floor.current = Math.round((parseFloat(getComputedStyle(paper.current!).getPropertyValue('--floor')) || 0) * (high / shot.h))
  }, [shot.w, shot.h, high])
  useLayoutEffect(() => {
    const ctx = paper.current!.getContext('2d')!
    const image = ctx.createImageData(wide, high)
    const d = new Uint32Array(image.data.buffer)
    screen(r, s, shot, [wide, high], (x, y, c) => {
      if (x >= 0 && y >= 0 && x < wide && y < high) d[y * wide + x] = 0xff000000 | ((c & 255) << 16) | (c & 0xff00) | (c >> 16)
    }, floor.current)
    ctx.putImageData(image, 0, 0)
  })
  return <canvas ref={paper} width={wide} height={high} role="img" aria-label={r.line?.text ?? 'Trail West'}
    style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated', pointerEvents: 'none' }} />
}

import { progress } from '../builds/titles/frame'

// Seconds from the second P. Sound can use the same landmarks as the drawing.
export const launch = {
  press: .24, title: .85, badge: 1.22, count: 2.5, stick: 8.55, slam: 9.45,
  toss: 10.45, reveal: 10.85, cut: 13, line: 13.65, dot: 14.11, end: 15,
} as const

export const climb = (at: number) => progress(at, launch.count, launch.stick - launch.count)

/** Stop one player shy of the last round number we cross. Keep short runs monotone too. */
export function playingNow(viewers: number, playing: number, at: number) {
  if (at >= launch.slam) return playing
  const step = 10 ** Math.floor(Math.log10(Math.max(1, (playing - viewers) / 5)))
  const shy = Math.floor(playing / step) * step - 1
  return viewers + Math.floor(Math.max(0, shy - viewers) * climb(at) ** 2.6)
}
